---
title: One static Go binary, nothing to install
date: 2026-12-15T10:00:00Z
kind: adr
summary: The scanner has to run on servers nobody wants to install a runtime on, so it ships as one file per OS.
areas: [security, devex]
system: pqc-inventory
---

**Status:** Accepted. Built in phase 1 (December 2026). One part changed: legacy TLS is probed with the scanner's own ClientHello instead of zcrypto (ADR 0009 in the repo), so the binary has five direct dependencies and no legacy TLS library.

## Context

A crypto inventory has to run in awkward places: production hosts, jump boxes, CI runners, container images, and air-gapped networks in banks. Asking a platform team to install Python, a JVM or Node on a production server so a security tool can read its certificates is a conversation that usually ends with "no".

The tool also does a lot of network work in parallel (thousands of TLS and SSH probes), and much of what it parses is X.509, PEM and TLS.

## Decision

- Write the scanner in Go and ship one statically linked binary per OS and architecture, with `CGO_ENABLED=0`.
- Use the standard library wherever it covers the job: `crypto/x509`, `encoding/pem`, `crypto/tls` (which speaks `X25519MLKEM768` from Go 1.24), `crypto/mlkem`, `golang.org/x/crypto/ssh` for SSH key parsing.
- ~~Use `zcrypto` only for legacy TLS that `crypto/tls` refuses on purpose.~~ Replaced by a hand-built ClientHello (ADR 0009).
- Rules and policies are embedded in the binary, and can be overridden by files at runtime.

## Not picked

- **Python.** It's the quickest to prototype, and the `cryptography` package is excellent. But it needs a runtime and dependencies on every host.
- **Java.** It's my strongest language and has BouncyCastle. But a JVM on every host is heavier still, and startup time hurts short CI scans.
- **Rust.** It would also give a single binary, but Go's TLS, X.509 and concurrency in the standard library get to a working scanner faster.

## Consequences

Deployment is copying a file, and the same binary works as a CLI, a CI step and later an agent. Concurrency is plain goroutines. The cost is that precise parsing of Java, Python and JavaScript source isn't available in pure Go, so code scanning starts with regex rules. Tree-sitter would need cgo and break the static build (an open question in the RFC).
