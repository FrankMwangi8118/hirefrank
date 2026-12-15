---
title: The job queue is a Postgres table
date: 2026-11-18T10:00:00Z
kind: adr
summary: FOR UPDATE SKIP LOCKED gives safe concurrent workers without running a broker.
areas: [devex]
system: 360view
---

**Status:** Accepted

## Context

Tiling a panorama takes seconds to minutes and shouldn't block the upload request. The work needs a queue that several workers can drain, that survives restarts, and that recovers when a worker dies mid-job. The data already lives in Postgres.

## Decision

- A `job` table with `queued | running | done | failed`, an attempt counter and a partial index on queued rows.
- Workers claim with a single `UPDATE … WHERE id = (SELECT … FOR UPDATE SKIP LOCKED LIMIT 1) RETURNING …`. Concurrent workers skip rows another has locked, so no job is ever claimed twice.
- Failures go back to `queued` until 3 attempts; bad input (not a 2:1 panorama) fails at once.
- A sweep every minute requeues jobs that have been `running` for more than 10 minutes.
- The worker is a Spring component behind a flag, so the same build runs as API-only, worker-only or both.

## Consequences

There's no broker to run, and the queue gets transactions, backups and inspection with plain SQL for free. The trade-off is polling (every second) and throughput bounded by one table, which is far beyond what image processing needs.
