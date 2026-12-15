---
title: FX exchange platform
summary: Two Spring Boot services for currency conversion over a rate-limited external rates API. A reactive rate service pre-warms the busiest base currencies and reads everything else through a Caffeine cache; a main service validates, converts and records every conversion.
areas: [fintech]
order: 6
repo: https://github.com/FrankMwangi8118/fx-exchange-system
overview:
  problem: Conversions need current rates, but the upstream rates API has a tight quota. Calling it on every request is slow and burns the quota on the same handful of currencies.
  solution: Split rates from conversions. The rate service keeps rates in memory, pre-fetching the most traded base currencies on a schedule and caching any other pair the first time it's asked for. The main service handles business rules and stores each conversion.
stack:
  - name: Java, Spring Boot, WebClient (Reactor)
    why: The rate service calls upstream reactively, fetching several base currencies in parallel.
  - name: Caffeine
    why: Rate maps per base currency, with an expire-after-access TTL and a size cap, both configurable.
  - name: Postgres, Spring Data JDBC
    why: Conversion history, with amounts and rates as BigDecimal.
  - name: Docker Compose
    why: Both services plus Postgres, one command.
---

## The flow

```mermaid
flowchart LR
  client[Client] -->|API key| main[main-service]
  main -->|API key| rate[rate-service]
  rate --> hit{In cache?}
  hit -->|yes| main
  hit -->|no| ext[Rates API]
  ext -->|cache the pair| rate
  sched[Scheduled job] -->|USD, EUR, JPY, GBP, CAD, CHF, AUD in parallel| ext
  main --> db[(Postgres: conversions)]
```

## Two ways a rate gets into the cache

**Pre-warming.** A scheduled job, on a configurable fixed rate, fetches the full rate maps for the seven most traded base currencies (USD, EUR, JPY, GBP, CAD, CHF and AUD) in parallel with a `Flux`, and writes each one into the cache. If one call fails, it's logged and skipped instead of failing the batch. Most requests never leave memory.

**Read-through.** Any other pair is looked up in the cache first. On a miss, it's fetched from upstream, returned, and cached for the next request. Rarely used pairs cost one upstream call the first time and nothing after that, until they expire.

The cache is keyed by base currency, holding a map of quote currency to rate. It expires entries after a period without access and is capped in size, so it can't grow without bound.

## The services

- **rate-service** owns everything about rates: the upstream client, the cache and the scheduler. Nothing else talks to the rates API.
- **main-service** validates requests with Bean Validation, asks the rate service for the rate, computes the converted amount with `BigDecimal`, and stores the conversion (amount, rate and result) in Postgres.

Both services sit behind API-key filters, map errors centrally through `@ControllerAdvice`, and write daily rolling log files.
