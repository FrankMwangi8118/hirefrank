---
title: The inventory is CycloneDX 1.6, not a format of my own
date: 2026-12-15T11:00:00Z
kind: adr
summary: Findings are written as a standard CBOM so other tools, auditors and future regulations can read them.
areas: [security, regtech]
system: pqc-inventory
---

**Status:** Accepted. Built in phase 1 (December 2026).

## Context

An inventory is only useful if other people and tools can read it: auditors, a vendor's platform, a dashboard, the next scanner. US Executive Order 14412 already asks CISA and NIST to publish minimum elements for a CBOM, so a standard format is coming either way. IBM's CBOM model was merged into CycloneDX 1.6, and CBOMkit, Sonatype and others already produce it.

## Decision

- The primary output is a CycloneDX 1.6 BOM, written with the official `cyclonedx-go` library.
- Each algorithm is one `cryptographic-asset` component with `assetType: algorithm`, carrying `primitive`, `parameterSetIdentifier`, `curve`, `classicalSecurityLevel` and `nistQuantumSecurityLevel`.
- Certificates, keys and protocols are their own components and point at algorithm components by `bom-ref`. Every place something was seen is an entry in `evidence.occurrences`.
- Scanner-specific results (quantum status, risk, score, owner) go in `properties` under the `pqc-inventory:` prefix, so a tool that doesn't know the scanner still reads a valid CBOM.
- The internal model mirrors the CBOM closely, so there's no lossy conversion at the end.

## Not picked

- **My own JSON.** It would be simpler to write, but nobody else could read it, and I'd end up writing a converter anyway.
- **SPDX.** It's good for licences and packages, but its cryptography support is less developed.

## Consequences

The scanner's output can go straight into CBOMkit's viewer or any CycloneDX-aware tool, and can be merged with CBOMs from other scanners. When the EO 14412 minimum elements are published, adjusting to them should be a mapping change, not a rewrite. The cost is living with the spec's structure, which is more nested than a flat list of findings. The CSV export is the flat view for people who want a spreadsheet.
