---
title: Kafka delivers at least once; billing charges at most once
date: 2026-11-14T11:00:00Z
kind: adr
summary: Every charge is keyed by the event id, and the database enforces it.
areas: [fintech]
system: api-billing
---

**Status:** Accepted

## Context

Billable events come over Kafka, which can redeliver after a rebalance or a crash between processing and committing the offset. Charging a client twice for one verification is the one billing bug that can't happen.

## Decision

- The event id becomes the `external_ref` on every wallet transaction and every usage record.
- Both tables have a **unique constraint** on `external_ref`, and the service checks for an existing reference before writing. A redelivered event is logged and skipped.
- Debits take a row lock on the wallet and refuse to go below zero (`402 Payment Required`) instead of letting the balance go negative.
- Each transaction stores `balance_after`, so a wallet's history can be replayed against its current balance.

## Consequences

Retries, redeliveries and replays are safe by construction. The guarantee lives in the database rather than in the consumer's memory, so it holds across restarts and multiple consumer instances.
