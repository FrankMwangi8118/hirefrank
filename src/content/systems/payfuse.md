---
title: PayFuse
summary: Payment orchestration for Africa. One API in front of Paystack, Flutterwave, MTN MoMo, Interswitch and OPay, with routing, automatic failover and one webhook format.
areas: [fintech, devex]
featured: true
order: 3
repo: https://github.com/FrankMwangi8118/Unified-payment-orchestration-layer
stack:
  - name: TypeScript monorepo
    why: A core package of shared contracts, one adapter package per provider, the SDK, and a hosted REST service.
  - name: Circuit breaker + retries
    why: Unhealthy providers are detected and skipped; retries use exponential backoff with jitter.
  - name: Pluggable routing
    why: Priority, round-robin or cost-based, chosen per deployment.
---

## The problem

Every African fintech integrates payment providers on its own. When Paystack goes down, transactions fail. Adding Flutterwave means rewriting payment logic. When MTN MoMo needs a phone number format your system doesn't support, you patch it by hand. Every team solves the same problems, separately.

## What it does

You call one API. PayFuse picks a provider, fails over to the next one if it's down, retries safely, and turns every provider's webhooks into one event format.

```ts
const result = await payfuse.charge({
  amount: 50000,
  currency: 'NGN',
  email: 'customer@example.com',
});
```

## Architecture

```mermaid
flowchart TB
  app[Your application] --> sdk["@payfuse/sdk"]
  sdk --> engine[Orchestration engine]
  engine --> router[Provider router]
  engine --> breaker[Circuit breaker]
  engine --> retry[Retry manager]
  router --> adapters[Provider adapters: Paystack, Flutterwave, MTN MoMo, Interswitch, OPay]
  adapters --> hooks[Webhook normalizer]
  hooks --> events[One event format]
```
