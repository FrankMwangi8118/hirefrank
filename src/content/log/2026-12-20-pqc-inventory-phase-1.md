---
title: "pqc-inventory, phase 1: the scanner works"
date: 2026-12-20T13:05:00Z
kind: shipped
summary: One Go binary with five collectors (code, dependencies, files, TLS, SSH), Mosca-based scoring, a context file, and HTML, CSV and CycloneDX reports.
areas: [security, devex]
system: pqc-inventory
---

The CLI from the [RFC](/log/2026-12-15-rfc-pqc-inventory) is built. It went from an imported design to a working scanner in nine milestones, M0 to M8. The [source is on GitHub](https://github.com/FrankMwangi8118/post-quantum-cryptography-inventory).

```bash
pqc-inventory scan --code ./services --files /etc/ssl --tls @endpoints.txt \
  --ssh @hosts.txt --context context.yaml --fail-on high
```

![The HTML report from the sample project](/pqc-inventory/report.png)

On the sample project in the repo it finds 163 cryptographic facts, and 81 of them use cryptography a quantum computer could break. The report sorts them into what to do and who owns each one.

## What shipped

- **Five collectors.** Code in 12 languages plus config files, dependency manifests, certificates and keys recognized by content, TLS endpoints probed one group at a time with a HelloRetryRequest, and SSH servers read from their first message.
- **Classification** by name or OID, including ML-DSA, SLH-DSA and ML-KEM keys that Go's own parser can't read.
- **Scoring** by how long each thing has to stay secret or trusted, adjusted by a context file that says who owns what.
- **Three reports** (a self-contained HTML page, a CSV and a CycloneDX 1.6 CBOM tested against the official schema) and exit codes that tell "found something" apart from "didn't work".

## What changed from the design

- **No zcrypto.** Old TLS versions and ciphers are probed with the scanner's own ClientHello, so there's no legacy TLS library in the binary.
- **No goreleaser.** Releases are built by the Makefile: static archives with SHA-256 checksums.
- **One finding per fact.** A TLS endpoint gives separate findings for its key exchange, certificate and ciphers, each with its own score.
- **Gentler defaults.** A system nobody described lands at `medium`, `weakened` never goes above `low`, and public trust stores are counted rather than listed. An undescribed system is worth asking about, not worth panicking over, and every assumed value is listed in the report.
- **TLS probes can't label themselves.** The design said they'd identify themselves in the SNI, but the SNI has to carry the server's own hostname. SSH probes say who they are in the banner. For TLS, scans should run from addresses the server's owners know about.

## What's next

It's tested on fixtures, local servers, the Go source tree and one real Spring project, but not yet at scale. Next come cloud key stores, a central inventory with owners and tickets, and policies that turn the inventory into a CI gate. The [system page](/solutions/pqc-inventory#where-it-goes-next) has the plan.
