---
title: "Fail closed: missing facts mean manual review"
date: 2026-12-11T11:00:00Z
kind: adr
summary: A rule that can't be evaluated never lets an action through.
areas: [agents, fintech]
system: countersign
---

**Status:** Accepted

## Context

An agent might leave out a fact a rule depends on, on purpose or by accident. OPA might be down. No rules might be published yet. In each case the easy default is to allow, and that's exactly when money goes missing.

## Decision

- A rule that reads a fact that wasn't sent sends the action to manual review.
- No published rules, or the policy engine being down, also means manual review.

## Consequences

Agents can't skip a check by leaving a field out. An incomplete integration shows up as more manual reviews, not as actions slipping through.
