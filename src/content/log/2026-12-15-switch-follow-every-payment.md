---
title: Follow every payment to a final status
date: 2026-12-15T13:00:00Z
kind: adr
summary: "Callbacks move payments on, polling catches the ones a provider never calls back about, and a final status can't be overwritten."
areas: [fintech]
system: remittance-switch
---

**Status:** Accepted · in production

## Context

Providers report results by callback, but callbacks get lost, arrive late, arrive twice, or never come. A payment that sits `IN_PROCESS` forever is a customer phoning support. A late callback that flips a completed payment to failed is worse.

## Decision

- **Callbacks** are authenticated and stored with their headers, body and hash, so every provider claim can be checked later.
- **Polling** catches what callbacks miss: every 10 minutes, payments still with a provider and between 5 minutes and 2 days old are queried. After two days a payment is no longer polled, which bounds the load and leaves the long tail to operations.
- **Final statuses are final.** `COMPLETED`, `FAILED`, `CANCELLED` and `REVERSED` can only change through a maker-checker action such as a reversal, never through a later callback.
- **An unclear outcome stays visible.** A timeout or server error on send leaves the payment where the status check and operations can see it, so it's reconciled before anyone resends.
- Scheduled jobs take a **database lock**, so with several replicas each job still runs once.
- Operations get an **alert** after three problem statuses within five minutes for the same company and account group.

## Consequences

Every payment ends somewhere definite, and an outcome is never decided by whichever message arrived last. Operations still own the rare payment that's silent for more than two days.
