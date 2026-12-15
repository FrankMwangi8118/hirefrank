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

Use the Entity–Attribute–Value pattern, with typed value columns. Trackers, field definitions, validation rules, views and automations are all rows. Each entry's values live in one `field_value` table with `value_text`, `value_number DECIMAL(15,4)`, `value_boolean`, `value_date` and `value_json` columns, one value per field per entry. Each field type writes to exactly one column.

## Consequences

New use cases need no migration and no code. Sorting and aggregation still run natively, because numbers are `DECIMAL`s and dates are `TIMESTAMPTZ`s rather than strings. The cost is joins: filtering on several fields means several joins against `field_value`.
