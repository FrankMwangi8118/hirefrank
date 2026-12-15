---
title: Masqanni
summary: The access-control foundation for a property platform. Keycloak answers who someone is; an Access service answers what they may do on a unit, project or company, because roles live on relationships, not on accounts.
areas: [devex]
status: In progress
order: 5
overview:
  problem: In property, one person can be a buyer of one unit, the owner of another, a tenant elsewhere and an agent for a company. "This account has role X" can't express that.
  solution: Sign-in stays in Keycloak, and a separate Access service decides what each person may do on each project, block, unit or lease, based on their relationships to it.
  today: The Access and Property services, the web app and end-to-end tests run together in Docker Compose. A Sales service is also in the works.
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

## The flow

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
  S->>A: May this person do this, on this object?
  A-->>S: Allowed / denied
  S-->>F: Response
  F-->>B: Response
```

The browser never holds a token. The backend-for-frontend keeps it and forwards requests; each service asks the Access service before doing anything that depends on who you are to that object.

## The model

- A **relationship** is a person or organisation, a role, an object, a status and dates.
- Objects form a tree: organisation → project → block → unit → lease. A role on a parent reaches everything below it.
- **Contexts** (property company, agent, buyer, owner, tenant…) are computed from a person's active relationships, so the app knows which hats they can switch between.

## The details

**Rules in one place.** A role policy maps roles to actions, and a pure, unit-tested permission evaluator applies them. Examples: team roles keep only viewing rights once a unit has an owner; the controller appoints one agency per project, block or unit with a chosen subset of delegable actions; an agent acts only where assigned.

**Thin tokens.** Tokens carry id, email, realm roles and the organisation claim. Unit, lease, purchase and project-limited roles are never put in tokens.

**Keycloak as a mirror.** The Access service is the source of truth and syncs Keycloak Organizations after every change, plus an hourly repair, so a Keycloak outage never blocks a request.

**One catalog.** `GET /catalog` returns every code the UI shows. Wording lives in YAML; structure comes from the domain enums; the service refuses to start if a code has no wording.
