---
title: Keep prices in KES and convert at charge time
date: 2026-11-14T12:00:00Z
kind: adr
summary: A workflow priced in March shouldn't be charged at March's exchange rate in November.
areas: [fintech]
system: api-billing
---

**Status:** Accepted

## Context

Services are priced in KES, and clients are billed in their own currency. Converting once, when a workflow is priced, freezes the exchange rate into the price, and it drifts further from reality every day.

## Decision

- Standard prices live in KES. A price set directly in a client's currency, whether the client's own override or a standard price for that currency, is used as is.
- At each charge, the KES part is converted at that day's rate: `base × rate × (1 + markup%)`.
- Rates are fetched daily on a cron from Open Exchange Rates (USD-based), rebased to KES and stored one per currency per day. If a fetch fails, the last good rate is used.
- Markup is the client's own or the platform default, between 0 and 100%. It only ever raises the price.
- Rounding happens once, at the end, to the currency's ISO 4217 minor units.

## Consequences

Prices track the market without anyone repricing workflows. Each debit and usage line stores the base amount, rate and markup it used, so any foreign-currency charge can be traced back to its KES price on that day.
