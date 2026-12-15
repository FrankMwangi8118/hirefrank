---
title: Remittance payment switch
summary: "The switch at the heart of a cross-border remittance platform. It takes an ISO 20022 payment that routing has already assigned to a provider, screens it, sends it, follows it to a final status through callbacks and polling, maps every provider error to a deliberate outcome, and lets operations correct payments under two-person approval."
areas: [fintech, regtech]
status: In production
private: true
order: 3.7
overview:
  problem: "A remittance platform pays out through many providers (global aggregators, banks and mobile-money operators), each with its own API, error vocabulary and failure modes. A payment that times out might have been paid. A payment stuck with a provider needs chasing. Operations need to fix the payments that go wrong, without anyone being able to move money alone."
  solution: "One switch between the platform and every provider: ISO 20022 in and out, idempotent intake, background processing on actors, an explicit status machine, a data-driven table that decides what each provider error means, status polling for anything still in flight, and maker-checker for every manual change."
  today: "In production, carrying live cross-border payments. A code-reading review found 13 issues; all of them have been fixed and shipped."
stack:
  - name: Java 21, Spring Boot 3.5
    why: The switch service, its APIs and the scheduled jobs.
  - name: Akka actors
    why: Background processing. Intake answers at once, and each payment is screened, quoted and sent off the request thread.
  - name: PostgreSQL, Flyway
    why: Payments, settings, error mappings, callback logs and a trigger-written status history.
  - name: ISO 20022 (pacs.008 / pacs.002)
    why: The payment and status messages at the boundary, in JSON or XML.
  - name: Keycloak, Redis
    why: Service and user tokens; Redis only caches access tokens.
  - name: WebSocket, S3
    why: Live transaction view for operations, and payment attachments sent to providers.
---

**Client work.** Company, provider and internal names are left out, as are internal configuration and endpoints. The design and the decisions are described as they are.

## Where it sits

```mermaid
flowchart LR
  R[Remittance service<br/>decides what goes<br/>through the switch] --> G[Routing service<br/>partners, providers,<br/>health, backups]
  G -->|pacs.008 + provider<br/>+ backups + hold flag| S[Payment switch]
  S --> P1[Provider adapter A]
  S --> P2[Provider adapter B]
  S --> P3[...]
  P1 -.->|callback| S
  S -->|status| G
  S -->|final result| R
```

Routing picks the provider before the switch sees the payment. It tries, in order, partner and wallet, wallet operator, partner and country channel, then country channel, and a stricter routing mode beats a looser one. The payment arrives at the switch with its chosen provider, an ordered list of backups and, if the channel is held, a hold reason.

## A payment's life

```mermaid
stateDiagram-v2
  [*] --> ON_HOLD: hold flag
  [*] --> RECEIVED
  ON_HOLD --> RECEIVED: released (maker-checker)
  RECEIVED --> AML_PENDING
  AML_PENDING --> AML_HELD: screening or limits
  AML_PENDING --> AML_PASSED
  AML_PASSED --> IN_PROCESS: provider accepted
  AML_PASSED --> PROCESSING_FAILED: error or no settings
  IN_PROCESS --> COMPLETED: paid
  IN_PROCESS --> FAILED: mapped failure
  IN_PROCESS --> PROCESSING_FAILED: unmapped error
  COMPLETED --> REVERSED: reversal (maker-checker)
  COMPLETED --> [*]
  FAILED --> [*]
```

1. **Intake.** A `pacs.008` comes in from the routing service, the only client allowed to send one. A repeated transaction id returns the stored payment and is never sent again. Otherwise the payment is saved as `RECEIVED`, the caller gets an answer immediately, and the work moves to the background.
2. **Screening and limits.** The payment is screened for sanctions and checked against daily and monthly count and amount limits. A hit parks it as `AML_HELD` and emails compliance.
3. **Settings.** The provider's endpoints are loaded from the database at the moment they're needed, so a change applies to the next payment without a restart. Secrets are masked in every API answer.
4. **Quote, then send.** If the provider needs a quotation and the payment doesn't carry one, it's requested first. Then the payment is posted with the switch's callback address.
5. **Follow it.** A provider's callback moves the payment on, and every callback is stored with its headers, body and hash. Anything still in flight between 5 minutes and 2 days old is polled every 10 minutes.
6. **Report.** Results go back to the routing and remittance services, with internal messages swapped for standard descriptions, and the USD value is recorded for finished payments.

## Errors are data

Every provider fails in its own words. A mapping table links each provider error, matched by code or by message (`EXACT`, `CONTAINS`, `STARTS_WITH`, `ENDS_WITH`, `REGEX`), to a switch status, an error code and optional actions:

| Action | Effect |
|---|---|
| Raise alert | Email or SMS to chosen groups in the sending company |
| Provider change | Move the payment to the next backup, unless routing is strict |
| Provider health update | Mark the provider unhealthy, so routing steers new payments away |

An error nobody has mapped becomes `PROCESSING_FAILED` for a person to review. **A provider result only marks a payment `FAILED` when a mapping says so.** Mappings can be toggled, and every change to one is kept in its history.

## Fixing payments, two people at a time

Operations can act on payments that need a human, and every action needs one person to request it and a **different** person to approve it:

| Action | From | Result |
|---|---|---|
| Release | `ON_HOLD` | Back to `RECEIVED`, processing starts |
| Re-push | `PROCESSING_FAILED` | Sent again with the **same** instruction id |
| Reprocess | failed or held | Sent again with a **new** instruction id (`…R1`, `…R2`) |
| Provider change | `PROCESSING_FAILED` | Sent to a chosen provider |
| AML approve | held | Sent to the provider |
| Complete | failed, indeterminate, held | `COMPLETED`, with a payment reference |
| Cancel | failed, indeterminate, held, or still in screening | `CANCELLED`, with a reason code |
| Reverse | `COMPLETED`, indeterminate | `REVERSED`, with a reason and a fee refund option (full or principal only) |

Each action is only offered from the statuses where it's safe, and every status change lands in a history table written by a database trigger, not by application code.

## Running it

- **Live view.** A WebSocket stream of transactions for the operations portal, plus filtered reports, statistics and a full status history per payment.
- **Problem alerts.** Operations get an email when three problem statuses land within five minutes for the same company and account group.
- **One instance per job.** Scheduled jobs (status polling, alerts) take a database lock, so running several replicas never runs a job twice.
- **Adding a provider** is data, not code: create it in routing, add its settings under a profile with the same name, add its error mappings, then send a small payment and follow it in the change log.
