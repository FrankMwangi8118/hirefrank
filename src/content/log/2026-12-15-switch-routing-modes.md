---
title: "Routing modes: strict, strict with failover, dynamic"
date: 2026-12-15T11:00:00Z
kind: adr
summary: "Some corridors must use one provider no matter what; most should route around trouble. The mode is set per routing rule, and the strictest matching rule wins."
areas: [fintech]
system: remittance-switch
---

**Status:** Accepted · in production

## Context

Not every payment can go anywhere. A partner may have a contract with one specific provider, or a regulator may require a corridor to use a licensed one. Other corridors just need the payment to land, and should route around whichever provider is down. One global failover policy gets one of those cases wrong.

## Decision

- Routing rules come at four levels of specificity: partner + wallet, wallet operator, partner + country channel, and country channel.
- Each rule carries a **mode**:
  - `STRICT`: only this provider. Never substituted for health, never failed over.
  - `STRICT_WITH_FAILOVER`: this provider first, then an explicit ordered list of backups.
  - `DYNAMIC` (the default): the provider may change freely.
- When several rules match, **the strictest mode wins first**, then the most specific rule. A contractual constraint at any level can't be overridden by a looser, more specific rule.
- The chosen provider and its **ordered backups** travel with the payment to the switch, so failover never needs a second round trip to routing.

## Consequences

Contractual and regulatory corridors stay pinned, and everything else heals itself. The cost is that a strict corridor waits out a provider outage instead of rerouting, which is exactly what strict means.
