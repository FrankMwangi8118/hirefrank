---
title: The Access service is the source of truth; Keycloak is a mirror
date: 2026-11-28T10:00:00Z
kind: adr
summary: A Keycloak outage never blocks a request.
areas: [devex]
system: masqanni
---

**Status:** Accepted

## Decision

After every change to an organisation or its team commits, the Access service makes the matching Keycloak Organization agree, and it repairs every organisation on a schedule (hourly by default).

Company-wide team roles become Keycloak org groups and appear in tokens only inside their organisation. Roles limited to selected projects stay in the Access service; Keycloak only knows the person is a member.

Masqanni keeps its own invites, because Keycloak invites can't carry a role or a project.

## Consequences

Keycloak can be down without breaking permission checks, and drift between the two fixes itself.
