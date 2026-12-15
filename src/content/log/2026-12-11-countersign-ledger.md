---
title: Every decision goes in a hash-chained, append-only ledger
date: 2026-12-11T13:00:00Z
kind: adr
summary: Anyone can check later that no decision was changed or deleted.
areas: [agents, regtech]
system: countersign
---

**Status:** Accepted

## Decision

- Each company has an append-only ledger of decisions, where each record includes the hash of the one before it.
- A database trigger blocks updates and deletes.
- `GET /v1/decisions/chain/verify` recomputes the whole chain.
- Webhooks are written in the same database transaction as the change, then sent and retried for about a day (the outbox pattern), so a decision is never recorded without its notification, or the other way round.

## Consequences

The audit trail is something you can verify, not just something you're told exists.
