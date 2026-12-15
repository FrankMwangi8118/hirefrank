---
title: Company rules in YAML, run by one generic OPA policy
date: 2026-12-11T12:00:00Z
kind: adr
summary: Companies describe when a person must step in. They never write code.
areas: [agents]
system: countersign
---

**Status:** Accepted

## Context

Every company has different rules for when an agent needs a human: a new payee, an amount over a limit, a production deploy. Asking each company to write policy code would put a programmer between compliance and every rule change.

## Decision

Each company writes its rules in YAML: an event, conditions on the action's facts, and the steps to take. A single generic Rego policy in OPA evaluates every company's rules. Every publish is a new version, takes effect at once, and can be rolled back.

```yaml
rules:
  - id: big-payout
    on: payout.create
    when:
      - { field: amount, op: gt, value: 5000 }
    then:
      - { type: require_approval, from: "role:checker", count: 2 }
```

## How rules combine

- Every matching rule applies.
- `deny` beats everything; any human step beats `allow`.
- Steps run cheapest first: login, KYC, document, liveness, approval, review, hold, notify.

## Consequences

- Rules are validated in full before they're saved, and every problem is reported at once.
- Countersign adds facts callers can't fake, such as `agent.verified` and `owner.roles`, so rules can rely on them.
