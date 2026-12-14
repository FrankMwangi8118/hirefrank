---
title: Putting an HTTP API on a teaching database
date: 2026-01-16
kind: note
summary: A small REST layer so other services can use TinyDB over HTTP.
areas: [devex]
system: tinydb-rest
---

TinyDB ([arjunsk's](https://github.com/arjunsk) teaching database, derived from SimpleDB) only had a CLI. I added a launcher and a Javalin REST server with four endpoints (health, query, update, batch) so a CRUD microservice could use it as its database.

Running it: `java -jar tiny-db.jar [port] [db-directory]`, port 7000 by default.
