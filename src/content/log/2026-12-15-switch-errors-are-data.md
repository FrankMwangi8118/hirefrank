---
title: A payment only fails when a mapping says so
date: 2026-12-15T15:00:00Z
kind: adr
summary: "Unknown provider errors go to a person, never straight to FAILED, and what each known error means lives in a table, not in code."
areas: [fintech]
system: remittance-switch
---

**Status:** Accepted · in production

## Context

Every payout provider has its own error vocabulary, and the same words mean different things at different providers. Marking a payment `FAILED` tells the sender their money didn't go, and they may send it again. If the provider actually paid, that's a double payout. Hard-coding each provider's errors means a release for every new provider and every new message.

## Decision

- A **mapping table** links each provider error to a switch status, an error code and optional actions. It matches by error code, or by message with `EXACT`, `CONTAINS`, `STARTS_WITH`, `ENDS_WITH` or `REGEX`.
- **Unmapped errors become `PROCESSING_FAILED`**, which isn't final and is reported as pending. A person decides. Only a mapping can turn a provider result into `FAILED`.
- Mappings can trigger actions: **raise an alert** to chosen groups, **change provider** to the next backup (unless routing is strict), or **mark the provider unhealthy** so routing stops sending it new payments.
- Mappings can be toggled on and off, and every change is kept in the mapping's history.

## Consequences

A new provider error is a row, not a deployment, and an unfamiliar one can't silently fail a payment that might have been paid. The cost is a queue of `PROCESSING_FAILED` payments for operations, which shrinks as mappings are added.
