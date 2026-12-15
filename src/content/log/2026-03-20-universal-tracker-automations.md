---
title: Automations are data too
date: 2026-03-20T12:00:00Z
kind: adr
summary: Triggers, conditions and actions are rows, so a tracker gets behaviour without code, and every run is logged.
areas: [devex]
system: universal-tracker
---

**Status:** Accepted

## Context

A tracker that only stores data is half a product. Users want "when status becomes Done, set the completion date" or "when stock falls under 10, notify me". Writing code for each of those defeats the point of a configurable platform.

## Decision

An automation is a row on a tracker with:

- a **trigger**: entry created, updated or deleted, a field value changed, a schedule, or a threshold reached
- **conditions** as JSONB
- an **action**: set a field value, create an entry, update a status, run a formula, send a notification, or call a webhook
- `is_active`, `last_triggered` and `run_count`

The automation engine evaluates matching automations when their trigger fires, and every run is written to `automation_log`.

## Consequences

Behaviour is configured like the schema is, per tracker, at runtime. The log makes "why did this field change?" answerable. The usual risk of rules engines, automations triggering each other, is something to guard against as the action set grows.
