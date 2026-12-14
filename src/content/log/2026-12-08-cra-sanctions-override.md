---
title: No risk model goes live without a sanctions override
date: 2026-12-08T11:00:00Z
kind: adr
summary: A confirmed sanctions match is always HIGH, whatever the weights say.
areas: [regtech]
system: screening-and-cra
---

**Status:** Accepted

## Context

With weights in the hands of each client, a model could be configured so that a sanctioned customer averages out to MEDIUM.

## Decision

The service refuses to activate a model that lacks a sanctions override. Activation also checks that threshold bands are contiguous and cover 0–100, that scores are in range, and that keys are unique.

## Consequences

Clients keep control of their model, inside a floor the law already sets.
