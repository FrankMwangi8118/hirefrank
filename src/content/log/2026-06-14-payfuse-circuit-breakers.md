---
title: One circuit breaker per provider
date: 2026-06-14T11:00:00Z
kind: adr
summary: A provider that's down costs a probe every 30 seconds, not a failed attempt on every payment.
areas: [fintech]
system: payfuse
---

**Status:** Accepted

## Context

Without a breaker, every charge during an outage first tries the broken provider, waits for its timeout, and only then fails over. Each payment gets slower, and the struggling provider gets more load.

## Decision

Each provider has its own breaker, held in memory by the engine:

| From | To | When |
|---|---|---|
| CLOSED | OPEN | 3 failures within 60 s |
| OPEN | HALF_OPEN | 30 s after opening |
| HALF_OPEN | CLOSED | the next request succeeds |
| HALF_OPEN | OPEN | the next request fails |

The router only offers providers whose circuit isn't open, and every attempt records a success or failure on its provider's breaker.

## Consequences

During an outage, payments go straight to a healthy provider, with no timeout to wait through first. Recovery is automatic. Breakers are per process, so several instances each learn a provider's health independently, which is a reasonable trade for not sharing state.
