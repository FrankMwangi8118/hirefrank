---
title: Record fingerprints, never key material
date: 2026-12-15T12:00:00Z
kind: adr
summary: A private key found on disk becomes its type, size, path and public-key fingerprint. The key itself never enters the report.
areas: [security]
system: pqc-inventory
---

**Status:** Accepted. Built in phase 1 (December 2026). The data model has no field that could hold key material at all.

## Context

The scanner will find private keys: in repos, on servers, in container images, sometimes unencrypted. Its report is a map of every weak point in the organization, and it gets passed around, attached to tickets and uploaded to dashboards. If the report ever contained a key, the inventory tool would have become the leak.

The same certificate or key also shows up in many places, and correlating those sightings needs a stable identifier.

## Decision

- From any key or certificate, the scanner records the algorithm, size or curve, file path, permissions, whether it's encrypted, and the **SHA-256 fingerprint of the public key** (SubjectPublicKeyInfo).
- Private keys are parsed only far enough to derive the public key, in memory. The private bytes are never written, logged or sent.
- An unencrypted private key in a repository, or readable by everyone on a host, is its own `critical` finding.
- Collectors use read-only access everywhere: list and describe permissions in the cloud, and no authentication against TLS or SSH servers.
- The CLI makes no outbound calls apart from the probes it was asked to run.

## Not picked

- **Hashing the private key.** It's still derived from secret material, and it adds nothing the public fingerprint doesn't.
- **Recording only file paths.** That makes correlation impossible. The same key in four places would look like four problems.

## Consequences

Reports can be shared like any other security finding. The public-key fingerprint is what joins a key in a vault, the certificate on a load balancer and the same certificate in a repo into one asset. Encrypted keys whose type isn't visible from the PEM header stay "unknown algorithm". That's honest, and it's left for the owner to answer.
