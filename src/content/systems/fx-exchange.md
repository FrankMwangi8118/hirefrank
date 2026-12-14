---
title: FX exchange platform
summary: Two microservices for currency conversion, built to stay fast and cheap while depending on a rate-limited external rates API.
areas: [fintech]
order: 5
repo: https://github.com/FrankMwangi8118/fx-exchange-system
stack:
  - name: Java, Spring Boot
  - name: Caffeine
    why: In-memory rate cache, refreshed in the background.
  - name: Postgres, Spring Data JDBC
    why: Conversion history.
  - name: Docker Compose
---

- **rate-service** fetches and caches exchange rates from freecurrencyapi.com.
- **main-service** handles conversion requests, applies the business rules, calls the rate service, and stores each conversion.

Both services are protected with API keys, log to daily rolling files, and run together with Postgres in Docker Compose.

```mermaid
flowchart LR
  client[Client] -->|API key| main[main-service]
  main --> rate[rate-service]
  rate --> cache[(Caffeine cache)]
  rate -.->|only missing or stale rates| ext[freecurrencyapi.com]
  main --> db[(Postgres: history)]
```
