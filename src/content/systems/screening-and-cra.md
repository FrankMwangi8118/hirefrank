---
title: Screening & customer risk assessment
summary: Screens customers against sanctions, debarment and PEP lists, then scores them LOW, MEDIUM or HIGH with a risk model each client defines as data. Every score can be explained to an auditor months later.
areas: [regtech, fintech]
status: Early, working
featured: true
order: 2
repo: https://github.com/intact-id/screening-and-cra-service
stack:
  - name: Java, Spring Boot
    why: A multi-tenant service; the scoring engine itself is plain Java with no framework, so it's easy to test and reuse.
  - name: Postgres, Flyway
    why: Risk models and assessments are append-only rows. Schema changes only through migrations; Hibernate just validates.
  - name: OpenSanctions, yente, motiva
    why: Three matching engines, chosen per request. Self-hosted yente or motiva keeps customer data inside your network.
  - name: OpenFeign
    why: One routing client in front of all three engines.
---

Built as the compliance backend for Intact ID. It answers the two questions every regulated financial company must ask about each customer:

1. **Is this person or business on a sanctions, debarment or PEP list?** That's screening.
2. **Given everything we know, how risky are they?** That's the customer risk assessment.

## The problem

Regulators expect a risk-based approach, but in practice risk models live in spreadsheets or in code, can't be changed without a deploy, and nobody can explain why a customer was rated HIGH last year.

## How a customer gets a risk level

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

## Worked example

A bank scores an individual: Geography 20, Customer profile 35, Screening 80. Weighted, that's 42.5, which is MEDIUM. The bank's policy says a PEP is always HIGH, so the override raises it to **HIGH**, and the assessment records that the override was applied. Anyone can open the assessment later and see every number.

## What's next

Ongoing monitoring, authentication, unit tests for the scoring engine, and a dedicated adverse-media source.
