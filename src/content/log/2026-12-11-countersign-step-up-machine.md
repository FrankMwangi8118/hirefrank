---
title: The step-up is a pure state machine, and maker ≠ checker by default
date: 2026-12-11T16:00:00Z
kind: adr
summary: The approval rules take the database and the clock as inputs, so every edge case is a unit test.
areas: [agents, fintech]
system: countersign
---

**Status:** Accepted

## Context

Approval flows have many edge cases: N distinct approvers, the agent's owner trying to approve their own agent, a rejection halfway through, a deadline passing, a hold, an agent revoked while approvals are pending. Logic like that, scattered across services and repositories, is where approval bugs hide.

## Decision

All the rules live in one class with no database or clock of its own; both are passed in:

- Steps run one at a time, in the order the policy returned them.
- Each step names who may complete it: the agent's owner, or anyone with a role.
- `require_approval` needs `count` **different** people. With maker-checker on (the default), the agent's owner can't be one of them.
- One rejection rejects the whole step-up. Running out of time expires it.
- `hold` steps add to the deadline rather than eating into it. `notify` steps finish at once.
- If the agent is suspended or revoked mid-flow, the step-up fails before anyone can approve it.
- The same check decides who is *asked* and who may *answer*, so nobody is emailed for a step they couldn't complete.

## Consequences

Every scenario can be tested with a fake clock and in-memory state, and the service layer only loads, calls and saves. Maker-checker being the default means four-eyes approval is what you get unless you deliberately turn it off.
