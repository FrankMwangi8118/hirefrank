---
title: Roles live on relationships, not on the account
date: 2026-11-28T12:00:00Z
kind: adr
summary: Who may do what is decided per unit, project or company, and never stuffed into the login token.
areas: [devex]
system: masqanni
---

**Status:** Accepted

## Context

In property, the same person can be a buyer of one unit, the owner of another, a tenant somewhere else, and an agent for a company. Account-level roles can't express that, and putting unit or lease roles into tokens makes them huge and stale.

## Decision

- Keycloak answers **who is this person**. The Access service answers **what may they do on this object**.
- A relationship is subject + role + object + status + dates. A role on a parent (an organisation or project) reaches everything below it.
- Tokens stay thin: id, email, realm roles and the organisation claim. Unit, lease, purchase and project-limited roles are never put in tokens.
- Feature code calls `AuthorizationService.require(person, action, object)`; other services call the Access service's `/internal/authorizations/check`.

## Consequences

- Permissions change the moment a relationship changes, with no re-login.
- Every permission check is a call to the Access service, so it has to stay fast and available.
