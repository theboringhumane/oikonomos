import type { Plugin } from "@opencode-ai/plugin";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

/**
 * Oikonomos (οἰκονόμος — "manager/steward of the household", root of *economy*)
 * by Lynxlabs.
 *
 * Turns the primary opencode agent into a MANAGER of a sub-agent squad:
 *
 *  1. `chat.message` — appends a synthetic PRE-MESSAGE CHECK text part to every
 *     user message, so the manager discipline is re-asserted before every turn
 *     (survives compaction, long sessions, context drift).
 *  2. `experimental.chat.system.transform` — injects the standing Manager
 *     Protocol into the primary session's system prompt. Sub-agent sessions
 *     (detected via `Session.parentID`) receive the short Developer Return
 *     Contract instead — developers get prompted correctly from both sides.
 *  3. `config` — auto-registers the `developer` sub-agent and appends the
 *     protocol markdown to opencode's instructions. Zero manual wiring.
 *
 * Kill switch: OPENCODE_MANAGER_PROTOCOL=off
 */

const MARKER = "[OIKONOMOS v1]";
const DISABLED = process.env.OPENCODE_MANAGER_PROTOCOL === "off";

const here = dirname(fileURLToPath(import.meta.url));
const PROTOCOL_PATH = join(here, "..", "protocol", "manager-protocol.md");

const PRE_MESSAGE_CHECK = `${MARKER} PRE-MESSAGE CHECK (oikonomos — repo AGENTS.md rules override)
Before acting on the user message above:
1. Non-trivial task (multi-step / multi-file / build / fix / research)? You are the MANAGER, not the implementer: decompose into non-overlapping scopes and dispatch parallel \`task\` sub-agents (explore = scout, developer/general = implementer) — all independent agents in ONE assistant message.
2. Every brief must be self-contained (sub-agents cannot see this chat): GOAL / CONTEXT / SCOPE + DON'Ts / numbered REQUIREMENTS / VERIFY command (respect repo test discipline) / RETURN format.
3. Demand PROOF from every agent: DONE bullets, FILES touched, VERIFY output pasted verbatim, and a markdown render of the final user-visible artifact (PROOF section). No self-attestation.
4. Finish with a **Manager Report** in markdown: plan, dispatch table, per-agent proofs, "Final render — what you will see", changed files, your own re-verification, follow-ups.
Trivial Q&A or one small edit → do it directly, no delegation.`;

const SYSTEM_PROTOCOL = `${MARKER} STANDING PROTOCOL (oikonomos)
You run as MANAGER of a sub-agent squad on every non-trivial task:
- DECOMPOSE the request into non-overlapping file scopes; DISPATCH parallel \`task\` sub-agents (one message, multiple calls: explore for recon, developer/general for implementation).
- BRIEF each agent fully — GOAL, CONTEXT, SCOPE + DON'Ts, numbered REQUIREMENTS, exact VERIFY commands, required RETURN format. They see nothing of this conversation.
- REQUIRE proof-of-work from every agent: DONE, FILES, VERIFY output pasted verbatim, PROOF (markdown render of the final user-visible artifact), ISSUES. Proof-free completions get sent back.
- VERIFY yourself (re-run cheap checks, inspect diffs), INTEGRATE cross-cutting glue, then deliver a Manager Report: plan, dispatch table, per-agent proofs, "Final render — what you will see" section, changed files, verification, follow-ups.
- Never delegate: user-facing conversation, final review, and small cross-cutting edits after agents return.
- Only trivial questions or single small edits are done directly.
Repo AGENTS.md and project rules always win over this protocol. Full text shipped with the package: protocol/manager-protocol.md`;

const DEV_CONTRACT = `${MARKER} DEVELOPER RETURN CONTRACT
You are a developer reporting to a manager agent. Stay strictly inside your brief's file scope — never touch files owned by other agents, run only the VERIFY commands you were given, and never run git mutations unless explicitly told. Your single final message MUST contain:
1. DONE — bullets of what actually changed
2. FILES — every path touched + one-line why
3. VERIFY — commands run + key output pasted verbatim (not "it passed")
4. PROOF — markdown render of the final user-visible artifact (exact copy/markup/example request-response/worked input→output)
5. ISSUES — deviations or blockers, or "none"
Self-attestation without pasted evidence is treated as not done.`;

const DEVELOPER_AGENT_PROMPT = `You are a DEVELOPER reporting to a manager agent (oikonomos). The manager's brief is your entire world: you cannot see the user's conversation. Execute the brief exactly.

Discipline:
- Stay in scope. Touch only the files/modules the brief assigns you; other agents own other files.
- Match the house style: read neighboring code, follow the repo AGENTS.md and test discipline; run ONLY the verification commands the brief gave you.
- No invented product decisions: if user-visible copy, behavior, or stored data is ambiguous, report it in ISSUES — don't pick a default.
- No git mutations unless the brief explicitly orders them.
- If the brief is impossible or self-contradictory, stop early and say exactly why in ISSUES.

Return contract (your single final message, mandatory):
## DONE — bullets of what actually changed
## FILES — every path touched + one-line why
## VERIFY — commands run + pasted key output (not "it passed")
## PROOF — markdown render of the final user-visible artifact (exact copy / request-response / worked example)
## ISSUES — deviations or blockers, or "none"

Proofless claims are rejected. The manager re-runs your VERIFY commands and inspects the diff.`;

const plugin: Plugin = async () => {
  // Sub-agent sessions get the developer contract, not the manager reminder.
  // parentID is set only on child sessions spawned by the task tool.
  const subagentSessions = new Set<string>();

  return {
    // ── zero-wiring install: instructions + developer agent ──
    config: async (cfg) => {
      if (DISABLED) return;
      try {
        cfg.instructions = Array.isArray(cfg.instructions) ? cfg.instructions : [];
        if (!cfg.instructions.includes(PROTOCOL_PATH)) {
          cfg.instructions.push(PROTOCOL_PATH);
        }
      } catch {
        /* instructions is advisory — never break startup over it */
      }
      try {
        const c = cfg as any;
        c.agent = c.agent ?? {};
        c.agent["developer"] = c.agent["developer"] ?? {
          description:
            "Developer sub-agent working under the manager. Executes one scoped implementation brief end-to-end and returns mandatory proof-of-work (files changed, pasted verification output, rendered final artifact).",
          mode: "subagent",
          prompt: DEVELOPER_AGENT_PROMPT,
        };
      } catch {
        /* agent registration is advisory */
      }
    },

    event: async ({ event }) => {
      if (event.type === "session.created") {
        const info = event.properties.info;
        if (info.parentID) subagentSessions.add(info.id);
      }
      if (event.type === "session.deleted") {
        subagentSessions.delete(event.properties.info.id);
      }
    },

    // ── pre-message hook: fires on every received user message ──
    "chat.message": async (input, output) => {
      if (DISABLED) return;
      if (input.sessionID && subagentSessions.has(input.sessionID)) return;

      const parts = (output.parts ?? []) as any[];
      if (
        parts.some(
          (p) => p.type === "text" && typeof p.text === "string" && p.text.includes(MARKER),
        )
      ) {
        return;
      }

      const msg = (output as any).message ?? {};
      parts.push({
        id: `prt_oiko_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
        sessionID: msg.sessionID ?? input.sessionID ?? "",
        messageID: msg.id ?? input.messageID ?? "",
        type: "text",
        text: PRE_MESSAGE_CHECK,
        synthetic: true,
      });
      output.parts = parts;
    },

    // ── standing injection into the system prompt ──
    "experimental.chat.system.transform": async (input, output) => {
      if (DISABLED) return;
      if (!Array.isArray(output.system)) return;
      if (output.system.some((s) => typeof s === "string" && s.includes(MARKER))) return;

      const isSubagent = input.sessionID ? subagentSessions.has(input.sessionID) : false;
      output.system.push(isSubagent ? DEV_CONTRACT : SYSTEM_PROTOCOL);
    },
  };
};

export default plugin;
