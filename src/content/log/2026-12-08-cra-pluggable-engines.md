---
title: Screening engines are pluggable per request
date: 2026-12-08T12:00:00Z
kind: adr
summary: Hosted OpenSanctions, self-hosted yente or motiva, behind one client, with one threshold and one set of topics.
areas: [regtech]
system: screening-and-cra
---

**Status:** Accepted

## Context

Different clients have different constraints. Some are happy to send names and dates of birth to a hosted API. Others, often banks, can't let customer data leave their network. Some need low memory or high throughput.

## Decision

- One `ScreeningClient` routes each match to the engine chosen for that request through OpenFeign: the **hosted OpenSanctions API**, self-hosted **yente**, or **motiva** (a low-memory Rust matcher). With no choice made, a configured default is used.
- Each engine uses its own matching algorithm, but they all share **one threshold (0.8) and one set of topics** (sanctions, debarment, PEP…). Switching engines doesn't change what counts as a hit.
- Verdicts are normalised to `NO_HIT`, `POTENTIAL_MATCH` and `CONFIRMED_MATCH`, so the scoring engine never knows which backend answered.

## Consequences

A client that needs data residency runs yente next to the service and changes nothing else. Engines can be compared on the same customers by switching a request parameter.
