---
title: "Face screening: is the selfie the person on the ID?"
date: 2026-03-25
kind: note
summary: Face verification, detection, liveness and embeddings behind one API.
areas: [regtech]
system: intact-id
---

The face screening service is a FastAPI app around DeepFace. It compares a selfie with the ID photo, detects and counts faces, runs an anti-spoofing liveness check, and produces face embeddings.

Models are loaded once at start-up, results are cached in Redis, and requests are authenticated with API keys and rate-limited.
