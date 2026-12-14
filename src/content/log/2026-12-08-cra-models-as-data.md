---
title: Risk models as data, not code
date: 2026-12-08T10:00:00Z
kind: adr
summary: Compliance changes weights, rules and thresholds without a deploy, and old scores stay reproducible.
areas: [regtech, fintech]
system: screening-and-cra
---

**Status:** Accepted

## Context

Each client scores customer risk differently, and their compliance teams change the model more often than engineers ship.

## Decision

A risk model is a JSON document stored as Postgres rows and created through the API:

- **Categories** (Geography, Customer profile, Screening), each with a weight and LOW/MEDIUM/HIGH bands
- **Attributes** inside each category, such as `country_of_residence`, `age` or `pep`
- **Rules** that turn an attribute's value into 0–100 points
- **Thresholds** that turn a score into a level
- **Overrides**: hard policies that can only raise a level, never lower it

Models are versioned: DRAFT → ACTIVE → RETIRED. A live model is never edited; you activate a new version. Assessments are saved permanently with a line for every scored attribute.

## Consequences

- No deploy for compliance changes.
- Any past score can be explained line by line.
- Validation has to be strict, because there's no code review on a model change. See the next decision.
