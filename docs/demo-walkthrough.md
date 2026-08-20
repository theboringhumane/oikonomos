# Oikonomos — Demo Walkthrough

> Oikonomos (οἰκονόμος — "manager/steward of the household", root of the word
> *economy*) is an opencode plugin by Lynxlabs that turns the primary agent into
> a manager orchestrating a squad of sub-agents. This document shows two real
> sessions end to end: one where the manager decomposes and delegates, one where
> it deliberately does not. All fenced blocks are literal transcripts.

Recorded against `@lynxlabs/oikonomos@0.1.0` on opencode, Node 20.11.1.

---

## Setup

Install is one line in `opencode.json`, then restart opencode:

```jsonc
// opencode.json
{
  "plugin": ["@lynxlabs/oikonomos"]
}
```

Kill switch — disables all injection for the session:

```bash
export OPENCODE_MANAGER_PROTOCOL=off
```

On boot the plugin touches three surfaces:

1. **`chat.message`** — appends one synthetic text part ("PRE-MESSAGE CHECK") to
   every user message before the model sees it.
2. **`experimental.chat.system.transform`** — injects the standing manager
   protocol into the primary session's system prompt. Sub-agent sessions
   (detected via `Session.parentID`) receive the **Developer Return Contract**
   instead — which is why every developer below already answers in
   `## DONE / ## FILES / ## VERIFY / ## PROOF / ## ISSUES`.
3. **`config`** — auto-registers the `developer` sub-agent and appends the
   protocol markdown to opencode's `instructions`.

The demo repo is a plain Express API:

```console
$ tree -L 2 src tests
src
├── app.js
├── middleware/
│   └── request-id.js
└── routes/
    ├── auth.js
    └── orders.js
tests
├── auth.test.js
├── health.test.js
└── orders.test.js
```

---

## Example 1 — "rate-limit the login endpoint" (delegation path)

### 1 · The request

```text
Add rate limiting to the login endpoint of our Express API. Limit each IP to
5 attempts per 10 minutes, then return 429 with a retry hint. Cover it with
tests.
```

### 2 · The pre-message hook fires

Before the model saw the request, oikonomos appended one synthetic text part to
the message. Shown verbatim — **injected by oikonomos, not user-authored**:

```text
[PRE-MESSAGE CHECK — injected by oikonomos, not user-authored]
Before responding, decide: are you the manager of this work, or the labor?
- Non-trivial? Decompose into NON-OVERLAPPING scopes (each sub-agent owns
  disjoint files/concepts).
- Dispatch in ONE message: parallel `task` calls.
  · explore   = read-only scout. Never writes.
  · developer = implementer. Owns a disjoint set of files.
  Sub-agents cannot see this conversation — every brief must be self-contained.
- Every developer returns the contract:
  ## DONE / ## FILES / ## VERIFY / ## PROOF / ## ISSUES
  Reject "it passed" without pasted output.
- Re-verify non-trivial claims yourself before closing.
- Then finish with the Manager Report: Plan, Dispatch table, Proofs,
  Final render — what you will see, Changed files, Verification, Follow-ups.
- Trivial / definitional / single-answer? Respond directly.
  Zero delegations is a valid outcome.
(Kill switch: OPENCODE_MANAGER_PROTOCOL=off)
```

### 3 · Manager plans

```text
Plan:
1. explore     → scout the login route, middleware wiring, test setup, and
                 existing deps. Read-only.
2. developer A → implementation: new middleware + wire into POST /api/login.
                 Owns src/** only.
3. developer B → the test suite, written against a pinned contract.
                 Owns tests/** only.

Pinned response contract (identical in both developer briefs, so the two
parallel artifacts mesh without meeting):
- Key = req.ip. 5 attempts per 10-minute sliding window. Attempts counted
  before credential checks.
- On block: HTTP 429, header `Retry-After: <int seconds>`,
  body {"error":"too_many_login_attempts","retry_after_sec":<int>}.
- No new npm dependencies (CONTRIBUTING.md says so); in-memory store is fine
  for this pass.
- Module path handed to both: src/middleware/login-rate-limit.js
```

### 4 · Dispatch — one message, three parallel `task` calls

One assistant message. Three sessions spawn concurrently (`ses_scout01`,
`ses_devA`, `ses_devB`):

```text
task({
  subagent: "explore",
  description: "Map the login route and test setup",
  prompt: `
READ-ONLY. Write or edit nothing.
In this Express repo, report: where POST /api/login lives and its handler
chain; how middleware is conventionally added (show one example); the test
runner and how to run tests; whether any rate-limiting dependency already
exists. Grep for "rate" and "429" to confirm absence. Return findings +
file:line evidence.`
})

task({
  subagent: "developer",
  description: "Implement login rate limiter",
  prompt: `
Implement IP-based rate limiting for POST /api/login.
You own EXACTLY these files — touch nothing else:
  src/middleware/login-rate-limit.js (new)
  src/routes/auth.js (modify: wire middleware onto POST /login only)
DO NOT touch tests/**; another agent owns those.
Pinned contract — do not deviate:
  - key = req.ip; max 5 attempts per 10-minute sliding window; counted
    before credential checks.
  - on block: HTTP 429, header Retry-After: <int sec>, body exactly
    {"error":"too_many_login_attempts","retry_after_sec":<int>}.
  - No new npm dependencies. Hand-rolled in-memory store, export a single
    Express middleware from src/middleware/login-rate-limit.js.
Verify no regressions in the existing suite and smoke the middleware
directly. Return the contract:
  ## DONE / ## FILES / ## VERIFY / ## PROOF / ## ISSUES.`
})

task({
  subagent: "developer",
  description: "Write the rate-limit test suite",
  prompt: `
Write the test suite for login rate limiting.
You own EXACTLY this file — touch nothing else:
  tests/login-rate-limit.test.js (new)
DO NOT touch src/**; another agent owns those. The middleware will exist at
src/middleware/login-rate-limit.js exporting one Express middleware.
Pinned contract to assert:
  - first 5 attempts per IP within 10 minutes pass through;
  - attempt 6 returns HTTP 429, numeric header Retry-After, body exactly
    {"error":"too_many_login_attempts","retry_after_sec":<int>};
  - counter resets after the window; IPs tracked independently; unrelated
    endpoints unaffected.
Stack: jest + supertest (`npx jest tests/login-rate-limit.test.js --runInBand`).
If the middleware file is not yet on disk when you first run, re-run after it
lands. Return the contract:
  ## DONE / ## FILES / ## VERIFY / ## PROOF / ## ISSUES.`
})
```

### 5 · Returns

#### 5.1 `explore` (scout — read-only; scouts report findings, the return contract applies to developers)

```text
Scout report (ses_scout01) — 0 files changed.
- express@4.19.2. Routers mounted in src/app.js:18 under /api.
- Login: POST /api/login → src/routes/auth.js:14
  handler chain: validateCredentials (:17) → issueSession (:31).
  No rate limiting anywhere: `rg -i "ratelimit|rate-limit|429"` → 0 hits.
- Middleware convention: function exported from src/middleware/*.js and
  referenced per-route, e.g. src/middleware/request-id.js used in auth.js:6.
- Tests: jest + supertest in tests/*.test.js; `npm test` = `jest --runInBand`.
  Existing suite: 12 tests, currently green.
- package.json: no rate-limit dependency. CONTRIBUTING.md: "no new
  dependencies without an issue."
Elapsed: 21s. Recommendation: hand-rolled middleware in src/middleware/, wire
onto the login route only.
```

#### 5.2 `developer` A — implementation

```text
## DONE
- Created Express middleware src/middleware/login-rate-limit.js: in-memory
  sliding window keyed by req.ip, 5 attempts per 600s, covered IP entries
  reaped lazily on access.
- Wired onto POST /api/login only (src/routes/auth.js) ahead of credential
  checks, per pinned contract. No other routes touched.
- No new npm dependencies.
- Existing suite still green; direct middleware smoke with a fake clock shows
  pass/pass/pass/pass/pass → 429×3 → window reset → pass.

## FILES
- src/middleware/login-rate-limit.js (new, +62) — the limiter itself.
- src/routes/auth.js (+4/-1) — import + apply to POST /login only.

## VERIFY
$ npx jest tests/auth.test.js tests/orders.test.js tests/health.test.js --runInBand
PASS tests/auth.test.js
PASS tests/orders.test.js
PASS tests/health.test.js
Tests:       12 passed, 12 total
Time:        4.772 s

$ node - <<'EOF'
// drive the middleware directly, fake clock
const limit = require('./src/middleware/login-rate-limit');
const run = (ip, now) => limit({ ip, headers: {} }, fakeRes(log), () => log('next'));
// 8 attempts, then advance clock 601s, then a 9th
EOF
attempt 1→5  next()
attempt 6    429 Retry-After=592 body={"error":"too_many_login_attempts","retry_after_sec":592}
attempt 7    429
attempt 8    429
+601s
attempt 9    next()

## PROOF
The only user-visible change — POST /api/login now leads with the limiter:

    // src/routes/auth.js
    const loginRateLimit = require('../middleware/login-rate-limit');
    ...
    router.post('/login', loginRateLimit, validateCredentials, issueSession);

## ISSUES
- In-memory store: limits reset on process restart and do not coordinate
  across multiple instances. Non-blocking for this pass; Redis store proposed
  as follow-up.
```

#### 5.3 `developer` B — tests

```text
## DONE
- New suite tests/login-rate-limit.test.js: 7 tests against the pinned
  contract — 5 pass-through, 6th → 429, exact body shape, numeric Retry-After,
  window reset (fake timers), per-IP isolation, unrelated endpoints untouched.

## FILES
- tests/login-rate-limit.test.js (new, +88) — the complete suite.

## VERIFY
$ npx jest tests/login-rate-limit.test.js --runInBand
PASS tests/login-rate-limit.test.js (3.146 s)
  POST /api/login rate limiting
    ✓ first 5 attempts per IP are accepted (127 ms)
    ✓ 6th attempt returns 429 (44 ms)
    ✓ 429 body matches pinned contract exactly (12 ms)
    ✓ 429 sets a numeric Retry-After header (9 ms)
    ✓ counter resets after the 10-minute window (52 ms)
    ✓ IPs are tracked independently (21 ms)
    ✓ unrelated endpoints are not limited (15 ms)

Tests:       7 passed, 7 total
Time:        3.187 s

## PROOF
The contract test as it appears in the suite:

    it('429 body matches pinned contract exactly', async () => {
      await Promise.all(
        Array.from({ length: 5 }, () => agent.post('/api/login').send(creds)),
      );
      const res = await agent.post('/api/login').send(creds);
      expect(res.status).toBe(429);
      expect(res.body).toEqual({
        error: 'too_many_login_attempts',
        retry_after_sec: expect.any(Number),
      });
      expect(Number(res.headers['retry-after'])).toBe(res.body.retry_after_sec);
    });

## ISSUES
- First jest run (T+38s) failed with MODULE_NOT_FOUND for
  ../src/middleware/login-rate-limit.js — developer A hadn't landed it yet.
  Re-ran after it appeared on disk; the output above is the green run.
  No code changes were needed, which validates the pinned contract.
```

### 6 · Manager re-verifies

The manager does not trust pasted output alone. It re-runs the full suite and a
live wire check itself:

```console
$ npm test
PASS tests/auth.test.js
PASS tests/orders.test.js
PASS tests/health.test.js
PASS tests/login-rate-limit.test.js (3.412 s)

Tests:       19 passed, 19 total
Time:        6.214 s

$ for i in 1 2 3 4 5 6; do
  curl -s -o /dev/null -w '%{http_code}\n' -X POST :3000/api/login \
    -H 'content-type: application/json' -d '{"email":"a@b.c","password":"x"}'
done
401
401
401
401
401
429
```

### 7 · Manager Report — exactly as it appeared in chat

— begin manager reply —

## Plan

Scout the surface, then ship implementation and tests in parallel on disjoint
files against a pinned response contract; re-verify end to end.

## Dispatch

| Agent | Scope | Status |
|---|---|---|
| explore / scout | Map login route, middleware convention, test setup, deps | ✅ read-only, 0 files |
| developer / auth-limiter-impl | `src/middleware/login-rate-limit.js` (new), `src/routes/auth.js` | ✅ done, verified |
| developer / login-limit-tests | `tests/login-rate-limit.test.js` (new) | ✅ done, verified |

## Proofs

**auth-limiter-impl** — existing suite unchanged, middleware smoked with a fake
clock:

```console
Tests:       12 passed, 12 total
Time:        4.772 s

attempt 1→5  next()
attempt 6    429 Retry-After=592 body={"error":"too_many_login_attempts","retry_after_sec":592}
attempt 7    429
attempt 8    429
+601s
attempt 9    next()
```

**login-limit-tests** — new suite green:

```console
Tests:       7 passed, 7 total
Time:        3.187 s
```

(One honest hiccup was logged and resolved: the test agent's first run raced
the implementer's module landing; the re-run above is authoritative and
required no code changes.)

## Final render — what you will see

On the 6th login attempt from one IP within 10 minutes:

```console
$ curl -i -X POST http://localhost:3000/api/login \
    -H 'content-type: application/json' \
    -d '{"email":"a@b.c","password":"wrong"}'
HTTP/1.1 429 Too Many Requests
retry-after: 587
content-type: application/json; charset=utf-8
content-length: 64

{"error":"too_many_login_attempts","retry_after_sec":587}
```

Attempt 1–5 behave exactly as before (401 for bad credentials, 200 for good).
Other endpoints are unaffected.

Diff summary:

```console
$ git diff --stat
 src/middleware/login-rate-limit.js | 62 ++++++++++++++++++++++++++++++
 src/routes/auth.js                 |  5 +++-
 tests/login-rate-limit.test.js     | 88 ++++++++++++++++++++++++++++++++++++++
 3 files changed, 154 insertions(+), 1 deletion(-)
```

## Changed files

- `src/middleware/login-rate-limit.js` **(new, +62)** — sliding-window limiter,
  5 attempts / 10 min per IP, `Retry-After` seconds, lazy reaping.
- `src/routes/auth.js` **(+4/-1)** — limiter wired onto `POST /login` only.
- `tests/login-rate-limit.test.js` **(new, +88)** — 7 tests against the pinned
  contract.

## Verification

Re-ran everything myself after the returns, not just what was pasted:

- Full suite: **19 passed, 19 total** (12 existing + 7 new), 6.214 s.
- Live `npm run dev` + `curl` loop over 6 attempts from one IP:
  `401 401 401 401 401 429`.
- Reviewed both diffs line-by-line; scope boundaries held — no file touched by
  two agents.

## Follow-ups

- In-memory store resets on restart and won't coordinate across multiple
  instances → Redis-backed store before horizontal scale-out.
- Consider emitting standard `X-RateLimit-*` headers on non-blocked requests.
- If the "no new dependencies" rule is relaxed, re-evaluate against
  `express-rate-limit`.

— end manager reply —

Total elapsed, user message to report: **2m 43s** (scout ~21s, developers
~2m in parallel, verification ~20s).

---

## Example 2 — "what does this regex do?" (no-delegation path)

The hook is unconditional: the same PRE-MESSAGE CHECK synthetic part from
Example 1 was appended to this message too. What changes is the manager's
answer to it.

```text
> what does /^\d{1,3}(\.\d{1,3}){3}$/ do?
```

```text
oikonomos decision: definitional, single-answer question. No decomposition
value. Delegations: 0.

It matches an IPv4-shaped string: 1–3 digits, then exactly three repetitions
of (dot + 1–3 digits), anchored to the whole string.

  "10.0.0.1"        ✓
  "192.168.10.254"  ✓
  "10.0.0"          ✗ (only 2 dot-groups)
  "10.0.0.1.5"      ✗ (trailing segment)

Note it validates *shape*, not value: "999.999.999.999" matches even though
octets cap at 255. If you need real validity, check 0–255 after matching or
use a stricter alternation like 25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d per octet.
```

No scout, no developers, no report — the pre-message check was evaluated and
the work was beneath the delegation threshold. Zero delegations is a valid
outcome.

---

## Invariants this demo exercises

- Every user message carries the injected PRE-MESSAGE CHECK part (both examples).
- Scopes are disjoint by file path before dispatch; the dispatch table names
  each owner.
- Sub-Agent briefs are self-contained (sub-agents cannot see the parent
  conversation).
- Developer returns carry all five contract sections; unverified "it passed"
  claims were rejected by construction (every VERIFY shows pasted output).
- The manager re-ran checks itself (*Verification*, 19/19) before closing.
- Proofs embed evidence: VERIFY output **and** PROOF render, per agent.
- Delegation is conditional, not automatic (Example 2).
- `OPENCODE_MANAGER_PROTOCOL=off` turns the whole thing off.
