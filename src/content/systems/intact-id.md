---
title: Intact ID
summary: An identity verification platform for KYC and KYB. Document capture and OCR, face matching and liveness, screening and risk scoring, a web console, and SDKs for apps.
areas: [regtech, devex, fintech]
order: 4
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

Intact ID verifies people (KYC) and businesses (KYB) for regulated companies. A company's backend creates a short-lived session, the user is verified in the web widget or the mobile SDK, and the final decision arrives by webhook.

## The parts

- **Document OCR**: pulls name, date of birth, ID number, nationality and dates out of ID photos, with country detection and MRZ parsing.
- **Face screening**: compares a selfie with the ID photo, detects faces, and checks liveness.
- **Screening & risk assessment**: sanctions and PEP checks plus configurable risk scoring. See [Screening & customer risk assessment](/systems/screening-and-cra).
- **Console**: verifications, manual review, workflows, companies and applications, billing, analytics, webhooks and API keys.
- **SDKs**: a web widget and a React Native SDK.

## How an app verifies a user

```mermaid
sequenceDiagram
  participant B as Your backend
  participant I as Intact ID
  participant A as Your app
  B->>I: POST /api/v1/kyc/sessions (API key)
  I-->>B: sessionToken (15 min)
  B->>A: sessionToken
  A->>I: Capture documents + liveness
  I-->>B: Webhook with the final decision
```
