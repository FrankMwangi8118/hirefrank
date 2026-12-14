---
title: "Document OCR: country detection, document type, then fields"
date: 2026-11-07
kind: note
summary: How the OCR service turns a photo of an ID into structured fields.
areas: [regtech]
system: intact-id
---

The OCR service is a FastAPI app around PaddleOCR. The auth server sends it a document image with an API key and secret, and gets back structured fields: name, date of birth, ID number, nationality and dates.

```mermaid
flowchart TB
  img[Validate the image] --> ocr[PaddleOCR: text, confidence, position]
  ocr --> country[Detect country: MRZ first, then ISO codes, nationality words, fuzzy keywords]
  country --> type[Classify: passport, national ID, driver's licence, residence permit]
  type --> extract[Pick the extractor for that document type]
  extract --> fields[MRZ fields, then labelled fields, then pattern fallbacks]
  fields --> out[Fields + overall confidence]
```

Each country's documents are described in a registry file, so adding a country is mostly configuration.
