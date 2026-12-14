---
title: Universal Tracker
summary: A metadata-driven data platform. Define modules, collections and custom fields at runtime to build trackers, CRMs, inventories or registries without writing code.
areas: [devex]
order: 6
repo: https://github.com/FrankMwangi8118/universal-tracker
stack:
  - name: Java 17, Spring Boot 4
  - name: PostgreSQL, PL/pgSQL
    why: EAV storage with typed values, plus database functions for aggregation.
  - name: Flyway
  - name: SpringDoc OpenAPI
---

Instead of building a new schema for every use case, you describe the domain as configuration: **modules** (domains), **collections** (tables) and **custom fields** (columns). The platform handles storage, validation, views and aggregation.

Things you can set up without code: a bug tracker, a CRM with pipelines, inventory, a staff registry, project boards with custom statuses, personal trackers, IT asset management.
