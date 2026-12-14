---
title: A scoring engine with no framework in it
date: 2026-12-08T09:00:00Z
kind: adr
summary: Plain Java records and functions, so it's easy to test and can replay a new model against past customers.
areas: [regtech]
system: screening-and-cra
---

**Status:** Accepted

## Decision

The `risk.engine` package is pure Java records and static functions, with no Spring and no JPA. The service around it loads models and saves assessments; the engine only computes.

## Consequences

- The engine can be unit-tested without starting anything.
- The same code can be reused, for example to simulate a new model version against past customers before it goes live.
