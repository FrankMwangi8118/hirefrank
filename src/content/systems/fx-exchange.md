---
title: FX exchange platform
summary: Two microservices for currency conversion, built to stay fast and cheap while depending on a rate-limited external rates API.
areas: [fintech]
order: 6
repo: https://github.com/FrankMwangi8118/fx-exchange-system
overview:
  problem: Currency conversion needs live exchange rates, but the rates API has tight limits. Calling it for every request is slow and burns through the quota.
  solution: A rate service that caches rates and refreshes only what's missing or stale, and a main service that handles conversions and keeps their history.
stack:
  - name: Java, Spring Boot
  - name: Caffeine
    why: In-memory rate cache, refreshed in the background.
  - name: Postgres, Spring Data JDBC
    why: Conversion history.
  - name: Docker Compose
---

## The flow

```mermaid
flowchart LR
  client[Client] -->|API key| main[main-service]
  main --> rate[rate-service]
  rate --> cache[(Caffeine cache)]
  rate -.->|only missing or stale rates| ext[freecurrencyapi.com]
  main --> db[(Postgres: history)]
```

- **rate-service** fetches exchange rates and keeps them in memory.
- **main-service** validates conversion requests, applies the business rules, calls the rate service and stores each conversion.

## The details

**Caching.** A scheduled job runs every 20 minutes and fills only missing or stale rates, so conversions are answered from memory and rarely used pairs cost nothing until someone asks for them.

**Robustness.** Bean Validation on inputs, one central error handler, API-key authentication on both services, and daily rolling log files.
