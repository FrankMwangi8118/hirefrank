---
title: PayFuse
summary: Payment orchestration for Africa. One API in front of Paystack, Flutterwave, MTN MoMo, Interswitch and OPay, with routing, automatic failover and one webhook format.
areas: [fintech, devex]
featured: true
order: 3
repo: https://github.com/FrankMwangi8118/Unified-payment-orchestration-layer
overview:
  problem: Every African fintech integrates payment providers one by one. When a provider goes down, payments fail; adding a new one means rewriting payment code; every team solves the same problems separately.
  solution: One API in front of every provider. PayFuse picks a provider, fails over to the next one if it's down, retries safely, and turns every provider's webhooks into one format.
stack:
  - name: TypeScript monorepo
    why: A core package of shared contracts, one adapter package per provider, the SDK, and a hosted REST service.
  - name: Circuit breaker + retries
    why: Unhealthy providers are detected and skipped; retries use exponential backoff with jitter.
  - name: Pluggable routing
    why: Priority, round-robin or cost-based, chosen per deployment.
---

## What using it looks like

```ts
const result = await payfuse.charge({
  amount: 50000,
  currency: 'NGN',
  email: 'customer@example.com',
});
// Routed to the best available provider, with failover if it's down
```

## The flow

```mermaid
flowchart TB
  app[Your application] --> sdk["@payfuse/sdk"]
  sdk --> engine[Orchestration engine]
  engine --> router[Provider router]
  engine --> breaker[Circuit breaker]
  engine --> retry[Retry manager]
  router --> adapters[Provider adapters]
  adapters --> hooks[Webhook normalizer]
  hooks --> events[One event format]
```

## The details

| Provider | Charge | Verify | Refund | Webhooks |
|---|---|---|---|---|
| Paystack | ✓ | ✓ | ✓ | ✓ |
| Flutterwave | ✓ | ✓ | ✓ | ✓ |
| MTN MoMo | ✓ | ✓ | Needs the Disbursements product | ✓ |
| Interswitch | ✓ | ✓ | ✓ | ✓ |
| OPay | ✓ | ✓ | ✓ | ✓ |

**Packages.** `@payfuse/core` (shared types and contracts), one package per provider adapter, `@payfuse/sdk` (the orchestration engine you use in your app) and `@payfuse/service` (a hosted REST API).

**Adding a provider** means writing one adapter against the core contract. The router, circuit breaker, retries and webhook normalizer work with it unchanged.
