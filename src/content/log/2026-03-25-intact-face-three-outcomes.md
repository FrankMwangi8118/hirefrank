---
title: Face matching has three outcomes, not two
date: 2026-03-25T12:00:00Z
kind: adr
summary: A distance just over the threshold is a question for a person, not a rejection.
areas: [regtech]
system: intact-id
---

**Status:** Accepted

## Context

Face verification compares two embeddings and gets a distance. A single threshold turns that into yes or no, but distances cluster near the threshold for real reasons: an old ID photo, poor lighting, glasses. A hard cut-off rejects genuine customers and invites lowering the threshold, which lets impostors through.

## Decision

- Embeddings come from **ArcFace**, with **RetinaFace** for detection, both preloaded at start-up.
- The selfie is compared with the document photo by cosine distance, with three outcomes:
  - **MATCH**: at or under the threshold (ArcFace's default unless configured)
  - **MANUAL_REVIEW**: over the threshold but within a configurable review margin (0.10 by default)
  - **NO_MATCH**: clearly over
- Anti-spoofing runs on the selfie.

## Consequences

The threshold can stay strict, because borderline cases go to a person instead of being rejected outright. Reviewers see only the genuinely ambiguous cases, which keeps the review queue small.
