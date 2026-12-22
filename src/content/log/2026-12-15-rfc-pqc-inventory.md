---
title: "Post-quantum crypto inventory: find every RSA and ECC key before a quantum computer does"
date: 2026-12-15T09:00:00Z
kind: rfc
summary: A Go CLI that inventories cryptography across code, files, TLS, SSH and cloud, ranks it by how long it has to stay safe, and writes a CycloneDX CBOM.
areas: [security, regtech, devex]
system: pqc-inventory
open: false
---

## Problem

Every post-quantum migration plan starts with an inventory, and most teams don't have one. The cryptography is spread across application code, libraries, certificates on disk, TLS and SSH endpoints, cloud key stores and vendor products. The open-source tools each cover one of those. None of them answers the question a team actually has: **which of these do we fix first?**

An RSA-2048 key protecting seven years of KYC records on a public API and one protecting a week of internal metrics are the same finding to most scanners. They shouldn't be.

## Proposal

A single Go binary, `pqc-inventory`, with one command:

```bash
pqc-inventory scan --code ./src --files /etc/ssl --tls @endpoints.txt --ssh @hosts.txt \
  --context context.yaml --out ./report --fail-on high
```

- **Collectors:** source code (YAML rules, many languages), dependencies, files (PEM, DER, SSH keys, PKCS#12, JKS), TLS endpoints and SSH endpoints. Cloud key stores come in phase 2.
- **Classifier:** labels each finding `vulnerable`, `weakened`, `resistant` or `pq-safe`, and flags anything already broken classically (SHA-1 signatures, RSA under 2048, TLS 1.0, plaintext private keys) as `critical`.
- **Scoring:** `100 × quantum_weight × min(1, (shelf_life + migration_years) / years_to_crqc) × exposure`, using a context file that says how long each system's data must stay secret and whether it faces the internet.
- **Output:** a CycloneDX 1.6 CBOM, an HTML report, a CSV, and an exit code for CI.

The full design is on the [project page](/solutions/pqc-inventory). The first decisions are written down as ADRs on this branch.

## Not in scope (yet)

- Fixing anything. The scanner tells you what to change and roughly how, but it doesn't change configs.
- Passive network capture. It's valuable but needs a tap and privileges, so it's a later collector.
- Breaking or testing post-quantum implementations themselves.

## Open questions

- **Default `years_to_crqc`.** Ten years is a planning assumption, not a prediction. Should the tool ship with one default, or refuse to score until a team picks a number and owns it?
- **Signatures.** I score signatures by how long the signature is trusted (CA validity, device lifetime). Is that the right clock, or should code-signing keys always rank high?
- **Regex or parsers for code.** Regex rules are fast, portable and cgo-free, but produce false positives. Tree-sitter is precise, but needs cgo and breaks the single static binary. Is a "fast mode" plus an optional precise mode worth the complexity?
- **Correlation without a server.** Fingerprint matching across collectors works within one run. Is merging several runs' CBOMs offline enough for phase 1, or does it need a store from day one?
- **Vendor answers.** What's the smallest questionnaire that still gets useful answers about HSMs, terminals and SaaS?

Tell me where this breaks.

## Outcome (December 2026)

Phase 1 is built: [source on GitHub](https://github.com/FrankMwangi8118/post-quantum-cryptography-inventory), and the [system page](/solutions/pqc-inventory) describes what it does now. Here's what building it settled:

- **Default `years_to_crqc`.** It ships with 10. Like every built-in value, it's marked as assumed and listed at the top of the report, so nobody mistakes it for a prediction.
- **Signatures.** They're judged by how long they're trusted. Certificates count as trusted until they expire, a key that could either sign or encrypt uses the longer clock, and `minimum_level` lets a team pin something like a root CA or a code-signing key at `high`.
- **Regex or parsers.** Regex only, with matches in comments skipped. It's fast, needs no compiler, works on code that doesn't build and keeps the binary free of cgo. Tree-sitter isn't needed yet.
- **Correlation.** Within one run, the same key is joined by its public-key fingerprint wherever it turns up. Merging several runs is left for the central inventory.
- **Vendor answers.** Still open.
- **Name.** It's called `pqc-inventory` now. Plain beat cute.

Building also produced five more decisions (0006 to 0010), listed on the [system page](/solutions/pqc-inventory#decisions-made-while-building).

