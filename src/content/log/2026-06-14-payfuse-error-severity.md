---
title: Adapters classify every error as retryable or fatal
date: 2026-06-14T10:00:00Z
kind: adr
summary: The provider adapter knows what a failure means; the engine only needs to know whether trying again can help.
areas: [fintech, devex]
system: payfuse
---

**Status:** Accepted

## Context

Each provider fails in its own way, with its own codes and messages. An orchestration engine that tries to interpret every provider's errors becomes a pile of special cases. One that retries everything hammers providers with requests that can never succeed.

## Decision

Every adapter converts its provider's failures into a `PayFuseError` with a `severity`:

- **retryable**: timeouts, network errors, a failed charge initialisation. These are retried on the same provider with exponential backoff and full jitter (`random(0, min(500 ms × 2ⁿ, 10 s))`, 2 retries by default), then failed over to the next provider.
- **fatal**: missing or malformed credentials, a webhook whose signature doesn't verify, an unrecognised webhook event. These are thrown immediately, with no retry and no failover. Something is misconfigured or forged, and another attempt won't change that.

When every provider has been tried, the caller gets `ALL_PROVIDERS_EXHAUSTED` with the list of providers attempted.

## Consequences

The engine stays provider-agnostic, and adding a provider means writing one error mapping. Full jitter spreads retries out, so many clients recovering from the same outage don't retry in lockstep.
