---
title: Post-quantum crypto inventory
summary: A cryptographic inventory and post-quantum readiness scanner, written in Go. It finds every place a system uses RSA, elliptic curves or Diffie-Hellman (in code, on disk, on the wire and in the cloud), scores how urgently each one needs replacing, and writes the result as a CycloneDX CBOM.
areas: [security, regtech, devex]
status: In design
featured: true
order: 3.5
overview:
  problem: "A large enough quantum computer will break RSA, ECC and Diffie-Hellman. Traffic recorded today can be decrypted then, and replacing cryptography across a company takes years. Most teams can't even say where their RSA keys are, let alone which ones protect data that has to stay secret for a decade."
  solution: One static Go binary that scans source code, files, TLS and SSH endpoints and cloud key stores, classifies each finding by what a quantum computer does to it, ranks it by how long the protected data has to stay secret, and outputs a standard inventory (CycloneDX 1.6 CBOM), an HTML report and a CI exit code.
  today: Designed, not built. The research, the RFC and the first decisions are written down; the CLI is next.
stack:
  - name: Go 1.24+
    why: One static binary per OS, so it runs on a server or in CI with nothing to install. crypto/tls already speaks the X25519MLKEM768 hybrid and crypto/mlkem is in the standard library.
  - name: CycloneDX 1.6 (cyclonedx-go)
    why: The CBOM format other tools already read. IBM's CBOM model was merged into it, so findings move between tools without a converter.
  - name: Open Policy Agent (embedded rego)
    why: The same pattern as Countersign. Rules like "no RSA under 3072" or "external TLS must offer hybrid ML-KEM" are data, evaluated by one generic policy.
  - name: zcrypto
    why: For the legacy protocols and ciphers that Go's crypto/tls deliberately refuses to speak, which are exactly the ones an inventory has to find.
  - name: Postgres
    why: The central inventory from phase 2. Relationships live in a table and are walked with recursive CTEs, and the ingest queue is a table with SKIP LOCKED, as in 360view.
---

## Why now

Nothing has been broken yet. No quantum computer today can factor RSA-2048. But the estimate of how big that machine has to be keeps falling: about 20 million physical qubits in 2019, under a million in 2025, around 100,000 by early 2026, and in October 2026 [Alice & Bob put it at 22,593 cat qubits running for about three days](https://thequantuminsider.com/2026/10/29/alice-bob-22593-qubits-break-rsa-2048/). Most of that progress came from better algorithms and error correction, not bigger hardware.

Three things make that a problem today rather than in ten years:

- **Harvest now, decrypt later.** Anyone recording encrypted traffic today can decrypt it once the machine exists. KYC files, transaction histories and health records have to stay secret for years.
- **Migrations are slow.** Replacing the cryptography in apps, PKI, HSMs and vendor products takes 5 to 10 years in a large company.
- **The deadlines are set.** NIST finalized [IR 8547](https://csrc.nist.gov/pubs/ir/8547/final), its transition guide, in October 2026. US Executive Order 14412 gives federal high-value systems until 2030 for post-quantum key establishment and 2031 for signatures. The UK NCSC wants discovery and a migration plan done by 2028.

Every one of those plans starts with the same step: **find out where your cryptography is.** That is what this scanner does.

## One scan, end to end

A payments company wants to know where it stands. On a build server, someone runs:

```bash
pqc-inventory scan \
  --code ./services \
  --files /etc/ssl /etc/nginx \
  --tls @endpoints.txt \
  --ssh @hosts.txt \
  --context context.yaml \
  --out ./pqc-report
```

`context.yaml` is where people add what scanners can't see: who owns each system, how long its data must stay secret, and whether it faces the internet.

```yaml
systems:
  - match: { host: "payments-api.*" }
    owner: team-payments
    data_shelf_life_years: 7      # transaction and KYC records
    exposure: internet
  - match: { path: "services/internal-metrics/**" }
    owner: team-platform
    data_shelf_life_years: 1
    exposure: internal
defaults:
  migration_years: 3              # how long a fix takes here
  years_to_crqc: 10               # planning assumption, not a prediction
```

A few minutes later it writes `cbom.json`, `findings.csv` and `report.html`, prints a summary and exits non-zero if anything crosses the threshold set with `--fail-on`. One finding looks like this:

```text
payments-api.example.com:443                          risk: HIGH (100)
  protocol     TLS 1.3
  key exchange X25519 (classical)        quantum: vulnerable  (harvest-now risk)
  PQ hybrid    X25519MLKEM768 not offered
  certificate  RSA-2048, sha256WithRSA   quantum: vulnerable  expires 2027-03-02
  cipher       TLS_AES_128_GCM_SHA256    quantum: weakened
  fix          upgrade the TLS stack (OpenSSL 3.5+, Go 1.24+, nginx built on them)
               and enable X25519MLKEM768; move to AES-256 suites
```

## What it looks at

No single method finds everything, so the scanner runs several collectors and merges their findings.

| Collector | Looks at | Finds |
|---|---|---|
| **Code** | Source in Go, Java, Kotlin, Python, JS/TS, C#, C/C++, PHP, Ruby, plus config | Key generation, signing, key agreement and hashing calls; JWT algorithms like `RS256`; cipher strings in nginx and Apache config |
| **Dependencies** | `go.mod`, `pom.xml`, `package.json`, `requirements.txt`, lockfiles | Which crypto libraries are in use, and old versions that can't do ML-KEM |
| **Files** | Servers, container images, repos | PEM and DER certificates, private and public keys, SSH keys, `authorized_keys`, `known_hosts`, PKCS#12 and Java keystores |
| **TLS** | Hosts and ports | Protocol versions, the key-exchange group a modern client gets, whether hybrid ML-KEM is offered, the certificate chain, cipher suites |
| **SSH** | Hosts and ports | Key-exchange methods, host key types and ciphers the server offers |
| **Cloud** (phase 2) | AWS KMS, Azure Key Vault, GCP KMS, Vault, Kubernetes secrets, cloud certificate managers | Stored key types and sizes, TLS policies on load balancers |

### Code rules are data

Rules live in YAML, so adding a language or a library doesn't need a release:

```yaml
- id: java-rsa-keygen
  languages: [java, kotlin]
  pattern: 'KeyPairGenerator\.getInstance\(\s*"RSA"'
  algorithm: RSA
  primitive: pke
  key_size_from: 'initialize\(\s*(\d{3,5})'     # same line or the next few

- id: node-ecdh
  languages: [javascript, typescript]
  pattern: 'crypto\.createECDH\(\s*[''"](\w+)'
  algorithm: ECDH
  primitive: key-agree
  parameter_from: 1                              # the curve name

- id: sha1-length-assumption
  languages: [any]
  pattern: '\[0-9a-f\]\{40\}|len\(\w*(sha|hash)\w*\)\s*==\s*40|CHAR\(40\)'
  algorithm: SHA-1
  primitive: hash
  note: Assumes 40-character Git object IDs. SHA-256 repositories use 64.
```

The last rule comes straight from [Git's own move to SHA-256](/log/2026-12-13-git-sha256-rehearsal): hard-coded hash lengths are exactly what breaks when an algorithm changes.

Findings in `test/`, `tests/`, `*_test.go`, `*.spec.ts`, `fixtures/` and `examples/` are tagged `context: test` and dropped one risk level. They still appear in the inventory, because test keys have a habit of reaching production.

## Probing like a client

Network scanning has to answer one question precisely: **would a modern client get a post-quantum key exchange from this server?**

**TLS.** The scanner sends its own ClientHello that lists only one group, `X25519MLKEM768` (code point `0x11EC`), in `supported_groups`, with an empty `key_share`. Under TLS 1.3 rules, a server that supports the group must answer with a HelloRetryRequest naming it. One that doesn't sends a `handshake_failure` alert. That gives a clean yes or no without completing a handshake or generating a 1,216-byte key share. The same probe, repeated with `SecP256r1MLKEM768` (`0x11EB`), `SecP384r1MLKEM1024` (`0x11ED`) and the classical groups, shows what each server accepts. A second probe offers the groups the way Chrome does, to see which one a real browser ends up with.

The certificate chain, protocol versions and cipher suites come from ordinary handshakes. Go's `crypto/tls` handles TLS 1.2 and 1.3; zcrypto handles TLS 1.0, 1.1 and the old ciphers that `crypto/tls` refuses.

**SSH.** Right after the version banners, before any authentication, an SSH server sends a `KEXINIT` message listing every key-exchange method, host key type and cipher it supports. The scanner reads that one packet and hangs up. `mlkem768x25519-sha256` is post-quantum (OpenSSH has made it the default since 10.0). `sntrup761x25519-sha512` is a hybrid too, but uses NTRU Prime rather than a NIST algorithm. `curve25519-sha256`, `ecdh-sha2-*` and `diffie-hellman-group*` are classical.

Network probes are rate-limited, only go to targets listed explicitly, and identify themselves in the TLS SNI and the SSH banner, so whoever watches the network can tell what they are.

## How a finding is scored

Each finding gets two independent labels.

**What a quantum computer does to it:**

| Status | Meaning | Examples |
|---|---|---|
| `vulnerable` | Broken by Shor's algorithm | RSA, ECDSA, ECDH, EdDSA, X25519, DH, DSA |
| `weakened` | Security roughly halved by Grover's algorithm; larger keys fix it | AES-128 |
| `resistant` | Classical primitive that stays strong | AES-256, ChaCha20, SHA-256 and up, SHA-3, HMAC |
| `pq-safe` | Post-quantum or hybrid | ML-KEM, ML-DSA, SLH-DSA, FN-DSA, LMS, XMSS, X25519MLKEM768 |

**Classical problems, which skip the queue:** MD5, SHA-1 signatures, DES, 3DES, RC4, RSA under 2048 bits, TLS 1.0 and 1.1, `ssh-rsa` (SHA-1) host key signatures, and any private key sitting unencrypted in a repository. These are rated `critical`, because they're exploitable now without any quantum computer.

Everything else is ranked by **how long the thing has to stay safe**, Mosca's inequality turned into a number:

```text
urgency  = min(1, (shelf_life + migration_years) / years_to_crqc)
exposure = 1.0 internet | 0.7 partner | 0.4 internal
score    = 100 × quantum_weight × urgency × exposure

quantum_weight = 1.0 vulnerable | 0.3 weakened | 0 resistant or pq-safe
```

The **shelf life** depends on what the cryptography protects:

- **Key exchange and encryption** protect confidentiality, so the clock is how long the data must stay secret. That's the harvest-now risk.
- **Signatures** protect authenticity, so the clock is how long the signature is trusted: a root CA's validity, or how long a device will verify firmware signed with that key. A forged signature only matters while something still accepts it.

Scores map to levels: 60 and up is `high`, 30 to 59 is `medium`, under 30 is `low`, and anything not vulnerable is `info`.

Two worked examples with the defaults above:

- The payments API's key exchange: data kept for 7 years, migration takes 3, planning assumption 10 years. Urgency is 1.0, exposure is internet (1.0), score **100 → high**.
- An internal metrics service with ECDHE: logs kept for a year. Urgency is 0.4, exposure 0.4, score **16 → low**.

Both use the same algorithm, but the scores are far apart. That difference is the point of the exercise.

## The inventory is a CBOM

The output follows [CycloneDX 1.6](https://cyclonedx.org/capabilities/cbom/). Each algorithm is one component. Certificates, keys and protocols are components that point at it, and every place it was seen is an occurrence.

```json
{
  "type": "cryptographic-asset",
  "bom-ref": "algo/rsa-2048",
  "name": "RSA-2048",
  "cryptoProperties": {
    "assetType": "algorithm",
    "algorithmProperties": {
      "primitive": "pke",
      "parameterSetIdentifier": "2048",
      "cryptoFunctions": ["keygen", "encrypt", "sign"],
      "classicalSecurityLevel": 112,
      "nistQuantumSecurityLevel": 0
    },
    "oid": "1.2.840.113549.1.1.1"
  },
  "evidence": {
    "occurrences": [
      { "location": "services/payouts/src/main/java/.../Signer.java", "line": 41 },
      { "location": "payments-api.example.com:443" }
    ]
  },
  "properties": [
    { "name": "pqc-inventory:quantum", "value": "vulnerable" },
    { "name": "pqc-inventory:risk", "value": "high" },
    { "name": "pqc-inventory:score", "value": "100" }
  ]
}
```

Using the standard format means the inventory can be opened in any tool that reads CycloneDX, CBOMkit's viewer included, and can be adjusted to the minimum CBOM elements that EO 14412 asks CISA and NIST to publish.

## Architecture

The CLI is phase 1. The same scanners later become collectors that feed a central inventory.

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

## The tool is a target too

An inventory like this is a map of every weak point in a company, so it's built to be dull to attack:

- **Fingerprints, never keys.** A private key found on disk is recorded as its type, size, path and public-key fingerprint. The key material itself is never read into the report or sent anywhere.
- **Read-only everywhere.** Cloud collectors use list and describe permissions only, and network probes never authenticate.
- **Local by default.** The CLI writes to a folder and calls nothing outside. The central service, in phase 2, keeps the inventory encrypted at rest, behind role-based access, with an audit log of who looked at what.
- **Only listed targets.** Nothing is discovered by sweeping IP ranges unless someone asks for it explicitly.

## What it can't see

Some things no scanner reaches: HSM firmware, smart cards, IoT and OT devices, payment terminals, and SaaS providers. For those, the scanner imports answers from a vendor questionnaire ("which key exchange do you use, and when will you ship ML-KEM?") into the same inventory. That way they're listed alongside everything else, marked `source: vendor`, and visible as unknowns rather than quietly missing.

## Roadmap

1. **CLI (next).** Code, dependency, file, TLS and SSH scanners. Classifier, scoring, CBOM, HTML and CSV report, CI exit codes. Tested against local servers on OpenSSL 3.0 and 3.5 and OpenSSH 9 and 10.
2. **Central inventory.** `pqc-inventory serve` with Postgres, ingest from CLI runs, correlation, owners from context files or a CMDB, a dashboard, and tickets to owners.
3. **Continuous.** A lightweight agent for hosts, cloud collectors, embedded OPA policies with deadlines, and trend tracking.
4. **Remediation helpers.** Config snippets for enabling hybrid TLS in nginx, HAProxy, Go, Java and Node, and certificate rotation plans.

## Code layout

```text
pqc-inventory/
├── cmd/pqc-inventory/          # CLI: scan, report, serve (phase 2)
├── internal/
│   ├── model/             # Finding, Asset, Algorithm
│   ├── classify/          # algorithm → quantum status, classical flags
│   ├── score/             # Mosca urgency, exposure, levels
│   ├── scanner/
│   │   ├── code/          # YAML rules, walker, test-context detection
│   │   ├── deps/
│   │   ├── files/         # PEM, DER, SSH, PKCS#12, JKS
│   │   ├── tls/           # ClientHello probes, chain, versions
│   │   └── ssh/           # banner + KEXINIT
│   ├── cbom/              # CycloneDX 1.6 writer
│   ├── policy/            # embedded rego
│   └── report/            # HTML, CSV
├── rules/                 # code rules (YAML)
└── policies/              # rego + default rule sets
```

Every collector implements one interface, so new ones plug in without touching the rest:

```go
type Scanner interface {
    Name() string
    Scan(ctx context.Context, target Target) ([]model.Finding, error)
}
```
