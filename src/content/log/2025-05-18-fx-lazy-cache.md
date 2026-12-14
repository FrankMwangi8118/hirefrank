---
title: Fill only missing or stale rates, in the background
date: 2025-05-18
kind: adr
summary: Staying fast and under the rate limit of an external exchange-rate API.
areas: [fintech]
system: fx-exchange
---

**Status:** Accepted

## Context

The rates come from an external API with tight rate limits. Calling it on every conversion is slow and runs out of quota. Refreshing every currency pair on a timer wastes calls on pairs nobody uses.

## Decision

Cache rates in Caffeine. A scheduled job runs every 20 minutes and fills only the values that are missing or stale.

## Consequences

Conversions are answered from memory, external calls stay low, and rarely used pairs cost nothing until someone asks for them.
