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
- A router picks a provider by priority or round-robin, skipping any whose circuit is open. Cost-based routing is reserved in the config and not built yet.
- A per-provider circuit breaker opens after 3 failures in 60 s and lets traffic back in after 30 s.
- Retryable errors are retried on the same provider with exponential backoff and full jitter before failing over. Fatal errors, such as bad credentials, are thrown at once.
- A webhook normalizer turns every provider's events into one format.

## Consequences

Adding a provider is a new adapter package, not a rewrite, and an outage at one provider no longer means failed payments.
