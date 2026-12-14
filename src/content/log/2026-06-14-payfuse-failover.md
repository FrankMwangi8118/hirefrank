---
title: Fail over between payment providers automatically
date: 2026-06-14
kind: adr
summary: When Paystack is down, the charge goes to the next provider instead of failing.
areas: [fintech, devex]
system: payfuse
---

**Status:** Accepted

## Context

African payment providers go down, and each one has its own API, phone number formats and webhook shapes. Teams usually hard-wire one provider and patch around the rest.

## Decision

- Every provider sits behind the same adapter contract in `@payfuse/core`.
- A router picks a provider by priority, round-robin or cost.
- A circuit breaker marks unhealthy providers and skips them.
- Retries use exponential backoff with jitter.
- A webhook normalizer turns every provider's events into one format.

## Consequences

Adding a provider is a new adapter package, not a rewrite, and an outage at one provider no longer means failed payments.
