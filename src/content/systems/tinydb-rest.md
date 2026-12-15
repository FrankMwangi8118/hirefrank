---
title: TinyDB REST server
summary: An HTTP API on top of TinyDB, a small teaching database with a SQL parser, a rule-based planner, B+Tree indexes and a page-based storage engine.
areas: [devex]
order: 8
repo: https://github.com/FrankMwangi8118/tiny-sql
overview:
  problem: TinyDB, a small database built for learning, could only be used through its command line, so other services couldn't use it as their database.
  solution: A REST server on top of it, so any service can run SQL against TinyDB over HTTP.
stack:
  - name: Java
  - name: Javalin
    why: A small HTTP layer with four endpoints.
---

TinyDB is [arjunsk's](https://github.com/arjunsk) teaching database, derived from SimpleDB. My part is the server: a launcher and a REST layer so services (like a CRUD microservice) can use it over HTTP.

## The flow

```mermaid
flowchart LR
  client[CRUD service] -->|HTTP| rest[REST server]
  rest --> parser[SQL parser]
  parser --> planner[Rule-based planner]
  planner --> index[B+Tree index]
  planner --> storage[Heap pages on disk]
```

## The details

| Method | Path | What |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| POST | `/api/query` | Run a SELECT |
| POST | `/api/update` | Run INSERT, UPDATE, DELETE or CREATE |
| POST | `/api/batch` | Run several statements |

Run it with `java -jar tiny-db.jar [port] [db-directory]`; the port defaults to 7000.
