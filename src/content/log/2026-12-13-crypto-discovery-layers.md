---
title: A crypto discovery platform, layer by layer
date: 2026-12-13T16:00:00Z
kind: diagram
summary: Collectors feed one normalized inventory, a risk engine ranks it, and the result goes to the people who own each system.
areas: [security, devex]
system: pqc-inventory
---

```mermaid
flowchart TB
  subgraph Collect
    A1[Code scan<br/>repos, CI]
    A2[Host scan<br/>files, keystores]
    A3[Network scan<br/>active + passive]
    A4[Cloud + PKI<br/>KMS, CA, HSM]
  end
  Collect --> B[Ingest + normalize<br/>queue, dedupe, CBOM schema]
  B --> C[Inventory + correlation<br/>service → app → endpoint → cert/key → algorithm]
  C --> D[Policy + risk<br/>rules as code, Mosca score]
  D --> E1[Dashboards]
  D --> E2[CBOM export]
  D --> E3[Tickets to owners]
  D --> E4[CI gates]
```

**Collect.** Each collector covers another's blind spot. Code scanning catches crypto before it ships. Host scanning finds the certificates and keys actually deployed. Active network probes show what each server negotiates, and passive capture shows what really gets used, including by devices you can't install anything on. Cloud and PKI connectors read what's stored.

**Ingest.** Every collector reports differently, so findings are queued, deduplicated (one certificate can show up hundreds of times) and normalized to CycloneDX.

**Inventory.** This is the layer that does the real work. Matching public-key fingerprints joins "the certificate on the load balancer" with "the same certificate in the repo" and "the key in the vault". Pulling owners, data classification and system lifetime from a CMDB turns findings into things someone is responsible for.

**Policy and risk.** Rules are data (NIST IR 8547, CNSA 2.0, internal standards), and each finding is scored by how long what it protects has to stay safe.

**Outputs.** Dashboards for leadership, a CBOM for auditors, tickets for the owning team, and a CI gate so new vulnerable crypto can't be merged.

Things people forget: the platform holds a map of every weak point, so it's a target itself. It should collect fingerprints, never key material, use read-only credentials, and keep an audit log of who looked at what.
