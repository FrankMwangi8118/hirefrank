---
title: No codes hardcoded in clients
date: 2026-11-28T13:00:00Z
kind: adr
summary: One public catalog drives every label, dropdown and form field, so the UI can't drift from the server's rules.
areas: [devex]
system: masqanni
---

**Status:** Accepted

## Decision

`GET /catalog` returns every code a client displays: organisation types with their allowed forms and team roles, fields and when they're required, roles and where they can be held, contexts, actions (sensitive, delegable), object types, languages and statuses.

- **Wording** lives in a YAML file that can be swapped without a rebuild.
- **Structure** is computed from the domain enums, so the UI always matches what the server enforces.
- The service **refuses to start** if any code has no entry in the YAML.

## Consequences

Adding a role or an organisation type is a server change only. The web app picks it up on the next load.
