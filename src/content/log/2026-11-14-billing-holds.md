---
title: "Reserve before you run: balance checks place a hold"
date: 2026-11-14T10:00:00Z
kind: adr
summary: A prepaid client's spendable money is balance minus active holds, so two runs can't spend the same shilling.
areas: [fintech]
system: api-billing
---

**Status:** Accepted

## Context

A verification is priced when it starts and charged when it finishes, asynchronously over Kafka. Between the two, a client with KES 100 left could start ten runs that each cost KES 100, because the balance hasn't moved yet.

## Decision

- The platform calls the balance check with `lock: true` before a run starts.
- Billing locks the wallet row (`PESSIMISTIC_WRITE`) and computes **available = balance − active holds**. If that covers the run, it places a hold for the run's price under the run's reference.
- When the billable event arrives, the debit releases the hold with the same reference. A run that costs nothing releases it without a debit.
- Holds expire, after 30 seconds by default, and expired holds stop counting.

## Consequences

Concurrent runs see each other's reservations, so the wallet can't be oversold. A run that crashes and never reports back frees its hold on its own. The cost is one extra write per run, and a debit can still fail later if the final price is higher than the price that was held.
