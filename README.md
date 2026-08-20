# Oikonomos

**The manager protocol for [opencode](https://opencode.ai).**

> **οἰκονόμος** — *steward of the household*, root of the word **economy**
> (**oikos** — house + **nemein** — to manage). By Lynxlabs.

Oikonomos turns your primary opencode agent into a **manager** that runs a squad
of sub-agents: it decomposes non-trivial work into non-overlapping scopes,
dispatches **parallel** developers with self-contained briefs, **demands
proof-of-work** from every return, re-verifies the claims itself, and closes
with a Manager Report that renders — in markdown — **exactly what you will
see**.

One line in your config; everything else self-wires.

```jsonc
// opencode.json
{
  "plugin": ["@lynxlabs/oikonomos"]
}
```

Restart opencode. Done.

---

## What happens on every message

| Surface | What oikonomos does |
|---|---|
| `chat.message` (pre-message hook) | Appends a synthetic **PRE-MESSAGE CHECK** text part to every user message — the manager discipline is re-asserted before *every* turn. Survives compaction and context drift. |
| `experimental.chat.system.transform` | Injects the standing **Manager Protocol** into the primary session. Sub-agent sessions (detected via `Session.parentID`) get the **Developer Return Contract** instead — workers never manage, managers never fake-typed code. |
| `config` | Auto-registers the `developer` sub-agent and appends the shipped `protocol/manager-protocol.md` to `instructions`. Zero manual wiring. |

Kill switch:

```bash
export OPENCODE_MANAGER_PROTOCOL=off
```

## The loop

```
You:  "Add rate limiting to login, with tests"

hook  → pre-message check injected before your text

mgr   → plan: scout (explore) + 2 developers, disjoint files, pinned contract
      → dispatch: ONE message, three parallel task calls

dev A → implements middleware, runs suite, returns contract
dev B → writes tests against the pinned contract, returns contract

mgr   → re-runs the suite itself, reviews both diffs
      → Manager Report: plan · dispatch table · proofs ·
        "Final render — what you will see" · changed files · follow-ups
```

Fully narrated transcript: **[docs/demo-walkthrough.md](docs/demo-walkthrough.md)**.

## The proof-of-work contract

Nobody gets promoted for saying they're done. Every developer's final message
must carry:

```
## DONE   — what actually changed
## FILES  — every path touched + why
## VERIFY — commands run + output pasted verbatim (never "it passed")
## PROOF  — markdown render of the final user-visible artifact
## ISSUES — deviations/blockers, or "none"
```

Proofless returns get bounced back to the agent with the failing sections
named. v0.2 ([roadmap](docs/office-vision.md)) validates the contract in code.

## The squad

| Seat | Agent | Job |
|---|---|---|
| **Oikonomos** | primary agent | manages; talks to you; never delegates your conversation |
| **Tekton** (builder) | `developer` / `general` | executes one scoped brief, returns the contract |
| **Skopos** (watcher) | `explore` | read-only recon; feeds briefs, never edits |

Briefing rule: sub-agents see **nothing** of your conversation, so every brief is
self-contained — GOAL / CONTEXT / SCOPE + DON'Ts / numbered REQUIREMENTS /
VERIFY commands / RETURN format. Scope conflicts between agents are treated as a
*management* failure and re-briefed, not merged over.

## What it deliberately does NOT do

- Trivial questions and single small edits are answered **directly**. You don't
  call a meeting to move a stapler.
- It does not enforce the contract in code yet — v0.1 compliance is
  prompt-weighted. Programmatic validation is v0.2.
- Your project rules win: any repo `AGENTS.md` (test discipline, style,
  founder rulings) **overrides** the protocol.

## The office

Oikonomos is the first staffed seat of a bigger bet: an **office for agents** —
HR that remembers which briefs succeed (Mnemosyne), a reviewer seat (Dikastes),
a runner for long suites (Hemerodromos), managers of managers (Archon).
Honest roadmap, Greek lexicon, work-culture rules, and the v1.0 org chart:
**[docs/office-vision.md](docs/office-vision.md)**.

## Files

```
src/index.ts                  the plugin (chat.message + system.transform + config hooks)
protocol/manager-protocol.md  the full manager protocol (auto-added to instructions)
agents/developer.md           file-form developer sub-agent (also auto-registered inline)
docs/demo-walkthrough.md      end-to-end transcript: delegation path + no-delegation path
docs/office-vision.md         the Lynxlabs office: roles, culture, roadmap, org chart
```

## License

MIT © Lynxlabs
