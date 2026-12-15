---
title: API billing
summary: "Usage-based billing for Intact ID's verification API: prepaid wallets with holds, postpaid usage and invoices, per-workflow and per-check pricing, and multi-currency charging from KES base prices at a daily FX rate plus markup. Billable events arrive over Kafka and are charged at most once."
areas: [fintech]
order: 4.5
overview:
  problem: Every verification a client runs costs money, priced differently per client, per workflow and per check, in different currencies, and some clients pay up front while others are invoiced later. Charging has to be exact, never happen twice for the same event, and be explainable line by line.
  solution: A billing service that knows each client's billing profile (per-call, flat periodic or both; prepaid or postpaid), answers "can this client afford this run?" before it starts and holds the funds, then charges the real cost when the platform publishes the billable event.
stack:
  - name: Java 25, Spring Boot 4
    why: The billing API, the Kafka consumer and the scheduled FX refresh.
  - name: Kafka
    why: The platform publishes a billable event per completed run to `intact-id.billing.events`; billing consumes it asynchronously.
  - name: Postgres, Flyway
    why: Wallets, holds, transactions, usage, invoices and pricing, with partial unique indexes doing the integrity work.
  - name: BigDecimal, ISO 4217 minor units
    why: Amounts are exact, and each currency is rounded to its own number of decimal places.
  - name: Open Exchange Rates
    why: Daily USD-based rates, rebased to KES and stored per day.
---

## A verification, from check to charge

```mermaid
sequenceDiagram
  participant A as Auth server
  participant B as Billing
  participant K as Kafka
  A->>B: POST balance check (quantity, workflow, lock=true)
  B->>B: Price the run, available = balance − active holds
  B-->>A: allowed + amount (a hold is placed)
  A->>A: Run the verification
  A->>K: BillableEvent (eventId, client, quantity, chargeFor)
  K->>B: Consume
  B->>B: Price again at today's rate
  alt prepaid
    B->>B: Lock wallet row, debit, record transaction, release hold
  else postpaid
    B->>B: Record a usage line
  end
```

## Billing profiles

Each client has one billing profile, which combines two independent choices:

| | Prepaid | Postpaid |
|---|---|---|
| **Per call** | debited from a wallet as events arrive | each call recorded as a usage line |
| **Flat periodic** | nothing per call | an invoice per cycle (hour to year) |
| **Hybrid** | flat fee, plus wallet debits per call | flat fee invoices, plus usage lines |

A profile that's missing, inactive or has no pricing configured gets a specific refusal reason at balance-check time (`PROFILE_NOT_FOUND`, `PROFILE_INACTIVE`, `PRICING_NOT_CONFIGURED`, `WALLET_NOT_CONFIGURED`, `INSUFFICIENT_BALANCE`), so the platform can tell a client exactly why a run was blocked.

## Holds: reserve before you run

A prepaid client's real spendable money is **balance minus active holds**, not the balance. When the platform asks for a balance check with `lock: true`, billing locks the wallet row, computes the available amount, and if it's enough, places a hold for the run's price under the run's reference. A second run can't spend money the first one has already reserved.

When the billable event arrives, the debit releases the hold with the same reference. If the run turns out to cost nothing, the hold is released without a debit. Holds expire (after 30 seconds unless the caller sets a time), and expired holds stop counting towards the held total. A run that never reports back can't freeze a client's funds.

## Charged at most once

Kafka redelivers, so every write is keyed by the event's id:

- Wallet transactions and usage records each have a **unique `external_ref`**. A redelivered event finds its reference already used and is skipped, with no second debit and no second usage line.
- Debits run under `PESSIMISTIC_WRITE` on the wallet row, and a debit that would take the balance below zero is refused (`402`) rather than allowed to go negative.
- Each transaction stores `balance_after`, so the wallet's history can be replayed and checked against its current balance.

## Pricing

Prices resolve from most specific to least specific:

1. **Per check.** When the platform sends `chargeFor` (the checks a run actually reached), the client pays for exactly those checks and no more: the sum of each check's charge, counted once even if it appears on several branches.
2. **Per workflow.** When a workflow is published, it's priced as the sum of its checks' charges for that client and stored. Republishing reprices it.
3. **The profile's default** per-call price.

Each check's charge is the client's own override if it has one, else a standard price in the client's currency, else the standard **KES** price converted.

## Multi-currency without stale prices

Base prices live in KES. Converted prices are **not** frozen when a workflow is priced: they're kept in KES and converted again at every charge, at that day's rate:

```
charged = base_kes × rate(currency per 1 KES) × (1 + markup%)
```

- **Rates** are fetched daily on a cron from Open Exchange Rates (USD-based) and rebased to KES. They're stored one per currency per day, and the last good rate keeps being used if a fetch fails.
- **Markup** is the client's own percentage, else the platform default, and is validated to 0–100%. It only ever raises the price.
- **Rounding** happens once, at the end, to the currency's ISO 4217 minor units with `HALF_UP` and 20-digit intermediate precision.

Every debit and usage line records the base amount, the rate and the markup it used. A charge in USD on any given day can always be traced back to the KES price it came from.
