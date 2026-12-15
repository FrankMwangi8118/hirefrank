---
title: Configuration gaps fail loudly; missing data is flagged, not hidden
date: 2026-12-08T14:00:00Z
kind: adr
summary: The worst risk score is a wrong one that looks right.
areas: [regtech]
system: screening-and-cra
---

**Status:** Accepted

## Context

A scoring engine has two ways to quietly produce a misleading number: a value that no rule covers gets zero points, or an attribute the client didn't send is scored as if it were low risk. Both produce a tidy LOW that nobody questions.

## Decision

- Rules for an attribute are tried in priority order (`EXACT`, `SET`, `RANGE`, `BOOLEAN`, then a `DEFAULT` catch-all). If a value matches no rule and there's no default, the engine **throws**. That's a model configuration error, and it surfaces as one.
- If an attribute is missing from the customer's data, the assessment is marked **incomplete**. The partial score is still computed and stored, but it can't be mistaken for a full one.
- Override conditions declare per operator whether they can evaluate a missing attribute (`exists` can, `gt` can't), so a missing value never accidentally satisfies or blocks an override.

## Consequences

Model gaps are found when the model is first used, not in an audit. Downstream systems can treat incomplete assessments differently, for example by routing them for manual review.
