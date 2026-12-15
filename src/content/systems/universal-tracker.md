---
title: Universal Tracker
summary: A metadata-driven data platform in Spring Boot and Postgres. You define trackers, fields, validation, views and automations at runtime, and get a bug tracker, a CRM, an inventory or a habit log without writing a migration.
areas: [devex]
order: 7
repo: https://github.com/FrankMwangi8118/universal-tracker
overview:
  problem: Trackers, CRMs, inventories and registries are all the same thing underneath (records, typed fields, validation, views, totals), yet each one usually gets its own schema, API and screens built from scratch.
  solution: One engine where the schema is data. Field definitions, validation rules, views and automations are rows, and entries store their values in an EAV table with typed columns so they can still be sorted, filtered and aggregated natively.
stack:
  - name: Java 17, Spring Boot 4
  - name: PostgreSQL
    why: EAV storage with typed value columns and JSONB, native enum types, and aggregation done in SQL.
  - name: Flyway
    why: The whole metamodel lives in one versioned migration.
  - name: SpringDoc OpenAPI
---

## The metamodel

```mermaid
flowchart LR
  domain[domain] --> tracker[tracker]
  tracker --> field[field_definition]
  field --> option[field_option]
  field --> rule[validation_rule]
  tracker --> view[view_config]
  tracker --> auto[automation]
  tracker --> entry[entry]
  entry --> value[field_value]
  field --> value
```

A **tracker** is a "table" defined at runtime. Its **field definitions** are the columns, and they come in 18 types: text, number, currency, date, datetime, time, dropdown, multi-select, checkbox, rating, progress, formula, url, email, phone, image, colour and duration. Each field can carry **validation rules** (`required`, `min`/`max`, length, `regex`, `unique`, `custom`). An **entry** is a row, with a status of active, archived, flagged or draft.

## Typed EAV

The classic EAV trap is storing every value as a string. Then `"9" > "10"`, and `SUM` means parsing text. Here, `field_value` has one column per storage type:

```sql
value_text    TEXT,
value_number  DECIMAL(15,4),
value_boolean BOOLEAN,
value_date    TIMESTAMPTZ,
value_json    JSONB,          -- multi-select and formula values
UNIQUE (entry_id, field_definition_id)
```

Each field type writes to exactly one column, so sorting compares real numbers and dates, and aggregation is a native `SUM`/`AVG` over `DECIMAL`. The unique constraint guarantees one value per field per entry.

## Views and aggregation

A tracker can have **table, kanban, calendar, timeline, chart and summary** views, each stored as a `view_config`. The aggregation service builds SQL against the right value column: scalar results (`COUNT`, `SUM`, `AVG`…), grouped results (`GROUP BY` a field, sorted by the aggregate), and time series bucketed with `DATE_TRUNC` by day, week or month.

## Automations

Automations are rows too. Each one has a trigger (entry created, updated or deleted, a field value changed, a schedule, or a threshold reached), JSONB conditions, and an action: set a field, create an entry, update a status, run a formula, notify, or call a webhook. Every run is written to `automation_log`.

## The trade-off

EAV buys schema flexibility with query complexity: a filter on three fields is three joins against `field_value`. Typed columns keep those joins indexable and the aggregates native, which is what keeps the pattern usable at all.
