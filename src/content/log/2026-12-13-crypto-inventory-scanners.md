---
title: Crypto inventory scanners exist. None of them sees everything.
date: 2026-12-13T13:00:00Z
kind: note
summary: What discovery tools actually do, which open-source ones are worth starting with, and the places no scanner reaches.
areas: [security, devex]
system: pqc-inventory
---

Every post-quantum plan starts with "build a cryptographic inventory". I went looking for what that means in practice.

## What a discovery tool does

1. **Finds** cryptography. It reads source code for calls like `KeyPairGenerator.getInstance("RSA")`, walks file systems for certificates and keys, connects to servers to see what they negotiate, and asks cloud APIs what keys they hold.
2. **Identifies** each finding: algorithm, key size or curve, protocol, location, expiry.
3. **Labels** it: quantum-vulnerable (RSA, ECC, DH), weak today (SHA-1, RSA-1024, TLS 1.0), or fine (AES-256, ML-KEM, hybrid TLS).
4. **Reports** it, usually as a CBOM in CycloneDX format, plus a dashboard.
5. **Watches** for new findings over time, in the better ones.

It doesn't fix anything. It turns "we probably use RSA somewhere" into a list you can work through.

## Open source, by layer

| Layer | Tools |
|---|---|
| Source code | [CBOMkit](https://github.com/cbomkit) (IBM, now under the Linux Foundation's PQCA): Hyperion is a SonarQube plugin that writes a `cbom.json`, and there's a GitHub Action. Sonatype's CBOM CLI (free preview). Mondoo's `xgrep sbom --cbom`. |
| Containers and directories | CBOMkit-theia, written in Go, finds certificates, keys and library configs in images and folders. |
| TLS and SSH endpoints | [pqcscan](https://github.com/anvilsecure/pqcscan) from Anvil Secure checks which post-quantum algorithms servers support and writes JSON. testssl.sh, sslyze and nmap's `ssl-enum-ciphers` cover versions, ciphers and certificates. ssh-audit covers SSH. |
| One-off checks | `openssl s_client -connect host:443 -groups X25519MLKEM768` with OpenSSL 3.5 or later. |
| Cloud | Each provider's CLI can list KMS and Key Vault keys with their types. |

A reasonable free starter set is CBOMkit for code and containers, pqcscan and testssl.sh for endpoints, ssh-audit for SSH, and cloud CLI exports, all merged into one CycloneDX file. The merging is the part nobody gives you.

Commercial platforms (IBM Quantum Safe Explorer, Keyfactor, SandboxAQ AQtive Guard, QuSecure, AppViewX, CyberArk/Venafi, Entrust, DigiCert) combine all of these with dashboards and correlation. They're worth it at scale.

One warning: a lot of new "PQC scanner" packages have appeared on PyPI and GitHub in the last year. Some are a page of regexes. Running unvetted code against production to find your weak points is its own risk.

## Where no scanner reaches

- HSM firmware, smart cards, payment terminals
- IoT and OT devices
- Network appliances you can't log into
- SaaS providers and partners

Those need a questionnaire to the vendor, and the answers belong in the same inventory as everything else, marked as reported rather than observed. An inventory that leaves them out looks more complete than it is.

This is the gap [a post-quantum crypto inventory](/solutions/pqc-inventory) is meant to close: several collectors, one ranked inventory, and room for the things only a vendor can answer.
