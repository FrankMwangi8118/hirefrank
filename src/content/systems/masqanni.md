---
title: Masqanni
summary: The access-control foundation for a property platform. Keycloak answers who someone is; an Access service answers what they may do on a unit, project or company, because roles live on relationships, not on accounts.
areas: [devex]
status: In progress
order: 4
stack:
  - name: Java, Spring Boot
    why: Access, Property and Sales services, plus a web backend-for-frontend.
  - name: Keycloak
    why: Two realms (customers and staff) and Organizations for company sign-in.
  - name: Postgres
  - name: Shared service kit
    why: One dependency gives every service the same errors, token checks, API docs and Access client.
  - name: React, TypeScript
    why: The web app builds every label, dropdown and form from the server's catalog.
  - name: Testcontainers
---

A property platform has awkward permission questions. A buyer becomes an owner. An owner appoints an agency for one unit. An agent should only see the units they're assigned to. A company can be the tenant. None of that fits "this account has role X".

## How a request is checked

```mermaid
sequenceDiagram
  participant B as Browser
  participant F as Web BFF
  participant K as Keycloak
  participant S as Property / Sales service
  participant A as Access service
  B->>F: Sign in (code + PKCE)
  F->>K: Exchange code
  K-->>F: Tokens (kept server-side)
  B->>F: /api/property/... (session cookie only)
  F->>S: Request + access token
  S->>A: Is this person allowed this action on this object?
  A-->>S: Allowed / denied
  S-->>F: Response
  F-->>B: Response
```

## The model

- A **relationship** is a person or organisation, a role, an object, a status and dates.
- Objects form a tree: organisation → project → block → unit → lease. A role on a parent reaches everything below it.
- Rules live in one place: a role policy and a pure, unit-tested permission evaluator.
- **Contexts** (property company, agent, buyer, owner, tenant…) are computed from a person's active relationships, so the app knows which hats they can switch between.
