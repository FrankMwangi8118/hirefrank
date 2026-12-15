---
title: Provider errors drive provider health
date: 2026-12-15T12:00:00Z
kind: adr
summary: "An error mapping can mark a provider unhealthy, and routing then steers new payments to backups, so outages are routed around without anyone watching a dashboard."
areas: [fintech]
system: remittance-switch
---

**Status:** Accepted · in production

## Context

The switch is the first to know a provider is in trouble: it's the one getting the errors. Routing is the one that decides where new payments go. If the two only meet through a person watching a dashboard, every outage costs a pile of failed payments before someone reacts.

## Decision

- An error mapping can carry the **health update** action. When it matches, the switch tells routing the provider is unhealthy.
- Routing then replaces that provider with **its best healthy backup** for every new payment, unless the rule's mode is `STRICT`.
- The same mapping can also carry **provider change**, which moves the payment that just failed to the next backup in its own list (again, not for strict routes), and **raise alert**, which emails or texts the chosen groups.
- Health is exposed through routing's API, so operations can see it and set it manually, for example to bring a provider back once it recovers.

## Consequences

An outage is routed around within a payment or two, and the people who need to know are told. The choice of which errors mean "the provider is down", rather than "this payment is bad", is made deliberately, one mapping at a time.
