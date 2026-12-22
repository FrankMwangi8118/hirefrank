---
title: Post-quantum crypto inventory
summary: A Go CLI that finds every place a system uses RSA, elliptic curves or Diffie-Hellman (in code, dependencies, key and certificate files, and on TLS and SSH endpoints), ranks what to replace first by how long it has to stay safe, and writes a CycloneDX CBOM, an HTML report and a CI exit code.
areas: [security, regtech, devex]
status: Early, working
featured: true
order: 3.5
repo: https://github.com/FrankMwangi8118/post-quantum-cryptography-inventory
overview:
  problem: "A large enough quantum computer will break RSA, ECC and Diffie-Hellman. Traffic recorded today can be decrypted then, and replacing cryptography across a company takes years. Most teams can't even say where their RSA keys are, let alone which ones protect data that has to stay secret for a decade."
  solution: One static Go binary that scans source code, dependencies, files and TLS and SSH endpoints, classifies each finding by what a quantum computer does to it, ranks it by how long the protected data has to stay secret, and outputs a CycloneDX 1.6 CBOM, an HTML report, a CSV and an exit code for CI.
  today: "Phase 1, the CLI, works: five collectors, scoring, a context file and three reports. It's tested on fixtures, local servers, the Go source tree and a real Spring project, but not yet at scale. Cloud collectors and a central inventory are next."
stack:
  - name: Go 1.26
    why: One static binary per OS, built with CGO_ENABLED=0, so it runs on a server or in CI with nothing to install. crypto/tls and crypto/mlkem handle the post-quantum side natively.
  - name: Hand-built TLS ClientHello
    why: Probes each group with a HelloRetryRequest, and old protocols and ciphers that Go's crypto/tls deliberately won't speak, without pulling in a legacy TLS library.
  - name: CycloneDX 1.6 (cyclonedx-go)
    why: The CBOM format other tools already read, tested against the official schema.
  - name: cobra, yaml.v3, x/crypto, go-pkcs12
    why: The CLI, the context file and rules, SSH key parsing, and PKCS#12 keystores. Nothing else.
  - name: Open Policy Agent and Postgres (next)
    why: Planned for phase 2, with policies as data like Countersign, and a central inventory with a SKIP LOCKED ingest queue like 360view.
---

## Why now

Nothing has been broken yet. No quantum computer today can factor RSA-2048. But the estimate of how big that machine has to be keeps falling: about 20 million physical qubits in 2019, under a million in 2025, around 100,000 by early 2026, and in October 2026 [Alice & Bob put it at 22,593 cat qubits running for about three days](https://thequantuminsider.com/2026/10/29/alice-bob-22593-qubits-break-rsa-2048/). Most of that progress came from better algorithms and error correction, not bigger hardware.

Three things make that a problem today rather than in ten years:

- **Harvest now, decrypt later.** Anyone recording encrypted traffic today can decrypt it once the machine exists. KYC files, transaction histories and health records have to stay secret for years.
- **Migrations are slow.** Replacing the cryptography in apps, PKI, HSMs and vendor products takes 5 to 10 years in a large company.
- **The deadlines are set.** NIST finalized [IR 8547](https://csrc.nist.gov/pubs/ir/8547/final), its transition guide, in October 2026. US Executive Order 14412 gives federal high-value systems until 2030 for post-quantum key establishment and 2031 for signatures. The UK NCSC wants discovery and a migration plan done by 2028.

Every one of those plans starts with the same step: **find out where your cryptography is.** That is what this scanner does.

## What it does

```bash
pqc-inventory scan \
  --code ./services \
  --files /etc/ssl --files /etc/nginx \
  --tls @endpoints.txt \
  --ssh @hosts.txt \
  --context context.yaml \
  --fail-on high
```

Each scan prints a table in the terminal and writes three files to `pqc-report/` (or wherever `--out` points):

| File | For |
|---|---|
| `report.html` | People: counts by level, what to do, totals per owner, and every finding with its reason and fix, plus search and filters |
| `findings.csv` | Spreadsheets: one row per finding |
| `cbom.json` | Other tools: a CycloneDX 1.6 CBOM, tested against the official schema |

![The HTML report from the sample project: 163 findings, 81 of them quantum-vulnerable, grouped into what to do and by owner](/pqc-inventory/report.png)

That's the report for the [sample project in the repo](https://github.com/FrankMwangi8118/post-quantum-cryptography-inventory/tree/main/examples): 163 findings, 81 of them using cryptography a quantum computer could break. The HTML is one file that makes no network requests, so it can be emailed or archived. It opens in the browser when a scan runs from a desktop terminal, and never in CI or over SSH.

**Exit codes:** `0` means done, `1` means a finding reached `--fail-on`, and `2` means the scan failed or was incomplete. That way CI can tell "found something" apart from "didn't work".

## What it looks at

| Collector | Looks at | Finds |
|---|---|---|
| **Code** | Go, Java, Kotlin, Python, JS/TS, C#, C, C++, PHP, Ruby, SQL; nginx, Apache, `sshd_config`, shell, Dockerfile, YAML | Crypto calls, JWT algorithms, cipher strings, and code that assumes 40-character hashes |
| **Dependencies** | `go.mod`, `pom.xml`, `build.gradle`, `package.json`, `requirements.txt`, `pyproject.toml` | Crypto libraries, flagged `low` when the version is too old for ML-KEM |
| **Files** | Any folder, recognized by content rather than file name | PEM and DER certificates, CSRs, keys and DH parameters (also indented in YAML or escaped in JSON), SSH keys, `authorized_keys`, `known_hosts`, PKCS#12, Java keystores |
| **TLS** | `host[:port]` | The key exchange a modern client gets, post-quantum support, SSL 3.0 to TLS 1.3, weak ciphers still accepted, the certificate chain |
| **SSH** | `host[:port]` | Key exchange and cipher a current OpenSSH client would get, host key types, old methods still accepted |

A finding is **one cryptographic fact at one location**. A TLS endpoint gives several: its key exchange, its certificate and each cipher, each with its own status and score. IDs come from what was found and where, so they stay the same between runs and a fixed finding really disappears.

The same key has the same fingerprint (SHA-256 of the public key) wherever it turns up, including inside an SSH key or a keystore. The CBOM joins those sightings into one component.

### Code rules are data

Code is searched with regular expressions. That's fast, needs no compiler and works on code that doesn't build, but it can't follow variables or tell dead code from live code. Matches in comments are skipped. Rules, languages and the library list are YAML, and `--rules` adds your own or switches built-in ones off:

```yaml
languages:
  rust: { extensions: [.rs], comments: ["//"] }

rules:
  - id: rust-rsa
    languages: [rust]
    pattern: 'RsaPrivateKey::new\([^,\n]+,\s*(\d{3,5})'
    algorithm: RSA
    parameter_group: 1        # capture group holding the key size
    what: key generation

  - { id: go-hash, disabled: true }
```

One built-in rule comes straight from [Git's move to SHA-256](/log/2026-12-13-git-sha256-rehearsal): code that assumes a 40-character hash breaks when a repository moves to SHA-256.

## Probing like a client

**TLS.** To test a group, the scanner sends its own TLS 1.3 ClientHello offering only that group and no key share. A server that supports it has to answer with a HelloRetryRequest naming it, so each question takes one round trip and no cryptography. A "no" for `X25519MLKEM768` is confirmed with a real handshake. Old protocol versions and ciphers are tested with the scanner's own ClientHello too, instead of a legacy TLS library. Expect about 20 short connections per endpoint, which will show up in the server's logs. Certificates are recorded, not verified. STARTTLS isn't supported yet.

**SSH.** An SSH server lists everything it supports in its first message, before anyone logs in. The scanner sends its banner (`SSH-2.0-pqc-inventory_<version>`, so it can be recognized in logs), reads that message and disconnects: one connection per server. RSA host key sizes aren't known, because the key itself is only sent later in the handshake.

Only single hosts can be given; address ranges and wildcards are refused. Rate and concurrency limits (20 new probes a second, 16 in flight by default) can be lowered but not turned off. TLS has no safe place to label a probe, because the SNI has to carry the server's own hostname, so scans should run from addresses the server's owners know about.

## How a finding is scored

Each finding gets a quantum status:

| Status | Meaning | Examples |
|---|---|---|
| `vulnerable` | Broken by Shor's algorithm | RSA, ECDSA, ECDH, Ed25519, X25519, DH, DSA |
| `weakened` | Reduced strength, fixed by a larger size | AES-128, SHA-224, SHA-1 outside signatures |
| `resistant` | Classical, and stays strong | AES-256, ChaCha20, SHA-256, SHA-3, HMAC-SHA-256 |
| `pq-safe` | Post-quantum or hybrid | ML-KEM, ML-DSA, SLH-DSA, X25519MLKEM768 |
| `unknown` | Can't be judged from what was seen | AES with no key size |

Names are matched without case or punctuation, and OIDs are read straight from DER, so `RS256`, `SHA256withRSA` and `1.2.840.113549.1.1.11` are the same entry. ML-DSA, SLH-DSA and ML-KEM are recognized even where Go's `crypto/x509` can't parse the key.

**Broken today, whatever the score (`critical`):** MD5 and SHA-1 signatures; DES, 3DES and RC4; RSA, DSA or DH under 2048 bits; SSL, TLS 1.0 and 1.1, and SSH 1; and unencrypted private keys inside a Git working tree or readable by everyone.

Everything else is ranked by Mosca's inequality turned into a number:

```text
urgency = min(1, (years it must stay safe + years to migrate) / years to a quantum computer)
score   = 100 × weight × urgency × exposure

weight   = 1.0 vulnerable | 0.3 weakened
exposure = 1.0 internet   | 0.7 partner  | 0.4 internal
```

Encryption and key exchange are judged by how long the data must stay **secret**, because traffic recorded today can be decrypted later. Signatures are judged by how long they're **trusted**, and certificates are trusted until they expire unless the context file says otherwise. A key that could do either uses the longer of the two.

Scores of 60 and up are `high`, 30 to 59 `medium`, and under 30 `low`. `weakened` never goes above `low`, `resistant` and `pq-safe` are `info`, and findings in test code drop one level.

| System | Secret for | Migration | Exposure | Score |
|---|---|---|---|---|
| Payments API | 7 years | 3 years | internet | **100, high** |
| Internal metrics | 1 year | 3 years | internal | **16, low** |

### The context file

The context file supplies what a scanner can't see. The first matching system wins.

```yaml
systems:
  - match: { host: "payments-api.*" }
    owner: team-payments
    data_shelf_life_years: 7
    exposure: internet

  - match: { path: "pki/root-ca/**" }
    owner: team-security
    trust_lifetime_years: 20
    exposure: internal
    minimum_level: high

defaults:
  migration_years: 3
  years_to_crqc: 10      # a planning assumption, not a prediction
```

A system nobody described gets built-in values (5 years secret, 5 years trusted, `partner` exposure), which puts a vulnerable finding at **medium**: worth asking about, not worth panicking over. Every assumed value is listed in the report. Misspelled keys stop the scan, and a system that matches nothing gives a warning.

Public root certificates in the usual trust-store folders are counted per algorithm rather than listed one by one, and never go above `low` unless they're broken today. `minimum_level` lets a team say "this system is never less than high", for a root CA, say.

## Decisions made while building

The five decisions from the design held, and building surfaced five more:

| ADR | Decision |
|---|---|
| [0001](/log/2026-12-15-pqc-inventory-go-single-binary) | One static Go binary, no cgo |
| [0002](/log/2026-12-15-pqc-inventory-cyclonedx-cbom) | Output is a CycloneDX 1.6 CBOM, not a custom format |
| [0003](/log/2026-12-15-pqc-inventory-fingerprints-not-keys) | Record public-key fingerprints, never key material |
| [0004](/log/2026-12-15-pqc-inventory-score-by-shelf-life) | Rank by how long something must stay safe, not by algorithm alone |
| [0005](/log/2026-12-15-pqc-inventory-probe-like-a-client) | Test TLS groups one at a time with a HelloRetryRequest; read SSH's KEXINIT and disconnect |
| 0006 | One finding per cryptographic fact |
| 0007 | Cap `weakened` at `low`, allow a minimum level per system, group public trust stores |
| 0008 | Undescribed systems score `medium`, and assumed values are listed |
| 0009 | Probe old TLS versions and ciphers with our own ClientHello instead of zcrypto |
| 0010 | Build releases with the Makefile, not goreleaser |

## Safety rules

The output is a map of a system's weak points, so every collector follows these:

- **No private key material in output, logs or errors.** Keys are identified by the SHA-256 fingerprint of their public key, and the data model has no field that could hold key material.
- **Only listed targets are probed**, with rate and concurrency limits that can't be turned off.
- **Read-only.** Probes never authenticate.
- **No other network calls.** No telemetry, no update checks.
- **Reports are readable only by the user who ran the scan.**

## What it can't see yet

HSM firmware, smart cards, IoT and OT devices, payment terminals and SaaS providers can't be scanned. They need a vendor questionnaire, which is on the roadmap. Cloud key stores aren't covered yet either. Code scanning is pattern-based, so it finds the call, not the data flowing through it.

## Where it goes next

Phase 1, the CLI, is done and tested on fixtures, local TLS and SSH servers, the Go source tree and one real Spring project, but not yet at scale.

1. **Cloud collectors:** AWS KMS and ACM, Azure Key Vault, GCP KMS, HashiCorp Vault, Kubernetes secrets, load balancer TLS policies.
2. **Central inventory:** `pqc-inventory serve` with Postgres, ingest from CLI runs, owners from a CMDB, a dashboard and tickets to owners.
3. **Policy and gates:** embedded OPA rules with deadlines, and a CI gate that blocks new vulnerable code.
4. **Vendor answers:** a short questionnaire whose answers land in the same inventory, marked as reported rather than observed.

The architecture those phases build towards:


```mermaid
flowchart TB
  subgraph Collectors
    C1[Code + deps scan<br/>CI, repos]
    C2[File scan<br/>hosts, images]
    C3[TLS / SSH probes<br/>active]
    C4[Cloud + PKI<br/>KMS, CA, HSM]
    C5[Vendor answers<br/>questionnaire import]
  end
  Collectors --> I[Ingest<br/>queue, dedupe, normalise to CBOM]
  I --> G[Inventory<br/>service → app → endpoint → cert/key → algorithm]
  CTX[Context<br/>owners, shelf life, exposure] --> G
  G --> P[Policy and risk<br/>embedded OPA, Mosca score]
  P --> O1[Report + CBOM]
  P --> O2[Tickets to owners]
  P --> O3[CI gate]
  P --> O4[Trend: vulnerable count over time]
```

### The inventory model

```mermaid
erDiagram
  SERVICE ||--o{ ASSET : runs
  ASSET ||--o{ FINDING : has
  FINDING }o--|| ALGORITHM : uses
  FINDING }o--o| CERTIFICATE : presents
  CERTIFICATE }o--|| ALGORITHM : "key / signature"
  SERVICE {
    string name
    string owner
    int data_shelf_life_years
    string exposure
  }
  ASSET {
    string kind "repo, host, endpoint, key store"
    string locator
  }
  FINDING {
    string fingerprint
    string quantum
    string risk
    int score
    timestamp first_seen
    timestamp last_seen
  }
```

Correlation is where an inventory stops being a pile of findings. The same certificate shows up in a repo, on three load balancers and in a key vault. The scanner matches them by the SHA-256 fingerprint of the public key, so it's one asset with four locations, and replacing it closes four findings at once.

### Policy as code

Policy uses the same pattern as Countersign: one generic Rego policy evaluates rules that teams write as data.

```yaml
rules:
  - id: external-tls-needs-hybrid
    when: { asset.kind: endpoint, asset.exposure: internet, finding.kind: key-exchange }
    require: { quantum: pq-safe }
    deadline: 2027-06-30
  - id: no-small-rsa
    when: { algorithm: RSA }
    require: { key_size_gte: 3072 }
  - id: no-new-vulnerable-code
    when: { source: code, finding.new_in_this_change: true, quantum: vulnerable }
    action: fail_ci
```

The last rule turns the inventory into a gate. Existing RSA usage becomes a backlog, but new usage can't be merged.

## Code layout

```text
cmd/pqc-inventory/    CLI
internal/model/       findings, algorithms, risk levels
internal/classify/    algorithm table, OID parsing, flags, advice
internal/ruleset/     loads rules, languages and libraries
internal/score/       context file, matching, scoring
internal/material/    describes keys and certificates
internal/report/      terminal table, HTML and CSV
internal/cbom/        CycloneDX CBOM
internal/scanner/     collector interface, runner, one package per collector
rules/                built-in rules (YAML)
examples/             sample report and context file
testdata/             sample project and throwaway keys, made by go generate
```

Every collector implements one interface:

```go
type Scanner interface {
    Name() string
    Scan(ctx context.Context, target model.Target) ([]model.Finding, error)
}
```
