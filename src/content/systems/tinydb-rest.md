---
title: TinyDB REST server
summary: A Javalin HTTP front end for TinyDB, a teaching database with an ANTLR MySQL parser, a rule-based planner that uses B+Tree indexes, and heap-page storage on disk, so other services can use it as their database over HTTP.
areas: [devex]
order: 8
repo: https://github.com/FrankMwangi8118/tiny-sql
overview:
  problem: TinyDB, a small database written to teach how databases work inside, could only be driven from its own CLI, so no other service could use it as a backend.
  solution: A launcher and a REST layer that expose TinyDB's SQL engine over four endpoints, with JSON in and out, so a CRUD microservice can treat it like any other database.
stack:
  - name: Java
  - name: Javalin
    why: A small embedded HTTP server, with no framework around it.
  - name: Jackson
    why: JSON requests and responses, mapping tables of rows back to clients.
---

TinyDB is [arjunsk's](https://github.com/arjunsk) teaching database, derived from SimpleDB. The engine is theirs. My part is the server layer in front of it.

## What's underneath

```mermaid
flowchart LR
  client[CRUD service] -->|POST /api/query| rest[Javalin REST server]
  rest --> parser[ANTLR MySQL parser]
  parser --> planner[Rule-based planner]
  planner -->|index on the field?| btree[B+Tree index]
  planner --> heap[Heap pages on disk]
  btree --> heap
```

- **Parsing**: MySQL-dialect SQL is parsed with the ANTLR grammar from Apache ShardingSphere.
- **Planning**: a rule-based planner uses a B+Tree index whenever the filtered field has one, and scans otherwise.
- **Storage**: records live in heap-organised pages in blocks on disk. The B+Tree maps a column value to a record id (block plus offset), which gives tree-like lookups over a heap.

## The server

`TinyDbServer` parses an optional port and data directory (`java -jar tiny-db.jar [port] [db-directory]`, port 7000 by default), starts `TinyDbRestServer`, and registers a shutdown hook that stops the server cleanly.

| Method | Path | What |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| POST | `/api/query` | Run a `SELECT` and get the rows as JSON |
| POST | `/api/update` | Run `INSERT`, `UPDATE`, `DELETE` or `CREATE` |
| POST | `/api/batch` | Run several statements in order |

The engine's limits carry through: `int` and `varchar` only, no primary or unique keys, and no transactions or write-ahead log yet.
