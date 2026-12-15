---
title: Permissions are a pure function of relationships
date: 2026-11-28T14:00:00Z
kind: adr
summary: One evaluator with no I/O decides every permission, so the property rules are unit tests, not integration tests.
areas: [devex]
system: masqanni
---

**Status:** Accepted

## Context

Property permissions are full of rules that interact: own-portfolio switches, sold units, agency appointments, agents assigned to some units but not others, companies acting as buyers. Spread across services and queries, rules like these contradict each other in ways nobody notices until a tenant sees another tenant's lease.

## Decision

- `RolePolicy` maps each role to its actions.
- `PermissionEvaluator` takes a **snapshot of the relevant relationships** (the person's, on the target and its ancestors) and returns the effective permissions. No database, no HTTP.
- Every service asks through one entry point: `AuthorizationService.require(person, action, object)` inside the Access service, or `POST /internal/authorizations/check` from other services through the shared client. Repair approvals also carry a money ceiling, in KES cents, that comes back with the permissions.

## Consequences

Each rule is a few lines with its own tests, and a new rule can't quietly bypass the others. The Access service becomes a hard dependency of every request, so it has to stay small and fast. Being pure makes that easier.
