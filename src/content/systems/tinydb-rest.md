---
title: TinyDB REST server
summary: An HTTP API on top of TinyDB, a small teaching database with a SQL parser, a rule-based planner, B+Tree indexes and a page-based storage engine.
areas: [devex]
order: 8
repo: https://github.com/FrankMwangi8118/tiny-sql
stack:
  - name: Java
  - name: Javalin
    why: A small HTTP layer with four endpoints.
---

TinyDB is [arjunsk's](https://github.com/arjunsk) teaching database, derived from SimpleDB. It parses MySQL-style SQL with ANTLR, plans queries with a rule-based planner that uses a B+Tree index when one exists, and stores data in heap pages on disk.

My part was the server: a launcher and a REST layer so other services (like a CRUD microservice) can use TinyDB over HTTP instead of through its CLI.

| Method | Path | What |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| POST | `/api/query` | Run a SELECT |
| POST | `/api/update` | Run INSERT, UPDATE, DELETE or CREATE |
| POST | `/api/batch` | Run several statements |

```mermaid
flowchart LR
  client[CRUD service] -->|HTTP| rest[REST server]
  rest --> parser[SQL parser]
  parser --> planner[Rule-based planner]
  planner --> index[B+Tree index]
  planner --> storage[Heap pages on disk]
```
