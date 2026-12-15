---
title: Pre-warm the busy currencies, read everything else through the cache
date: 2025-05-18
kind: adr
summary: Staying fast and under the quota of a rate-limited exchange-rate API.
areas: [fintech]
system: fx-exchange
---

**Status:** Accepted

## Context

Rates come from an external API with a tight quota. Calling it on every conversion is slow and spends the quota on the same few currencies over and over. Refreshing every possible pair on a timer wastes calls on pairs nobody uses.

## Decision

Two paths into one Caffeine cache, keyed by base currency:

- **Pre-warm** the seven most traded bases (USD, EUR, JPY, GBP, CAD, CHF, AUD) on a fixed schedule, fetched in parallel. A failed currency is logged and skipped.
- **Read through** for everything else: check the cache, and on a miss fetch the pair, return it and cache it.

Entries expire after a period without access, and the cache has a size cap.

## Consequences

Common conversions are answered from memory. Upstream calls scale with the number of distinct pairs in use, not with traffic. The trade-off is that a cached rate can be as old as the refresh interval or the TTL, so both are configuration, set to how fresh the business needs rates to be.
