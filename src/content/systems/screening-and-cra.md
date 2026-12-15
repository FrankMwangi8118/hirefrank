---
title: Screening & customer risk assessment
summary: A multi-tenant service that screens customers against sanctions, debarment and PEP data, then scores them with a risk model each client defines as versioned data. Every assessment keeps a contribution line per attribute, so a score from two years ago can still be explained line by line.
areas: [regtech, fintech]
status: Early, working
featured: true
order: 2
repo: https://github.com/intact-id/screening-and-cra-service
overview:
  problem: Regulated firms must screen every customer and rate their risk, and an auditor can ask years later why someone was rated HIGH. In most places the model lives in a spreadsheet or in code, so changing it needs a release and explaining an old score means archaeology.
  solution: Screening through OpenSanctions (hosted, or self-hosted yente or motiva) feeds a pure scoring engine that runs the client's active model. Models are immutable once active, assessments are append-only, and each one stores exactly how its level was reached.
  today: Screening on all three engines, model create/validate/activate, and assessments with full breakdowns all work. Next up are scheduled reassessment, authentication, and more tests around the engine.
stack:
  - name: Java 25, Spring Boot 4
    why: A multi-tenant REST service. The scoring engine is plain Java records with no Spring or JPA, so it runs anywhere, including in a test.
  - name: Postgres, Flyway
    why: Tenants, models, rules, thresholds, overrides and assessments as rows. 16 migrations; Hibernate only validates the schema.
  - name: OpenSanctions, yente, motiva
    why: Three matching backends behind one client. Self-hosted yente or motiva keeps customer data inside your own network.
  - name: OpenFeign
    why: One routing client sends each match to the engine picked for that request.
  - name: BigDecimal throughout
    why: Weights and points are exact decimals, so the stored breakdown adds up to the stored score.
---

Built as the compliance backend for Intact ID.

## One assessment

```mermaid
flowchart LR
  A[POST /v1/assessments] --> B[Load tenant's ACTIVE model as a snapshot]
  B --> C[Screen: OpenSanctions / yente / motiva]
  C --> D[Fold sanctions, PEP, adverse media into the attribute payload]
  D --> E[Score attributes]
  E --> F[Roll up categories]
  F --> G[Combine]
  G --> H[Overrides: raise only]
  H --> I[(Assessment + contribution lines + screening snapshot)]
```

A bank scores an individual. Geography comes out at 20 (LOW), customer profile at 35 (LOW) and screening at 80 (HIGH). With weights 0.4/0.3/0.3, the weighted sum is 42.5, which is MEDIUM. The bank has an override, `pep = true → HIGH`, so the final level is HIGH and the assessment records that an override fired. `GET /v1/assessments/{id}?include=breakdown` returns every one of those numbers.

## Screening as just another input

A person (name, father's name, date of birth) or a business (name, jurisdiction) is matched against sanctions, sanctions-linked, debarment and PEP collections. The verdict is `NO_HIT` (nothing above 0.8), `POTENTIAL_MATCH` (similar names, for an analyst) or `CONFIRMED_MATCH` (a 1.0 match).

The engine is chosen per request: the hosted API, self-hosted **yente**, or **motiva**, a low-memory Rust matcher. They share one threshold and one set of topic filters, so switching engines doesn't change what counts as a hit. The results are then folded into the customer's attributes (`sanctions`, `pep`, adverse media). From the model's point of view, screening is an input like any other, and each assessment keeps a snapshot of the screening result it was scored on.

## The scoring engine

`risk.engine` is a set of records and static functions that take an immutable snapshot of the model plus an attribute payload and return a result. There's no I/O, no Spring and no JPA, which makes it trivially testable. The same code could replay a draft model against past customers before it goes live.

1. **Scope.** Categories are tagged `ONBOARDING` or `POST_ONBOARDING`. Behavioural categories only count once there's post-onboarding data.
2. **Attributes.** Each attribute's rules are tried in priority order: `EXACT`, `SET`, `RANGE`, `BOOLEAN`, then a `DEFAULT` catch-all. The first match gives 0–100 points. A model with no matching rule and no default is a configuration error, and it fails loudly. A missing attribute marks the assessment **incomplete**, so a partial score is never mistaken for a full one.
3. **Roll-up.** Each category combines its attributes by `WEIGHTED_SUM`, `WEIGHTED_AVG`, `AVERAGE` or `MAX`, then maps the score to a level using its own bands.
4. **Combine.** The category scores are combined, either as a weighted sum or by taking the highest, and the result is mapped to a level by the model's overall bands.
5. **Overrides.** These are hard policies written as JSON condition trees (`all` / `any` over `eq`, `in`, `gt`, `gte`, `exists`…). They're parsed into a sealed `Condition` type and evaluated with pattern matching. Each operator declares whether it can evaluate a missing attribute. Every override is evaluated and its result stored, whether it fired or not. An override can only raise the level, never lower it.

Every scored attribute is written as a contribution line: category, attribute, the value seen, the rule that matched, points, weight and weighted points.

## Models are versioned, never edited

A model goes `DRAFT → ACTIVE → RETIRED`. Activating a draft retires the current active one, and only one model is active per tenant and customer type. A live model is never modified; to change scoring, you activate a new version, so every historical assessment still points at the exact model that produced it.

Activation is where the guardrails live, because there's no code review on a model change. Threshold bands must be contiguous and cover 0–100, scores must be in range, keys must be unique, and the model **must contain a sanctions override**. That way no weighting can average a sanctioned customer down to MEDIUM.
