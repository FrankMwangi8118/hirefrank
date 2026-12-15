---
title: Assessments are append-only and keep what they were scored on
date: 2026-12-08T13:00:00Z
kind: adr
summary: An old score can be reproduced exactly, because nothing it depended on can change underneath it.
areas: [regtech]
system: screening-and-cra
---

**Status:** Accepted

## Context

A regulator may ask, two years later, why a customer was rated MEDIUM. Answering needs the model as it was, the customer's data as it was, and the screening result as it was. Any of those can change in the meantime.

## Decision

- An assessment row is **never updated**. Each reassessment is a new row, so a customer's history is a sequence of immutable snapshots.
- Each assessment references the exact model id and version used. Models themselves are never edited once active.
- Each assessment stores the **screening snapshot** it was scored on and what triggered it: onboarding, a new screening hit, periodic monitoring, or an operator.
- Every scored attribute is a **contribution line**: the value seen, the rule that matched, the points, the weight and the weighted points. Every override evaluation is stored too, whether it fired or not.
- The schema changes only through Flyway migrations, and Hibernate runs in `validate` mode, so the stored structure can't drift silently.

## Consequences

"Why was this customer HIGH on 3 March?" becomes one API call that returns every number. Storage grows with every reassessment, which is the cost of a trail an auditor can actually follow.
