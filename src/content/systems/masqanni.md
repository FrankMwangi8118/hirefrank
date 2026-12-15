---
title: Masqanni
summary: The identity and access foundation for a property platform. Keycloak answers who someone is; a dedicated Access service answers what they may do on a specific company, project, block, unit or lease, from the relationships they hold to it rather than from roles on their account.
areas: [devex]
status: In progress
order: 5
overview:
  problem: In property, one person can be buying one unit, own another, rent a third and work as an agent for a company, and their rights change the day a unit sells. "This account has role X" can't express that, and putting it all in tokens makes them huge and stale.
  solution: Keep authentication in Keycloak and move authorisation into an Access service that models relationships (who, what role, on which object, until when) over a resource tree, with one pure evaluator deciding every permission check.
  today: The Access and Property services, the web app and end-to-end tests run together in Docker Compose. A Sales service is also in the works.
stack:
  - name: Java, Spring Boot
    why: Access, Property and Sales services, and a web backend-for-frontend.
  - name: Keycloak
    why: Two realms (customers and staff), PKCE sign-in, and Organizations for company logins, kept in sync from the Access service.
  - name: Postgres
    why: Relationships, invites, appointments and properties; the BFF keeps sessions in JDBC.
  - name: Shared service kit
    why: One dependency gives each service the same error envelope, token checks, API docs and a typed Access client.
  - name: React, TypeScript, Leaflet
    why: The web app builds every label and form from the server's catalog; property pages show nearby places on a map.
  - name: Testcontainers, Python end-to-end tests
---

## How a request is checked

```mermaid
sequenceDiagram
  participant B as Browser
  participant F as Web BFF
  participant K as Keycloak
  participant S as Property / Sales service
  participant A as Access service
  B->>F: Sign in (authorization code + PKCE)
  F->>K: Exchange code
  K-->>F: Tokens, kept server-side
  B->>F: /api/property/... with the session cookie only
  F->>S: Request + access token (cookies stripped)
  S->>A: POST /internal/authorizations/check
  A-->>S: allowed / denied
  S-->>F: { success, data | error }
  F-->>B: Response
```

The browser never sees a token. It holds an HttpOnly `SESSION` cookie and an XSRF token, and the BFF attaches and refreshes the access token as it forwards `/api/{service}/**`. Each service validates the token (issuer, audience, signature) from either realm, then asks the Access service before doing anything that depends on who the caller is to *this* object.

## The model

A **relationship** is subject + role + object + status + dates. The subject is a person or an organisation. Objects form a tree:

```
organisation → project → block (flats only) → unit → lease
```

A role held on a parent reaches everything below it, so a sales role on a project covers its units. Owning services register their objects with the Access service as they create them, so the tree always matches reality.

**Contexts** are computed, never stored: `GET /me/contexts` derives the hats a person can wear (property company, agent, corporate, buyer, owner, tenant) from their active relationships, and the UI offers them as a switcher.

## One evaluator, no I/O

Every rule lives in two classes. `RolePolicy` maps roles to actions, and `PermissionEvaluator` turns a snapshot of relationships into effective permissions without touching the database. Some of what it encodes:

- An organisation gets nothing on its own stock beyond running itself unless staff switch on **Own portfolio**. Property companies have it by default.
- Once a unit has an owner, property-company staff keep only `UNIT_VIEW` and `PAYMENTS_VIEW` on it.
- The controller (the property company, then the owner) **appoints** one agency per project, block or unit, with a chosen subset of delegable actions and a repair-approval ceiling. The agency principal gets that grant. An agent gets it only where the agency assigned them: on the same object or one above the target.
- An appointment on a project or block **stops at sold units**. The owner controls those now, and only the owner's own appointment counts.
- A company can be the buyer, owner or tenant. Its admin gets the full rights, and other members only the day-to-day ones: no paying, signing or appointing.

## Tokens stay thin

Tokens carry the id, email, verification flag, realm roles and an `organization` claim when asked for. Unit, lease, purchase and project-limited roles are never put in tokens. They change too often and there are too many of them. One shared client scope lists every backend in the token's audience, so one sign-in reaches all of them, and adding a backend means one audience mapper and one BFF route.

## Keycloak as a mirror, not the source of truth

The Access service owns organisations and team roles. After each change commits, it makes the matching Keycloak Organization agree: company-wide team roles become org groups, and project-limited roles stay as plain membership. An hourly job repairs any drift, so a Keycloak outage never blocks a request. Masqanni keeps its own invites, because Keycloak's can't carry a role or a project.

## A catalog instead of hardcoded codes

`GET /catalog` returns every code a client displays: organisation types with their allowed forms and team roles, fields and when they're required, roles and where they can be held, contexts, actions (sensitive, delegable), object types, languages and statuses. The structure is computed from the domain enums and the wording comes from YAML, and the service **refuses to start** if any code is missing its wording. The web app builds every dropdown and form from this catalog, so it can't drift from what the server enforces.
