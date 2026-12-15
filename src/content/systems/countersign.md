---
title: Countersign
summary: An approval layer for AI agents. Before an agent moves money or changes an account, Countersign evaluates the action against the company's own rules and answers allow, deny, or "these people must act first", then hands back a signed receipt bound to that exact action.
areas: [agents, fintech]
status: In progress
featured: true
order: 1
overview:
  problem: "Agents are getting write access to real systems: payouts, refunds, account changes. Most of those calls are routine and a few need a human, but there's rarely a clean way to tell them apart at runtime, or to prove afterwards who approved what."
  solution: A decision service in the call path. It verifies the agent's signature, runs the tenant's rules through OPA, and either lets the action through, refuses it, or opens a step-up (owner confirmation, KYC, N-of-M approval, manual review). Once satisfied, it returns a receipt the platform checks before it acts.
  today: Working end to end, with the API, a web console, emailed approval links and an Expo approver app. Pre-1.0.
stack:
  - name: Java 17, Spring Boot 3.5
    why: The decision API, step-up engine, approval pages and outboxes.
  - name: Open Policy Agent (Rego)
    why: One generic policy evaluates every tenant's rules. Rules travel in the query input, so OPA holds no tenant state.
  - name: Postgres, Flyway
    why: Rule versions, step-ups, outboxes and the hash-chained decision ledger, with an append-only trigger on decisions.
  - name: Ed25519, JWS (jjwt)
    why: Agents sign every request with their own key; Countersign signs receipts with its key, published as JWKS.
  - name: React Native (Expo Router)
    why: The approver app, with an inbox of only the steps this person may answer right now.
---

## One request, end to end

A remittance company's payout agent wants to send €14,000 to a payee it has never paid before. The company has two rules: a new payee needs the agent's owner to confirm it was them, and anything over €5,000 needs a checker's approval. Countersign answers `step_up` with two ordered steps. The owner confirms in the app, a checker (who can't be the owner) approves, and the platform receives a webhook and a receipt. Before releasing the money, the platform checks the receipt's signature and recomputes the action hash over the payout it's about to send.

```mermaid
sequenceDiagram
  participant A as AI agent
  participant P as Platform
  participant C as Countersign
  participant O as OPA
  participant U as Owner / checkers
  A->>P: Action, signed with the agent's Ed25519 key
  P->>C: POST /v1/decisions
  C->>C: Verify signature, add trusted facts
  C->>O: Event + facts + tenant rules
  O-->>C: step_up: [require_login, require_approval]
  C->>U: One-time email link / app inbox
  U-->>C: Answers, step by step
  C-->>P: Signed webhook + Ed25519 receipt
  P->>P: Verify receipt, recompute action hash, then pay
```

## Rules are data, the policy is generic

Companies never write Rego. They publish YAML: an event, conditions on the action's facts, and the steps to take.

```yaml
defaults:
  on_no_match: allow
rules:
  - id: new-payee
    on: payout.create
    when:
      - { field: payee.is_new, op: eq, value: true }
    then:
      - { type: require_login, who: agent_owner }
  - id: big-payout
    on: payout.create
    when:
      - { field: amount, op: gt, value: 5000 }
    then:
      - { type: require_approval, from: "role:checker", count: 1 }
```

Countersign validates the YAML in full on publish and stores it as a new version. On every decision it sends the active version to OPA as `input.rules`, and a single policy, `decision.rego`, evaluates it. OPA never stores per-tenant policy, and rolling back is just activating an older version.

The policy's semantics are deliberately boring:

- **Every matching rule applies.** `deny` beats everything, and any human step beats `allow`.
- **Steps come back cheapest first:** login, KYC, document, liveness, approval, review, hold, notify. A person is never asked to approve something an automatic check would have stopped.
- **Several reasons for review merge into one** manual-review step that lists them all.

## Failing closed

The cases where a naive system would wave an action through all go to manual review instead:

- A condition that compares a fact the caller didn't send emits `manual_review` with reason `missing_fact:<field>`. Leaving out `amount` can't dodge an amount rule.
- A tenant with no published rules gets review, not allow.
- If OPA is unreachable, the decision is recorded as a step-up with reason `policy_engine_unavailable`.

Facts about the agent and its owner (`agent.verified`, `agent.status`, `agent.age_days`, `owner.roles`…) are computed by Countersign. Anything the caller sends under `agent.*` or `owner.*` is dropped, so rules can rely on them.

## Agent identity

Each agent is registered with an Ed25519 public key and bound to an accountable owner. It signs each request as a compact JWS (`alg: EdDSA`, `kid` = agent id) carrying the event, reference and facts. Only the signed claims count. The checks run in order, each with its own error code: unknown agent, bad signature, expired, lifetime over five minutes (with 60 s of clock skew), agent not active, and replayed. The `jti` is recorded in the same transaction as the decision, so a request can't be replayed between the check and the write.

## The step-up state machine

The step-up logic is a pure class with the database and clock passed in, so every case is unit-testable:

- Steps run one at a time, in the order the policy returned them.
- Each step names who may complete it: the agent's owner, or anyone holding a role.
- `require_approval` needs `count` different people. With maker-checker on (the default), the agent's owner can't be one of them.
- One rejection rejects the whole step-up, and running out of time expires it. `hold` steps add to the deadline instead of eating into it, and `notify` steps complete immediately.
- If the agent is suspended or revoked while approvals are pending, the step-up fails before anyone can approve it.

## Receipts

An `allow`, or an approved step-up, comes with an Ed25519-signed receipt that is valid for 15 minutes. It carries the **action hash**: SHA-256 over `{"event","facts","ref"}` serialised as canonical JSON (keys sorted at every level, no whitespace). The platform recomputes that hash over what it's about to execute. An approval for one payout can't be replayed against a different amount or payee.

## An audit trail you can verify

Every decision is appended to a per-tenant hash chain. Each entry hashes the previous entry's hash, its sequence number, the event, agent, action hash, outcome, actions, facts, rule-set version, policy version and timestamp, again as canonical JSON. Appends lock the tenant's `ledger_heads` row (`PESSIMISTIC_WRITE`), so two decisions never share a sequence number. A Postgres trigger raises on any `UPDATE` or `DELETE` of a decision. `GET /v1/decisions/chain/verify` recomputes the chain and reports the first entry whose hash or link doesn't match.

## Getting the answer back

Webhooks go through a transactional outbox: they're queued in the same transaction as the state change, so one is sent if and only if the change commits. Each is signed with HMAC-SHA256 over `t.body` and retried on anything but a 2xx, with gaps growing from 30 s to 12 h over 8 attempts (about a day) before it's marked failed. Approvers get their own one-time email link (only its hash is stored, opening it changes nothing, and a double click counts once), or they answer in the app after signing in with an emailed six-digit code.
