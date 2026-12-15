---
title: Universal Tracker
summary: A metadata-driven data platform. Define modules, collections and custom fields at runtime to build trackers, CRMs, inventories or registries without writing code.
areas: [devex]
order: 7
repo: https://github.com/FrankMwangi8118/universal-tracker
overview:
  problem: Trackers, CRMs, inventories and registries are all records, fields, validation and views underneath, yet each one usually gets its own schema and API built from scratch.
  solution: One platform where you describe the domain as configuration, and storage, validation, views and totals come for free.
stack:
  - name: Java 17, Spring Boot 4
  - name: PostgreSQL, PL/pgSQL
    why: EAV storage with typed values, plus database functions for aggregation.
  - name: Flyway
  - name: SpringDoc OpenAPI
---

## How it works

You define **modules** (domains), **collections** (tables) and **custom fields** (columns) at runtime. The platform stores the records, validates them, and gives you views and aggregations over them.

Things you can set up without code: a bug tracker, a CRM with pipelines, inventory, a staff registry, project boards with custom statuses, personal trackers, IT asset management.

## The details

**Storage.** The Entity–Attribute–Value pattern with typed storage, so values keep their types instead of all becoming strings. Validation rules are configurable per field, and an aggregation engine handles totals and summaries.
