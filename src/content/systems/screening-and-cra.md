---
title: Screening & customer risk assessment
summary: Screens customers against sanctions, debarment and PEP lists, then scores them LOW, MEDIUM or HIGH with a risk model each client defines as data. Every score can be explained to an auditor months later.
areas: [regtech, fintech]
status: Early, working
featured: true
order: 2
repo: https://github.com/intact-id/screening-and-cra-service
overview:
  problem: Banks and fintechs must check every customer against sanctions and PEP lists and rate how risky they are. Risk models usually live in spreadsheets or code, can't change without a deploy, and nobody can explain last year's ratings.
  solution: One service that screens a customer, scores them with the client's own risk model, and saves a line-by-line breakdown of how every level was reached.
  today: Screening with three engines, risk models and assessments are working. Ongoing monitoring, authentication and more tests come next.
stack:
  - name: Java, Spring Boot
    why: A multi-tenant service. The scoring engine itself is plain Java with no framework, so it's easy to test and reuse.
  - name: Postgres, Flyway
    why: Risk models and assessments are append-only rows. Schema changes only through migrations; Hibernate just validates.
  - name: OpenSanctions, yente, motiva
    why: Three matching engines, chosen per request. Self-hosted yente or motiva keeps customer data inside your network.
  - name: OpenFeign
    why: One routing client in front of all three engines.
---

Built as the compliance backend for Intact ID.

## The flow

```mermaid
flowchart LR
  A[Client app] -->|POST /v1/assessments| B[Load tenant's active risk model]
  B --> C[Screen customer]
  C --> D[Add sanctions, PEP and adverse-media results]
  D --> E[Score each attribute]
  E --> F[Roll up into categories]
  F --> G[Overall score]
  G --> H[Apply override rules]
  H --> I[(Save assessment + full breakdown)]
```

## A worked example

A bank scores an individual: Geography 20, Customer profile 35, Screening 80. Weighted, that's 42.5, which is MEDIUM. The bank's policy says a PEP is always HIGH, so the override raises it to **HIGH**, and the assessment records that the override was applied. Anyone can open the assessment later and see every number.

## The details

**Screening.** A person (name, father's name, date of birth) or a business (name, jurisdiction) is checked against sanctions, sanctions-linked, debarment and PEP lists. The verdict is `NO_HIT` (nothing above a 0.8 match), `POTENTIAL_MATCH` (an analyst should review) or `CONFIRMED_MATCH` (an exact match).

**Risk models.** Each tenant's model is a JSON document: weighted categories with their own bands, attributes inside each category, rules that turn a value into 0–100 points, thresholds that turn a score into a level, and override rules that can only raise a level. Models are versioned DRAFT → ACTIVE → RETIRED and never edited once live.

**Validation.** A model can't be activated unless its bands are contiguous and cover 0–100, scores are in range, keys are unique, and it has a sanctions override.

**Assessments.** Each run is saved permanently, with a contribution line for every attribute: the value, the rule that matched, the points and the weight.
