---
title: Opening an approval link changes nothing
date: 2026-12-11T14:00:00Z
kind: adr
summary: Mail scanners click links too. Only pressing Approve or Reject counts, and the link is treated as a credential.
areas: [agents, fintech]
system: countersign
---

**Status:** Accepted

## Context

Approvers get a one-time link by email. Corporate mail security scanners open every link in every email to check it. If opening the link approved the action, a scanner would be approving payouts.

## Decision

- `GET` on the link only renders the approval page. Only the `POST` from pressing **Approve** or **Reject** changes anything, and two clicks at once count once.
- Each person who may answer gets their **own** link, so every answer is attributable to one person.
- Only the SHA-256 hash of the token is stored. A database leak doesn't hand out working links.
- The page treats the token as a credential: `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY` and a CSP with `default-src 'none'` and `frame-ancestors 'none'`. The token can't end up in a cache, leak through a referrer, or be clickjacked in a frame.
- Steps Countersign can't carry out on that page (KYC, document, liveness) get no link. The platform does them and reports the result through the API.

## Consequences

Approvals happen only when a human presses a button, which is exactly what the audit trail claims.
