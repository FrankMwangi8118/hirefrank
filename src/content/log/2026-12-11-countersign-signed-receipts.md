---
title: Signed agents, and receipts tied to the exact action
date: 2026-12-11T10:00:00Z
kind: adr
summary: An approval for one payout can't be reused for a different one.
areas: [agents, fintech]
system: countersign
---

**Status:** Accepted

## Context

An approval is only worth something if it can't be replayed or applied to a different action.

## Decision

- Each agent is registered with an Ed25519 public key and bound to an accountable owner. It signs every request as a compact JWS. Unsigned, forged, expired, replayed or long-lived requests are refused, each with its own error code.
- Every `allow`, and every approved step-up, comes with an Ed25519-signed receipt that's valid for 15 minutes and contains a SHA-256 hash of the action's event, facts and reference.
- Before acting, the platform checks the receipt against `/.well-known/jwks.json` and recomputes the hash for what it's about to do.

## Consequences

An approval for a €14,000 payout to one payee can't be used for a different amount or payee.
