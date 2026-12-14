---
title: agent-hip
summary: Human-in-the-loop for AI agents. Before an agent sends a payout, issues a refund or bans a user, agent-hip checks the company's rules and answers allow, deny, or "a person must act first".
areas: [agents, fintech]
status: In progress
featured: true
order: 1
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

AI agents are starting to act on their own: sending payouts, publishing posts, issuing refunds, changing accounts. Most of those actions are fine. Some need a person first.

agent-hip sits between an agent and the action. The platform asks agent-hip before acting, and gets one of three answers:

- **allow**, with a signed receipt
- **deny**, with the reason
- **step_up**: one or more people must act first. That can be "was this you?", KYC, a document, liveness, approval by N checkers (never the agent's own owner), manual review, a hold or a notification.

agent-hip finds the right people, reaches them by email or the mobile app, enforces who may answer and by when, and reports back with a receipt.

## Example

A remittance company's payout agent wants to send €14,000 to a new payee. The rules say a new payee needs the agent's owner to confirm, and anything over €5,000 needs a checker. The owner confirms in the app, a checker approves, and the platform gets a receipt it can verify before the money moves.

## How a decision is made

```mermaid
sequenceDiagram
  participant A as AI agent
  participant P as Platform
  participant H as agent-hip
  participant O as OPA (company rules)
  participant U as People
  A->>P: Signed action (Ed25519 JWS)
  P->>H: Decide this action
  H->>O: Rules + facts
  O-->>H: allow / deny / step_up
  alt step_up
    H->>U: Email link or mobile app
    U-->>H: Answers, in order
  end
  H-->>P: Webhook + signed receipt
  P->>P: Check receipt and action hash, then act
```

It isn't limited to payments. Anything an agent does can be an event with facts: `post.publish`, `ad.launch`, `refund.create`, `deploy.production`, `user.ban`.
