---
title: One service kit, one shared Access contract
date: 2026-11-28T16:00:00Z
kind: adr
summary: Every backend gets the same errors, token checks, docs and Access client from one dependency.
areas: [devex]
system: masqanni
---

**Status:** Accepted

## Context

Each new service (Property, Sales, Leasing) needs the same plumbing: validating tokens from two Keycloak realms, mapping roles to authorities, a consistent error envelope, API docs with the right sign-in buttons, and a client for the Access service. Copied by hand, these drift within weeks.

## Decision

`libs/service-kit` is one dependency that switches on through auto-configuration:

- **Errors**: one handler answers every failure in the `{ success, error }` envelope, and each service's error codes implement a shared interface.
- **Security**: `ServiceSecurity.apply(http)` validates tokens from each realm, checks the audience, and maps `ROLE_` / `STAFF_` / `SERVICE_` authorities. Services only declare their URL rules.
- **Access contract**: `ObjectType`, `ObjectRef`, `Action`, `SubjectRef` and the `/internal` request bodies are shared types, used by both the Access service and its clients, so they **cannot drift**.
- **Access client**: calls the Access service as the service's own Keycloak client (client credentials). Its rejections keep their codes, an outage becomes `503 ACCESS_SERVICE_UNAVAILABLE`, and a 401/403 from it is logged as a misconfiguration.

## Consequences

A new backend is a module with its own business logic and almost no plumbing. A change to the Access contract is a compile error everywhere it matters.
