---
title: Accept fast, process in the background, never send twice
date: 2026-12-15T14:00:00Z
kind: adr
summary: "Intake is idempotent on the transaction id and answers at once; screening, quoting and sending run on actors."
areas: [fintech]
system: remittance-switch
---

**Status:** Accepted · in production

## Context

Sending a payment involves screening, possibly a quotation, and a call to a provider that can take seconds or time out. Holding the caller's request open for all of that couples the platform's latency to the slowest provider. Retries from the caller then risk the same payment being sent twice.

## Decision

- Payments arrive as ISO 20022 **`pacs.008`** (JSON or XML), and status is reported as **`pacs.002`**. Only the routing service may submit.
- **Idempotent intake:** a repeated transaction id returns the stored payment and is never processed again.
- The payment is saved as `RECEIVED` and answered **immediately**. Screening, quoting and sending run in the background on **Akka actors**.
- A hold flag on the request parks the payment as `ON_HOLD` until someone releases it under maker-checker.
- Provider settings are read from the database when they're needed, with no cache, so a changed endpoint applies to the next payment without a restart.

## Consequences

Caller retries are harmless, and a slow provider doesn't slow intake. The status of a payment lives in the switch and is reported through callbacks and `pacs.002`, so callers must treat the first answer as "accepted", not "paid".
