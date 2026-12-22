---
title: Rank by how long it must stay safe, not by algorithm alone
date: 2026-12-15T13:00:00Z
kind: adr
summary: The same RSA key is urgent on a public API holding seven-year records and minor on an internal metrics feed. The score has to show that.
areas: [security, regtech]
system: pqc-inventory
---

**Status:** Accepted. Built in phase 1 (December 2026). Refined while building: `weakened` findings never go above `low`, a system can set a `minimum_level`, and a system nobody described gets built-in values (5 years, `partner` exposure) that put a vulnerable finding at `medium`, with every assumed value listed in the report (ADRs 0007 and 0008 in the repo).

## Context

An inventory of a real company will have thousands of quantum-vulnerable findings. Almost everything uses RSA or ECC today. If every finding is "high", the list is useless, and teams either fix things in random order or stop reading.

What actually decides urgency is Mosca's inequality: if the time the data must stay secret plus the time it takes to migrate is longer than the time until a quantum computer can break it, the data is already at risk.

## Decision

```text
urgency  = min(1, (shelf_life + migration_years) / years_to_crqc)
exposure = 1.0 internet | 0.7 partner | 0.4 internal
score    = 100 × quantum_weight × urgency × exposure
quantum_weight = 1.0 vulnerable | 0.3 weakened | 0 otherwise
```

- **Shelf life depends on what the crypto does.** For key exchange and encryption, it's how long the data must stay secret (the harvest-now risk). For signatures, it's how long the signature is trusted: a CA's validity period, or how long a device will verify firmware signed with that key.
- Shelf life, exposure and owner come from a context file matched to hosts and paths. Without context, defaults apply and the report says so.
- Things broken classically (SHA-1 signatures, RSA under 2048, TLS 1.0, plaintext private keys) skip the formula and are `critical`, because they're exploitable today.
- Levels: 60 and up is `high`, 30–59 `medium`, below 30 `low`.

## Not picked

- **Algorithm-only severity** (RSA = high). It's simple, but it ranks a public payments API and a test fixture the same.
- **CVSS-style scoring.** It's built for vulnerabilities in software, not for a threat whose timing is uncertain.

## Consequences

The list comes out in an order a team can work through, and the reasoning is visible: anyone can see the numbers behind a score and argue with them. The weakness is that `years_to_crqc` is a guess. That's why it's a setting with no hidden default, why the report prints it at the top, and why it's an open question in the RFC.
