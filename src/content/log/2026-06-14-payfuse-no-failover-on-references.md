---
title: Verify and refund never fail over
date: 2026-06-14T12:00:00Z
kind: adr
summary: A transaction reference only means something to the provider that issued it.
areas: [fintech]
system: payfuse
---

**Status:** Accepted

## Context

Failover makes sense for starting a charge: any healthy provider can take it. It makes no sense for an existing transaction. Asking Flutterwave to verify or refund a Paystack reference fails at best, and is a mistake to act on at worst.

## Decision

- `charge()` goes through routing, retries and failover.
- `verify(reference, provider)` and `refund(reference, provider)` take the provider explicitly and only ever talk to that provider. They still get retries for transient errors, but never failover.

## Consequences

Operations on existing money stay with the provider that holds it. Callers must store the provider name with each charge's reference. The charge response includes it.
