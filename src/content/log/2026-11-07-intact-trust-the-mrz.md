---
title: "OCR: trust the MRZ first, then labels, then patterns"
date: 2026-11-07T12:00:00Z
kind: adr
summary: Extract fields in order of how reliable their source is, and report a confidence for each.
areas: [regtech]
system: intact-id
---

**Status:** Accepted

## Context

ID documents vary by country and by issue year. OCR misreads characters, and a label like "Date of birth" might sit to the left of its value, above it, or be missing entirely. A single extraction approach gets some documents right and silently garbles others.

## Decision

Use the most reliable source first, and fall back in order:

- **Country detection**: the MRZ nationality field, then a standalone ISO-3 code on its own line, then nationality words (`CONGOLAISE` → `COD`), then fuzzy keyword scoring by trigram similarity.
- **Document type**: weighted signals. A `P<` MRZ strongly suggests a passport and a TD1 MRZ a national ID, country-specific keywords count more than global ones.
- **Fields**: MRZ fields first (confidence 0.95–0.98), then labelled fields (inline, forward or backward from the label, country-specific labels before global ones), then pattern and position heuristics.
- The overall confidence is the mean of the populated fields' confidences, so callers can send low-confidence documents to review.
- Each country's labels and document rules live in one YAML registry, not in code.

## Consequences

Documents with an MRZ are read almost perfectly, and documents without one still get the best available guess, marked as such. Adding a country is mostly a registry entry.
