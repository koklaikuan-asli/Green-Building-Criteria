# Review guide

Every ticket is built on its own branch and merged through a pull request. Each pull request is reviewed by Claude Sonnet against this guide, automatically, by [`.github/workflows/sonnet-review.yml`](workflows/sonnet-review.yml). The same guide drives the local reviewer agent in [`.claude/agents/sonnet-reviewer.md`](../.claude/agents/sonnet-reviewer.md), so a builder can get the same review before pushing.

Change how reviews work by changing this file in a pull request.

## What a pull request must have

- One ticket per pull request, linked in the description with `Closes #<issue>`.
- The pull request template filled in.

## What the reviewer checks, in order

### 1. The ticket (blocking)

Read the linked issue with `gh issue view <number>`.

- Every item under **Acceptance criteria** is met by the change, or the pull request says why it is deferred and links a follow-up issue.
- Everything under **Scope** is done, or explained.
- Nothing outside the ticket's scope was added (scope creep is a blocking finding if it is large or risky, a nit if small).
- No linked ticket at all is a blocking finding.

### 2. Architecture (blocking)

Check the change against [`ARCHITECTURE.md`](../ARCHITECTURE.md):

- **No backend in the MVP.** No database, server-side storage of user data, API routes that store data, or login (ADR-01).
- **Layers only depend downward:** `app/` and `components/` → application hooks and `lib/persistence/` → domain (`lib/scoring/`, `lib/impact/`, `lib/schema/`) → reference data (`config/`, `data/mock/`).
- **Domain code is pure** (ADR-03): no React, no `window`, no `localStorage`, no `fetch`, no `Date.now()` or randomness in `lib/scoring/` or `lib/impact/`. Same input, same output.
- **Criteria, weights, bands and factors live in config** (ADR-02), never hard-coded in screens or engines.
- **Storage goes through `StorageAdapter`** and pipeline data through `PipelineRepository` (ADR-05). UI never touches `localStorage` or the mock JSON directly.
- **Results record `criteriaSet.version` and the factor set version.**
- **Results are labelled indicative pre-screening**, not a GBI Malaysia or GreenRE rating, and impacts are shown as ranges (ADR-04).
- Factor values that are not sourced stay marked "To source" or "To confirm". Never invent a tariff, emission factor or baseline and present it as real.

### 3. Correctness (blocking)

- Logic bugs, wrong formulas, off-by-one errors, unhandled `null` / unanswered cases, wrong rounding.
- Scoring and impact maths matches ARCHITECTURE.md §5.2 and §5.3 and the ticket.
- Errors from browser storage and JSON import are handled, not swallowed.

### 4. Tests (blocking for domain code)

- New or changed code in `lib/` and `config/` has Vitest unit tests that would fail if the logic broke.
- Tests named in the ticket's acceptance criteria exist (for example, the scoring engine must reproduce the mockup's 57% Emerging example).
- UI-only changes need no unit tests, but must not break the Playwright smoke test.

### 5. Security and privacy (blocking)

- No secrets, keys or tokens committed.
- Content Security Policy and security headers are not weakened.
- Nothing that could identify a household is collected.
- No `dangerouslySetInnerHTML` with user or imported data; imported JSON is validated with Zod before use.

### 6. Accessibility (blocking for screens)

WCAG 2.1 AA basics: real `<button>`, `<a>`, `<label>` elements, keyboard reachable, visible focus, `aria-pressed` on toggle answers, text contrast at least 4.5:1, charts have a text alternative.

### 7. Quality (nits, never blocking)

TypeScript strict with no `any` without a reason, readable names, no dead code, UI text in the message catalog (i18n-ready), matches the design system.

## Severity

- **Blocking**: must be fixed before merge. Anything in sections 1–6 that is actually wrong.
- **Nit**: worth fixing, not required. Style, naming, small refactors, section 7.

Only report a finding you can point to in the diff, with the file and line. Do not report guesses. If something is fine, say nothing about it.

## Verdict

- **Approve**: no blocking findings.
- **Changes requested**: one or more blocking findings. The review check fails and the pull request cannot merge until a new push passes review.

## Comment format

Post inline comments on the exact lines, each starting with **Blocking:** or **Nit:**.

Post one summary comment on the pull request:

```
## Sonnet review: Approve | Changes requested

**Ticket:** #<n> <title>

### Acceptance criteria
- [x] criterion met
- [ ] criterion not met: why

### Blocking
1. file:line: problem and what to do (or "None")

### Nits
- file:line: suggestion (or "None")
```
