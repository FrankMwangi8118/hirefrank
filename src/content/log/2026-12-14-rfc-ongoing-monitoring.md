---
title: "Ongoing monitoring: reassess customers before their risk goes stale"
date: 2026-12-14
kind: rfc
summary: Reassess on a schedule set by risk level, and straight away when a new screening hit appears.
areas: [regtech, fintech]
system: screening-and-cra
open: true
---

**Draft written from the service's roadmap. Edit before publishing.**

## Problem

A risk assessment is a snapshot. A customer rated LOW two years ago may be on a sanctions list today, and nothing in the service would notice.

## Proposal

- **Scheduled reassessment** by level: HIGH every 6 months, MEDIUM every 12, LOW every 24–36.
- **Event-driven reassessment** when a new screening hit appears for an existing customer.
- Each reassessment is a new, permanent assessment, so the history shows how a customer's risk changed and why.

## Open questions

- Should the schedule be part of each tenant's risk model, or a global setting?
- When a reassessment raises a customer's level, who is notified, and how fast?
- How do we keep reassessments for large tenants from hitting the screening engines all at once?

Tell me where this breaks.
