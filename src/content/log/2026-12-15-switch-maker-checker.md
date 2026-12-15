---
title: Every manual change needs a second person, and resends are explicit
date: 2026-12-15T16:00:00Z
kind: adr
summary: "Operations can release, resend, reroute, complete, cancel or reverse payments, but only one person requests and a different one approves."
areas: [fintech, regtech]
system: remittance-switch
---

**Status:** Accepted · in production

## Context

Some payments need a human: held ones, ones a provider rejected in an unfamiliar way, ones whose outcome is unclear. The actions that fix them, such as resending, marking as paid or reversing, move money or change what the customer is told. One person able to do that alone is both a fraud risk and an audit finding.

## Decision

- Every action is a **request** by someone with the edit permission and a **decision** by someone with the approve permission. The approver must be a **different person**, and the request must still be pending.
- Each action is only offered from the statuses where it's safe. A reversal is only possible from `COMPLETED` or an indeterminate outcome, and a release only from `ON_HOLD`.
- Resending is explicit, with two different meanings:
  - **Re-push** sends again with the **same** instruction id, for when the provider never received it.
  - **Reprocess** and **provider change** send with a **new** instruction id (`…R1`, `…R2`), and the runbook says to confirm first that the original provider didn't pay.
- **Complete** needs a payment reference, **cancel** needs a reason code, and **reverse** needs a reason and a fee option (refund the full amount or the principal only).
- Every status change is written to a history table **by a database trigger**, so nothing in application code can skip it.

## Consequences

Correcting a payment is a deliberate, two-person act with a trail that application code can't bypass. Operations work slows down slightly, which is the point.
