---
title: Webhooks and emails go through transactional outboxes
date: 2026-12-11T15:00:00Z
kind: adr
summary: A notification is sent if and only if the change it reports commits.
areas: [agents]
system: countersign
---

**Status:** Accepted

## Context

When a step-up is approved, three things must agree: the database says approved, the platform receives the webhook, and the next approver gets their email. Sending HTTP or SMTP inside the transaction ties commits to slow, failing networks. Sending after the commit can lose the message if the process dies in between.

## Decision

- Webhooks and emails are written as rows **in the same transaction** as the change they report. If the transaction rolls back, there's nothing to send.
- A sender delivers queued rows afterwards. For webhooks, any 2xx counts as delivered, and anything else is retried with growing gaps (30 s, 2 min, 10 min, 30 min, 1 h, 3 h, 6 h, 12 h), 8 attempts over about a day, before the row is marked failed.
- Webhooks are signed with HMAC-SHA256 over `t.body` with a timestamp, so receivers can reject forgeries and replays.
- A tenant with no webhook URL queues nothing. `GET /v1/step-ups/{id}` always shows the current state.

## Consequences

No phantom notifications for changes that didn't happen, and no lost ones for changes that did. Receivers must accept at-least-once delivery, which the signed timestamp and the step-up id make easy to deduplicate.
