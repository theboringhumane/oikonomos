# The Lynxlabs Office — Vision & Roadmap

*Oikonomos v0.1 and the road from "an agent" to "an org chart".*

> **οἰκονόμος (oikonomos)** — steward of the household. Root of *economy*:
> **oikos** (house) + **nemein** (to manage). Lynxlabs is building the house of
> agents. Oikonomos is its first hire: the manager.

**Status:** Living document. Version claims here are literal — **SHIPPED** means
it runs on the main branch today; **DESIGNED** means the spec exists and the code
does not. This file may only be edited under that rule.

---

## 1. The thesis

Human organizations stopped asking one person to hold the whole job a long time
ago — not because individuals are weak, but because context, attention, and
accountability don't scale inside one skull. So they invented roles, delegation,
review, and record-keeping.

AI agents have the same physics. A single agent doing research, decomposition,
implementation, verification, and reporting inside one context is one person
holding the whole job: slow (strictly serial), forgetful (context pressure), and
unaccountable (it grades its own homework).

Lynxlabs' bet: an agent squad needs what human teams needed — **an office**.
Real roles. Briefs instead of vibes. Proof of work instead of self-report. A
memory that outlives any single session. Oikonomos v0.1 is the first artifact:
it promotes the primary agent from *the one who does the work* to **the one who
runs the office**.

---

## 2. The office, made concrete

Every role is a **seat**: an opencode agent, a hook, or a service the plugin can
address by name.

### 2.1 Staffed today (v0.1)

**The Manager — Oikonomos.**
Seat: the primary agent — the one the human talks to.
Job: read the human's request, decide whether it decomposes, write a
self-contained brief per worker, dispatch in parallel, demand proof from every
return, re-verify, and deliver the Manager Report.
Boundary: a manager does not do decomposable work itself. Trivial requests are
answered directly — you don't call a meeting to move a stapler — but once a
request decomposes, the manager manages and the workers work.

**The Developers — `developer` / `general` sub-agents (Tekton, τέκτων — "builder").**
Seat: dispatched sub-agents, auto-registered by the plugin's `config` hook —
hiring a developer is a deployment detail, not a user chore.
Job: execute exactly one brief inside exactly one declared file scope, then
return the contract — **DONE / FILES / VERIFY (command + pasted output) /
PROOF (rendered artifact) / ISSUES**.

**The Scouts — `explore` sub-agents (Skopos, σκοπός — "watcher").**
Seat: read-only dispatched sub-agents.
Job: reconnaissance. Read the building before anyone touches it; return maps —
file and line references, structural claims, risks — never edits. A scout's
report is input to briefs, not output to the user.

**The Bus — agentmemory (Agora, ἀγορά — "assembly").**
Every dispatch, every return, every verification is a trace: structured,
timestamped, queryable across sessions. The office has a paper trail by
construction.

### 2.2 Hired, not yet started (designed, not built)

**HR — Mnemosyne (Μνημοσύνη, "memory"). v0.3.**
Keeps performance memory: which briefs succeeded, which failed, in what shape,
per agent — recorded as agentmemory lessons that strengthen on reinforcement and
decay when disproven. Consequence: brief assignment stops being round-robin and
starts being evidence-based. A brief shape that failed twice gets rewritten
before it is sent a third time.

**Reviewer — Dikastes (δικαστής, "juror"). v0.2 as code, staffed at v1.0.**
v0.2 ships the function as a validator: every developer/general return is
checked against the contract's five sections, and an invalid return bounces
back to the manager's next turn as an injected correction with the failing
fields named — it is not accepted as done. At v1.0 the seat is staffed: a
dedicated reviewer reads diffs before they merge into the Manager Report.

**Runner — Hemerodromos (ἡμεροδρόμος, "day-runner", the courier). v0.3.**
Executes long test suites off the manager's critical path. A nine-minute suite
is delegated with a callback, not endured at the user's desk. The manager keeps
dispatching; the runner returns with the results.

**Archivist — Grammateus (γραμματεύς, "scribe"). v0.3.**
Crystallizes completed dispatch chains into durable memory: narrative, key
outcomes, files touched, lessons learned. The next session starts from what the
office learned, not from zero. Institutional memory that survives turnover.

**Onboarding — Mystagogos (μυσταγωγός, "guide of initiates"). v0.4.**
Auto-generates the repo briefing every new session starts with: layout,
conventions, where the bodies are buried. Day one starts with a briefing, not a
blank desk.

**Manager of managers — Archon (ἄρχων, "chief magistrate"). v0.4.**
A manager whose dispatches are themselves managers. Named departments get
scopes, budgets, and their own oikonomoi; Archon holds the cross-department
contract.

---

## 3. Why an office beats one big agent

**Separation of context.**
A sub-agent's context window contains exactly one brief: goal, scope, contract.
It never sees the forty files a scout read or a sibling's half-finished diff.
The manager's context holds the plan and the verdicts — not the debris. Context
is payroll: spend it where output is produced. One big agent pays rent on
everything it has ever looked at; the office pays per desk. Separation also
bounds the blast radius — a worker can fail, loop, or be swapped for a different
model without contaminating the manager's thread. Firing and rehiring is cheap
when the job is a brief.

**Parallelism.**
Scouts read while developers write; independent briefs execute concurrently. The
serial agent's wall-clock is the *sum* of every task; the office's is the
*slowest brief* plus the report. The coordination tax is real, and we pay it
honestly — trivial work never decomposes. But the moment a request is actually
two jobs, the office wins on the clock.

**Accountability.**
Every return is the same machine-checkable contract: DONE, FILES, VERIFY with
pasted output, PROOF, ISSUES. That is the performance review, and it happens per
dispatch, not per quarter. "Claims done" and "is done" are different database
rows.

**Auditability.**
Dispatch is an API call and verification is explicit output, so the office
leaves a trail by construction: who was briefed, what they returned, what the
manager re-verified, what shipped. Debugging a shipped change becomes
trace-back, not archaeology.

---

## 4. How v0.1 works today

- **`chat.message` pre-message hook.** The manager protocol is injected ahead of
  the user's message on non-trivial work. The human does not summon the manager;
  the manager shows up for work.
- **`experimental.chat.system.transform`.** The standing protocol rides in the
  system prompt as well — the office rules are the water, not a sticky note.
- **`config` hook.** Auto-registers the `developer` agent so the dispatch target
  exists out of the box.
- **Two protocols, one office.** The primary agent receives the Manager
  Protocol; sub-agents receive the Developer Return Contract instead. Workers
  never manage; managers never pretend they typed the code themselves.
- **The Manager Report.** Every managed run closes with one document — briefs
  dispatched, returns received, verification results, open issues — ending with
  **"Final render — what you will see"**: the artifact exactly as the user will
  meet it. No report, no run.

What v0.1 does *not* do: enforce any of the above in code. Compliance is
prompt-weighted, not validated. That gap is the entire point of the roadmap.

---

## 5. Roadmap

| Version | Floor                    | Status     | One line                                              |
|---------|--------------------------|------------|-------------------------------------------------------|
| v0.1    | Manager protocol + hooks | **SHIPPED**| The manager manages; workers sign the contract.       |
| v0.2    | Proof enforcement        | **SHIPPED**| Returns are validated in code, not trusted in prose.  |
| v0.3    | HR layer                 | DESIGNED   | Performance memory feeds who gets which brief.        |
| v0.4    | Org charts               | DESIGNED   | Managers dispatch managers; departments have names.   |
| v1.0    | The full office          | DESIGNED   | Every seat staffed; the org is config.                |

### v0.1 — Oikonomos (manager protocol + hooks) — SHIPPED

**Exists today:** the `chat.message` and `system.transform` injection paths; the
Manager Protocol and Developer Return Contract texts; `config`-hook registration
of the developer agent; the Manager Report format including "Final render".
**Not in it:** any programmatic validation, HR memory, multiple managers. If it
isn't in the bullets above, it isn't in the release.

### v0.2 — Proof enforcement — SHIPPED

**Exists today:** the contract schema (DONE / FILES / VERIFY / PROOF / ISSUES)
*and* the Dikastes validator that checks it in code. Every `developer`/`general`
task return is validated on `tool.execute.after`; a heading that is missing —
or a VERIFY / PROOF body under 30 non-whitespace characters — bounces the
return back into the manager's next turn via an injected correction naming the
failing fields and ordering a `task_id` resume (each tool `callID` bounces at
most once; it was not accepted as done). A per-repo quality hook (an executable
`.oikonomos/check` run on the manager's next user turn after edits with
`EDITED_FILES`, any exit code reported as information rather than fatal) and
the plugin-init health line ship on the same floor.
**Still designed, not built:** semantic validation — do the FILES paths exist
and differ, does VERIFY carry *real* pasted output, was a requested artifact
actually rendered. The v0.2 gate checks presence and non-emptiness of the five
sections; it does not grade their bodies. And Dikastes as a staffed reviewer
seat reading diffs before they merge stays a v1.0 claim — this floor ships the
function, not the desk.

### v0.3 — The HR layer — DESIGNED

**Exists today:** agentmemory (the bus) already runs underneath v0.1 and exposes
lesson and crystallization APIs.
**Designed, not built:** writing a performance lesson after each verification
(brief shape × agent × outcome); consulting lesson confidence when assigning the
next brief of that shape; Grammateus crystallizing completed chains;
Hemerodromos absorbing long test suites. v0.3 is where "HR never forgets"
becomes observable behavior rather than a slogan.

### v0.4 — Org charts — DESIGNED

**Exists today:** nothing on this floor. v0.1 is exactly one manager.
**Designed, not built:** Archon (manager-of-managers), named departments with
declared scopes and budgets, the org chart expressible as plugin config. This
floor is specified thin on purpose: it lands after v0.3 teaches us what a
department's memory needs to look like.

### v1.0 — The full office — DESIGNED

**Exists today:** the v0.1 floor, staffed and working.
**Designed, not built:** every seat in §2 occupied, org-as-config, and model
assignment per role driven by Mnemosyne's reviews — promote the developer that
verifies, demote the one that claims. v1.0 is a direction with a working first
floor, not vaporware with a pitch deck.

---

## 6. Work culture (codified)

These are not posters. Each norm names a mechanism that exists or is on the
roadmap.

1. **You don't get promoted for saying you're done.**
   Completion is evidence: FILES that exist, VERIFY with real pasted output,
   PROOF that renders. A return without artifacts is a claim, and claims don't
   merge. (v0.1 contract; v0.2 enforcement.)
2. **Two people never edit the same desk.**
   Briefs declare non-overlapping file scopes before dispatch; the manager
   serializes or re-scopes collisions. A merge conflict between agents is a
   management failure, not a developer failure.
3. **The standup is the Manager Report.**
   One document per run: briefs, returns, verifications, final render. If it
   isn't in the report, it didn't happen.
4. **HR never forgets.**
   Performance lives in agentmemory lessons: reinforced when a brief shape
   succeeds again, decayed when it starts failing, queried before the next
   assignment. The office compounds or it repeats — those are the options. (v0.3.)
5. **New hires read the handbook, not the whole building.**
   Workers get a self-contained brief — goal, scope, contract — and nothing
   else. Context is payroll; orientation is a document, not a week of shadowing.
6. **Nobody grades their own homework.**
   The mind that produced the work doesn't verify it: the manager re-runs
   verification today, the validator does it in code at v0.2, and Dikastes owns
   the seat at v1.0.
7. **A blocked desk escalates; it doesn't improvise.**
   The ISSUES field exists precisely so a worker never hallucinates around a
   blocker. Silence plus invention is the only firing offense.
8. **Long runs are delegated, not endured.**
   Suites measured in minutes go to Hemerodromos with a callback; the desk stays
   responsive. (v0.3.)
9. **Work that ships goes to the archive.**
   Finished chains are crystallized — narrative, outcomes, files, lessons — so
   tomorrow's session inherits the office's memory, not its amnesia. (v0.3,
   Grammateus.)
10. **Day one starts with a briefing, not a blank desk.**
    Mystagogos hands every new session the generated repo tour: layout,
    conventions, landmines. (v0.4.)

---

## 7. The v1.0 org chart

```
                          +----------------------------+
                          |           ARCHON           |
                          | manager of managers (v0.4) |
                          +----------------------------+
                                        |
          +-----------------------------+-----------------------------+
          |                             |                             |
          v                             v                             v
+-------------------+         +-------------------+         +-------------------+
|     OIKONOMOS     |         |     OIKONOMOS     |         |     OIKONOMOS     |
|   dept: PRODUCT   |         |  dept: PLATFORM   |         |  dept: RESEARCH   |
+-------------------+         +-------------------+         +-------------------+
        |
        |-- TEKTON x N  -- developers   (v0.1, shipped)
        |-- SKOPOS x N  -- scouts       (v0.1, shipped)
        |-- DIKASTES    -- reviewer     (v0.2 validator; seat at v1.0)
        |-- HEMERODROMOS-- runner       (v0.3)
        `-- (identical staffing under Platform and Research)

Shared floor -- serves every desk in every department:
+------------------+   +------------------+   +------------------+   +------------------+
|    MNEMOSYNE     |   |    GRAMMATEUS    |   |    MYSTAGOGOS    |   |   HEMERODROMOS   |
|        HR        |   |    archivist     |   |    onboarding    |   |    long suites   |
|       v0.3       |   |       v0.3       |   |       v0.4       |   |       v0.3       |
+------------------+   +------------------+   +------------------+   +------------------+
         v                      v                      v                      v
+-----------------------------------------------------------------------------------+
|             AGORA - the message and memory bus (agentmemory, v0.1)                |
|      every dispatch traced, every lesson kept, every briefing served              |
+-----------------------------------------------------------------------------------+
```

Version labels mark when each seat first exists; labels without "shipped" do not
run today. Note the honesty clause: v0.1 ships **one** OIKONOMOS. The
three-department fan-out above is the v0.4 design drawn on the v1.0 wall —
staffed seats today are Oikonomos, Tekton, Skopos, and the Agora underneath
them.

---

## 8. The Greek naming thread

| Component   | Greek        | Literal meaning            | Office role                              |
|-------------|--------------|----------------------------|------------------------------------------|
| Oikonomos   | οἰκονόμος    | steward of the house       | the manager protocol; root of "economy"  |
| Tekton      | τέκτων       | builder, craftsman         | the developer seat                       |
| Skopos      | σκοπός       | watcher, lookout           | the scout (explore)                      |
| Mnemosyne   | Μνημοσύνη    | Memory, mother of the Muses| HR — performance memory                  |
| Dikastes    | δικαστής     | juror                      | the reviewer                             |
| Hemerodromos| ἡμεροδρόμος  | day-runner (courier)       | runner of long suites                    |
| Grammateus  | γραμματεύς   | scribe, record-keeper      | the archivist                            |
| Mystagogos  | μυσταγωγός   | guide of initiates         | onboarding                               |
| Archon      | ἄρχων        | chief magistrate           | manager of managers                      |
| Agora       | ἀγορά        | assembly, gathering place  | the message/memory bus (agentmemory)     |

The naming is load-bearing, not decorative: *economy* already meant "management
of the household" two thousand years before it meant markets. Lynxlabs is not
making agents chat more — it is making a house run, and every hire gets their
ancient job title.

---

*Editing rule: a version row may only claim SHIPPED for what runs on the main
branch today. If the code doesn't exist, neither does the feature. The office
runs on proof; so does this document.*
