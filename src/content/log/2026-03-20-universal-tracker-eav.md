---
title: EAV with typed storage instead of a schema per use case
date: 2026-03-20
kind: adr
summary: One platform that can be a bug tracker, a CRM or an inventory, configured at runtime.
areas: [devex]
system: universal-tracker
---

**Status:** Accepted

## Context

Trackers, CRMs, inventories and registries all look alike underneath: records, fields, validation, views and totals. Building a new schema and API for each one repeats the same work.

## Decision

Use the Entity–Attribute–Value pattern with typed storage. Modules, collections and fields are defined at runtime; the platform handles storage, validation, dynamic views and an aggregation engine, with some of the heavy lifting in PL/pgSQL.

## Consequences

New use cases need no code. Because the data is generic, the platform itself provides validation, views and aggregation.
