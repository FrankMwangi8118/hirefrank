---
title: Intact ID
summary: An identity verification platform for KYC and KYB. Document capture and OCR, face matching and liveness, screening and risk scoring, a web console, and SDKs for apps.
areas: [regtech, devex, fintech]
order: 4
overview:
  problem: Regulated companies must verify who their customers are, people (KYC) and businesses (KYB), before serving them, and they need it to work inside their own web and mobile apps.
  solution: A platform that checks ID documents, matches the face to the photo, screens against watchlists and scores risk, with a console for reviewers and SDKs that drop into apps.
stack:
  - name: Spring Boot
    why: Auth server, billing and screening services.
  - name: Python, FastAPI, PaddleOCR
    why: Document OCR with country detection, document classification and MRZ parsing.
  - name: FastAPI, DeepFace, Redis
    why: Face verification against the ID photo, liveness and anti-spoofing.
  - name: React 19, Vite
    why: The console for verifications, manual review, workflows, billing and webhooks.
  - name: React Native SDK
    why: A drop-in hosted widget, or a headless client for teams that build their own screens.
---

## The flow

```mermaid
sequenceDiagram
  participant B as Your backend
  participant I as Intact ID
  participant A as Your app
  B->>I: Create a session (API key)
  I-->>B: Session token (15 min)
  B->>A: Session token
  A->>I: Capture documents + liveness
  I-->>B: Webhook with the final decision
```

The company's backend creates a short-lived session with its API key. The user is verified in the web widget or the mobile SDK. The final decision arrives at the backend by webhook, never trusted from the app.

## The parts

- **Document OCR** pulls name, date of birth, ID number, nationality and dates out of ID photos.
- **Face screening** compares a selfie with the ID photo, detects faces and checks liveness.
- **Screening & risk assessment** runs sanctions and PEP checks plus configurable risk scoring. See [Screening & customer risk assessment](/solutions/screening-and-cra).
- **Console** covers verifications, manual review, workflows, companies and applications, billing, analytics, webhooks and API keys.
- **SDKs**: a web widget and a React Native SDK.

## The details

**OCR pipeline.** Validate the image → PaddleOCR text with confidence and position → detect the country (MRZ first, then ISO codes, nationality words, fuzzy keywords) → classify the document (passport, national ID, driver's licence, residence permit) → run that document type's extractor (MRZ fields, then labelled fields, then pattern fallbacks) → return the fields with an overall confidence.

**Face service.** Models load once at start-up, results are cached in Redis, and requests are authenticated with API keys and rate-limited.

**Mobile SDK.** `IntactKycModal` / `IntactKycView` embed the hosted widget; `IntactKyc` is a headless client for the draft API (save details, upload photos, submit, wait, resume later). API keys never ship in the app.
