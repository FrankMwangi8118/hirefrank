---
title: PayFuse
summary: A TypeScript orchestration layer over African payment providers. One charge, verify and refund API across Paystack, Flutterwave, MTN MoMo, Interswitch and OPay, with per-provider circuit breakers, jittered retries, automatic failover and one webhook format.
areas: [fintech, devex]
featured: true
order: 3
repo: https://github.com/FrankMwangi8118/Unified-payment-orchestration-layer
overview:
  problem: Every African fintech integrates its payment providers one at a time. Each has its own API, status codes, phone formats and webhook signatures, and when one goes down, payments fail. Every team rebuilds the same glue and the same outage handling.
  solution: An SDK, plus an optional hosted REST service, that puts every provider behind one adapter contract. Charges are routed by strategy, retried on transient errors, failed over when a provider is unhealthy, and every provider's webhooks come back as one event type.
stack:
  - name: TypeScript monorepo
    why: One package for the shared contracts, one per provider adapter, the SDK, and the hosted service.
  - name: Per-provider circuit breakers
    why: "Three failures in a minute trips a provider. After 30 s it gets traffic again on probation: one success closes the circuit, one failure reopens it."
  - name: Exponential backoff with full jitter
    why: Retries spread out instead of hammering a provider that's struggling.
  - name: Provider adapters
    why: Each one maps the provider's API, statuses and webhook signature scheme onto the core contract.
---

## Using it

```ts
const payfuse = new PayFuseEngine({
  strategy: 'priority',
  retries: 2,
  providers: [
    { name: 'paystack', priority: 1, enabled: true, credentials: {} },
    { name: 'flutterwave', priority: 2, enabled: true, credentials: {} },
  ],
})
  .register(new PaystackProvider({ secretKey: process.env.PAYSTACK_SECRET_KEY! }))
  .register(new FlutterwaveProvider({ secretKey: process.env.FLW_SECRET_KEY!, secretHash: process.env.FLW_SECRET_HASH! }));

const result = await payfuse.charge({ amount: 50000, currency: 'NGN', email: 'customer@example.com' });
```

## How a charge travels

```mermaid
flowchart TB
  charge["charge()"] --> router{Router: next provider<br/>not yet tried, circuit not OPEN}
  router -->|none left| exhausted[ALL_PROVIDERS_EXHAUSTED]
  router --> retry[withRetry: up to N attempts<br/>on retryable errors]
  retry -->|success| ok[recordSuccess, return]
  retry -->|fatal error| fatal[Throw at once: no failover]
  retry -->|still failing| fail[recordFailure] --> router
```

`charge()` runs inside `withFailover`. The router picks the next provider that hasn't been tried yet and whose circuit isn't open. The call runs inside `withRetry`. A success closes the loop, and a failure is recorded on that provider's breaker before moving on to the next one. If every provider is exhausted, the caller gets `ALL_PROVIDERS_EXHAUSTED` with the list of providers that were tried.

## Errors decide what happens next

Every adapter classifies its errors as `retryable` or `fatal`:

- **Retryable** errors (timeouts, network errors, a failed charge initialisation) are retried on the same provider, then failed over.
- **Fatal** errors (missing or malformed credentials, a webhook whose signature doesn't verify) are thrown straight away, with no retry and no failover. Something is misconfigured, and another attempt won't fix it.

The retry delay is `random(0, min(base × 2ⁿ, cap))`, with defaults of 2 retries, a 500 ms base and a 10 s cap. That's full jitter, so when a provider has a bad minute, every client's retries don't land at the same instant.

## Circuit breakers

Each provider has its own breaker:

| From | To | When |
|---|---|---|
| CLOSED | OPEN | 3 failures within 60 s |
| OPEN | HALF_OPEN | 30 s after opening |
| HALF_OPEN | CLOSED | the next request succeeds |
| HALF_OPEN | OPEN | the next request fails |

While a circuit is open, the router skips that provider entirely. A provider that's down costs a probe every 30 seconds, not a failed attempt on every payment.

## Routing

- `priority`: the lowest priority number among the available providers wins.
- `round-robin`: an index rotates through the available providers, skipping open circuits.
- `cost-based`: reserved in the config and not implemented yet. It currently falls back to `priority`.

## What isn't failed over

`verify()` and `refund()` take a provider name, because a transaction reference only means something to the provider that issued it. Failover applies to starting a charge, not to operations on an existing one.

## Webhooks

Each adapter validates its provider's signature (for Paystack, an HMAC-SHA512 in `x-paystack-signature`) and maps the provider's own statuses onto one `ChargeStatus`. Your application handles one `WebhookEvent` shape whichever provider sent it.

| Provider | Charge | Verify | Refund | Webhooks |
|---|---|---|---|---|
| Paystack | ✓ | ✓ | ✓ | ✓ |
| Flutterwave | ✓ | ✓ | ✓ | ✓ |
| MTN MoMo | ✓ | ✓ | needs the Disbursements product | ✓ |
| Interswitch | ✓ | ✓ | ✓ | ✓ |
| OPay | ✓ | ✓ | ✓ | ✓ |
