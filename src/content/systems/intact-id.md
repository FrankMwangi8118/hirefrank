---
title: Intact ID
summary: An identity verification platform for KYC and KYB. It reads ID documents with OCR, matches the selfie to the document photo, checks liveness, screens against watchlists and scores risk, with a reviewer console and SDKs that drop into web and mobile apps.
areas: [regtech, devex, fintech]
order: 4
overview:
  problem: Regulated companies must verify who their customers are, people (KYC) and businesses (KYB), before serving them, and they need that inside their own onboarding flows, on web and mobile, with a human reviewer for the cases a machine can't settle.
  solution: A set of services behind one session API. Document OCR, face matching and liveness, and screening and risk scoring each run as their own service, with a console for review, workflows and billing, and SDKs that render the capture flow or expose it headless.
stack:
  - name: Spring Boot
    why: The auth server (the API the console and SDKs talk to), billing, and the screening and risk service.
  - name: Python, FastAPI, PaddleOCR
    why: Document OCR with country detection, document classification, MRZ parsing and per-country field extraction.
  - name: FastAPI, DeepFace (ArcFace + RetinaFace), Redis
    why: Selfie-to-document matching by embedding distance, face detection and anti-spoofing, with cached results.
  - name: React 19, Vite
    why: The console for verifications, manual review, workflows, companies, billing, analytics, webhooks and API keys.
  - name: React Native SDK (TypeScript)
    why: The hosted widget in a WebView, or a headless client for teams that build native capture screens.
---

## A verification, end to end

```mermaid
sequenceDiagram
  participant B as Your backend
  participant I as Intact ID
  participant A as Your app
  participant O as OCR service
  participant F as Face service
  B->>I: POST /api/v1/kyc/sessions (API key + secret)
  I-->>B: sessionToken (15 min, one user)
  B->>A: sessionToken
  A->>I: Document photos + selfie / head-turn
  I->>O: Extract fields
  I->>F: Match selfie to document, liveness
  I-->>B: Webhook with the decision
```

The company's backend creates a session with its API key, scoped to one user through `externalReference` and either a workflow or a tier (`tier1`–`tier3`). The app only ever holds the short-lived session token. Whatever the app reports is treated as a hint for the UI: the real decision reaches the backend by webhook, or by `GET /api/v1/kyc/verify/{id}`.

## Reading documents

The OCR service is FastAPI around PaddleOCR, and it turns one photo into structured fields in a fixed pipeline:

1. Validate the upload (type, size, not empty), then run PaddleOCR with angle classification, off the event loop.
2. **Detect the country**, strongest signal first: the MRZ nationality field, then a standalone ISO-3 code, then nationality words (`CONGOLAISE` → `COD`), and finally fuzzy keyword scoring by trigram similarity.
3. **Classify the document** by weighted signals: an MRZ starting `P<` points to a passport, a TD1 MRZ to a national ID, and country-specific keywords score higher than global ones.
4. Run that document type's **extractor**. MRZ fields come first (the most reliable), then labelled fields read inline, forwards or backwards from their label, then pattern and position fallbacks.
5. Return the fields with an overall confidence (the mean of the populated fields).

Each country's labels and document rules live in one registry file, so supporting a new country is mostly configuration.

## Matching faces

The face service is FastAPI around DeepFace, with **ArcFace** embeddings and the **RetinaFace** detector preloaded at start-up. It compares the selfie with the photo on the document by the cosine distance between their embeddings, and gives one of three answers:

- **MATCH**: the distance is at or under the threshold (ArcFace's default unless configured).
- **MANUAL_REVIEW**: just over the threshold, within a review margin. That's close enough for a person to look at rather than a hard no.
- **NO_MATCH**: clearly over.

Anti-spoofing runs on the selfie as well. Results are cached in Redis, and requests are authenticated with API keys and rate-limited.

## Screening and risk

Sanctions, PEP and debarment screening plus configurable risk scoring run in their own service. See [Screening & customer risk assessment](/solutions/screening-and-cra).

## Integrating it

The React Native SDK gives two ways in, on the same session and draft API as the web widget:

- **`IntactKycModal` / `IntactKycView`** embed the hosted widget: document capture with quality checks, head-turn liveness, business details and the result screen.
- **`IntactKyc`** is a headless client. You save details, upload photos, submit, wait for the decision, and can resume later. It's for teams building their own capture screens, for example with `react-native-vision-camera`.
