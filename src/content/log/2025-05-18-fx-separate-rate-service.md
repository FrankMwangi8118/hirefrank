---
title: Rates and conversions are separate services
date: 2025-05-18T12:00:00Z
kind: adr
summary: One service owns every call to the rate-limited upstream API, so quota and caching live in one place.
areas: [fintech]
system: fx-exchange
---

**Status:** Accepted

## Context

The rates API has a tight quota. If conversion logic, history and rate fetching lived in one service, every instance would call upstream and keep its own cache, and the quota would go fastest exactly when traffic grows.

## Decision

- **rate-service** is the only thing that talks to the rates API. It owns the client, the Caffeine cache and the pre-warming schedule, and it calls upstream reactively with WebClient.
- **main-service** handles conversion requests: validation, business rules, the `BigDecimal` arithmetic, and storing history in Postgres. It asks rate-service for rates and never calls upstream.
- Both services sit behind API-key filters and share the same error-handling and logging approach.

## Consequences

Conversion traffic can grow without touching the upstream quota, and caching strategy can change without redeploying the conversion logic. The cost is one extra network hop per conversion, mostly answered from memory.
