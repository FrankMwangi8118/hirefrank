---
title: Charge for the checks a run actually reached
date: 2026-11-14T13:00:00Z
kind: adr
summary: A verification that stops at the document check shouldn't pay for the liveness check it never ran.
areas: [fintech]
system: api-billing
---

**Status:** Accepted

## Context

A workflow chains several checks: document OCR, face match, liveness, screening. Many runs stop early, because the document fails or the user gives up. Charging the whole workflow's price for every run overcharges clients, and they notice.

## Decision

Prices resolve from most specific to least:

1. **Per check.** When the platform's billable event includes `chargeFor` (the checks this run reached), the client pays the sum of those checks' charges. A check with no configured price costs nothing and is logged rather than guessed.
2. **Per workflow.** When a workflow is published, it's priced as the sum of its checks' charges for that client and stored. A check that appears on several branches still runs once per applicant, so it's priced once. Republishing reprices it.
3. **The profile's default** per-call price.

Each check's charge is the client's own override, else a standard price in the client's currency, else the standard KES price converted.

## Consequences

Clients pay for what ran. The workflow price stays a sensible upper bound for balance checks and holds, while the actual charge can only be equal or lower.
