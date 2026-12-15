---
title: agent-hip
summary: Human-in-the-loop for AI agents. Before an agent sends a payout, issues a refund or bans a user, agent-hip checks the company's rules and answers allow, deny, or "a person must act first".
areas: [agents, fintech]
status: In progress
featured: true
order: 1
overview:
  problem: AI agents now act on their own, sending payouts, refunds and account changes. Most actions are fine, but some need a person to approve them first, and most platforms have no safe way to ask.
  solution: agent-hip sits between the agent and the action. It checks the company's own rules and answers allow, deny, or "these people must act first", then collects those approvals and hands back a signed receipt.
  today: Working end to end, with a web console, email approvals and a mobile approver app. Version 0.1, still in development.
stack:
  - name: Java 17, Spring Boot 3.5
    why: The service, its API and the approval pages.
  - name: Open Policy Agent (Rego)
    why: One generic policy runs every company's YAML rules, so companies never write code.
  - name: Postgres, Flyway
    why: Rules, step-ups and an append-only, hash-chained decision ledger.
  - name: Ed25519 / JWS
    why: Agents sign every request, and every allow comes with a signed receipt tied to that exact action.
  - name: React Native (Expo)
    why: The approver app, so a checker can answer from their phone.
---

## The idea in one example

A remittance company's payout agent wants to send €14,000 to a new payee. The company's rules say a new payee needs the agent's owner to confirm it was them, and anything over €5,000 needs a checker's approval. The owner confirms in the app, a checker approves, and the platform gets a receipt it can verify before the money moves.

## The flow

```mermaid
sequenceDiagram
  participant A as AI agent
  participant P as Platform
  participant H as agent-hip
  participant O as OPA (company rules)
  participant U as People
  A->>P: Signed action
  P->>H: Decide this action
  H->>O: Rules + facts
  O-->>H: allow / deny / step_up
  alt step_up
    H->>U: Email link or mobile app
    U-->>H: Answers, in order
  end
  H-->>P: Webhook + signed receipt
  P->>P: Check receipt, then act
```

Every action gets one of three answers:

- **allow**, with a signed receipt
- **deny**, with the reason
- **step_up**: one or more people must act first. That can be "was this you?", KYC, a document, liveness, approval by N checkers (never the agent's own owner), manual review, a hold or a notification.

It isn't limited to payments. Anything an agent does can be an event with facts: `post.publish`, `ad.launch`, `refund.create`, `deploy.production`, `user.ban`.

## The details

**Rules.** Each company writes YAML: an event, conditions on the action's facts, and the steps to take. Every matching rule applies; `deny` beats everything and any human step beats `allow`. Steps run cheapest first: login, KYC, document, liveness, approval, review, hold, notify. Every publish is a new version and can be rolled back.

**Signed requests.** Each agent has an Ed25519 key and an accountable owner, and signs every request as a compact JWS. Unsigned, forged, expired, long-lived or replayed requests are refused, each with its own error code.

**Reaching people.** Everyone who may answer gets their own one-time email link (only its hash is stored), or answers in the mobile app after signing in with an emailed code. The platform can also collect answers in its own UI.

**Reporting back.** Signed webhooks (`step_started`, `approved`, `rejected`, `expired`…) are written in the same transaction as the change and retried for about a day. Receipts are valid for 15 minutes and contain a hash of the exact action.

**Audit.** Every decision goes into a per-company, hash-chained ledger that a database trigger protects from edits; one endpoint recomputes the whole chain.
