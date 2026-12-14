---
title: "Mobile SDK: a hosted widget or a headless client, and no keys in the app"
date: 2026-11-22
kind: adr
summary: Two ways to integrate KYC into a React Native app, and why the real decision always comes from the backend.
areas: [devex, regtech]
system: intact-id
---

**Status:** Accepted

## Context

Some teams want verification working today. Others want their own native capture screens. A mobile app can't be trusted with API keys or with the final decision.

## Decision

The React Native SDK offers two ways in:

- **`IntactKycModal` / `IntactKycView`**: the hosted widget inside the app, with document capture, quality checks, head-turn liveness and the result screen.
- **`IntactKyc`**: a headless client for the draft API (save details, upload photos, submit, wait, resume later) for teams building their own screens.

Either way, the company's backend creates a 15-minute session with its API key, scoped to one user. What the app reports is a hint for the UI; the real decision comes from the webhook or the verify endpoint on the backend.

## Consequences

The easy path and the custom path share one session and draft API, and secrets never ship in an app bundle.
