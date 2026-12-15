---
title: Remittance payment switch
summary: "The switch at the heart of a cross-border remittance platform. A routing layer picks a provider using partner, wallet and corridor rules, routing modes and live provider health. The switch then screens the payment, sends it, follows it to a final status through callbacks and polling, maps every provider error to a deliberate outcome, and lets operations correct payments under two-person approval."
areas: [fintech, regtech]
status: In production
private: true
order: 3.7
overview:
  problem: "A remittance platform pays out through many providers (global aggregators, banks and mobile-money operators), each with its own API, error vocabulary and failure modes. Providers go down. A payment that times out might have been paid. A payment stuck with a provider needs chasing. Operations need to fix the payments that go wrong, without anyone being able to move money alone."
  solution: "Split the job in two. A routing service owns partners, providers, corridors and provider health, and picks a provider plus ordered backups for each payment. A switch owns execution: ISO 20022 in and out, idempotent intake, background processing on actors, an explicit status machine, a data-driven table that decides what each provider error means (and can mark a provider unhealthy), polling for anything still in flight, and maker-checker for every manual change."
  today: "In production, carrying live cross-border payments. A code-reading review found 13 issues; all of them have been fixed and shipped."
stack:
  - name: Java 21, Spring Boot 3.5
    why: The switch service, its APIs and the scheduled jobs.
  - name: Akka actors
    why: Background processing. Intake answers at once; screening, quoting and sending run off the request thread.
  - name: PostgreSQL, Flyway
    why: Payments, per-provider settings, error mappings with history, callback logs, and a status history written by a database trigger.
  - name: ISO 20022 (pacs.008 / pacs.002)
    why: The payment and status messages at the boundary, in JSON or XML.
  - name: Keycloak, Redis
    why: Service-to-service and user tokens. Redis only caches access tokens.
  - name: WebSocket, S3
    why: A live transaction view for operations, and payment attachments forwarded to providers.
---

**Client work.** Company, provider and internal names are left out, as are internal configuration keys and endpoints. The design, the flows and the decisions are described as they are.

## The payment path, end to end

Four services share the work. Each owns one question.

| Service | Owns |
|---|---|
| Remittance service | Should this payment go through the switch at all? |
| Routing service | Partners, providers, corridors, channels, users, permissions, provider health. **Which provider, and which backups?** |
| Payment switch | **Execution**: screen, quote, send, track, map errors, correct |
| Provider adapters | Talking to one external provider each |

```mermaid
sequenceDiagram
  participant RS as Remittance service
  participant RT as Routing service
  participant SW as Switch
  participant PA as Provider adapter
  RS->>RS: Eligible for the switch?
  RS->>RT: Payment
  RT->>RT: Pick provider + ordered backups (rules, mode, health)
  RT->>SW: pacs.008 + provider + backups (+ hold reason)
  SW-->>RT: Accepted (RECEIVED)
  SW->>SW: Screening + limits (background)
  SW->>PA: Quote (if needed), then send with callback URL
  PA-->>SW: Accepted → IN_PROCESS
  alt provider calls back
    PA->>SW: Callback (verified, logged with hash)
  else no callback
    SW->>PA: Status query every 10 min (5 min to 2 days old)
  end
  SW->>SW: Map result → final status
  SW->>RT: Status (pacs.002, standard descriptions)
  SW->>RS: Final result
```

## Which payments go through the switch

The remittance service decides. A payment goes to the switch when its **profile type** is allowed, and either:

- it matches a **routing rule** of the form `country | payment method | network` and its profile is on the allowed list, or
- its route's provider is already set to the switch.

This lets the switch be rolled out corridor by corridor, and network by network, without touching the switch itself.

## Choosing a provider

The routing service picks the provider before the switch ever sees the payment. It tries four rules, from most specific to least:

1. **Partner + wallet**: this sending partner, paying into this wallet
2. **Wallet operator**: anyone paying into this operator
3. **Partner + country channel**: this partner, this country and channel
4. **Country channel**: anyone, this country and channel

When several rules match, the **strictest routing mode wins first**, then the order above. Each rule carries one of three modes:

| Mode | Meaning |
|---|---|
| `STRICT` | Only this provider. Never substituted, never failed over |
| `STRICT_WITH_FAILOVER` | This provider first, with an explicit ordered list of backups |
| `DYNAMIC` | The provider may change freely (the default) |

```mermaid
flowchart LR
  p[Payment] --> rules[Match rules,<br/>most specific first]
  rules --> pick[Strictest mode wins]
  pick --> mode{Mode}
  mode -->|STRICT| only[This provider]
  mode -->|failover / dynamic| health{Healthy?}
  health -->|yes| use[This provider]
  health -->|no| backup[Best healthy backup]
  only --> held{Channel held?}
  use --> held
  backup --> held
  held -->|yes| hold[ON_HOLD]
  held -->|no| send[To the switch<br/>+ ordered backups]
```

The payment reaches the switch carrying its chosen provider and the **ordered backup list**, so the switch can fail over without asking routing again. A channel can also be marked **held** (for a regulatory pause or a corridor issue, say), and payments on it arrive parked as `ON_HOLD`.

## Provider health is a feedback loop

Health isn't a dashboard someone watches. Provider errors change it, and it changes where new payments go.

```mermaid
flowchart LR
  err[Provider returns an error] --> map[Error mapping matches]
  map -->|action: health update| unhealthy[Routing marks provider unhealthy]
  unhealthy --> newp[New payments: swap to best healthy backup<br/>unless mode is STRICT]
  map -->|action: provider change| move[This payment moves to its next backup]
  map -->|action: raise alert| alert[Email / SMS to chosen groups]
```

- A mapping for, say, "provider unavailable" can carry the **health update** action. Routing then marks that provider unhealthy, and every new payment that would have gone there is routed to its best healthy backup. Strict routes are the exception: they wait for the provider rather than switch.
- The same mapping can carry **provider change**, which moves *this* payment to the next backup in its list, again only if its mode allows it.
- Health is exposed through the routing service's API, so operations can see it and set it by hand.

## Talking to a provider

Each provider is a **settings profile** in the switch's database, named exactly as the provider is named in routing:

| Setting | Use |
|---|---|
| Request URL | Where the payment is posted. Required |
| Active flag | Switching it off stops payments to the provider |
| Quote URL | If set, a quotation is requested first, unless the payment already carries one |
| Query URL | Status checks. If not set, it's derived from the request URL's host |

Settings are read **from the database every time they're needed**, with no cache. Changing a provider's endpoint takes effect on the next payment, without a restart. Values whose names look like secrets are masked in every API answer.

The send itself:

1. Load the provider's settings. If any are missing, the payment goes to `PROCESSING_FAILED` for a person to fix.
2. Request a quotation if the provider needs one.
3. Post the payment with the switch's **callback address**.
4. Read the answer: acceptance gives `IN_PROCESS`, and an error goes through the error mappings.
5. Forward any attachments (S3 or local storage) once the payment is `IN_PROCESS`, or on demand.

Adding a provider is configuration, not code: create it in routing with its channels and backup order, add its settings profile, add its error mappings, check that its adapter accepts the switch's token and can reach the callback address, then send a small payment and follow it in the change log.

## The status model

```mermaid
stateDiagram-v2
  [*] --> ON_HOLD: hold reason
  [*] --> RECEIVED
  ON_HOLD --> RECEIVED: release (maker-checker)
  RECEIVED --> AML_PENDING
  AML_PENDING --> AML_HELD: screening hit / limit
  AML_PENDING --> AML_PASSED
  AML_PASSED --> IN_PROCESS: provider accepted
  AML_PASSED --> PROCESSING_FAILED: error / missing settings
  IN_PROCESS --> COMPLETED: PAID
  IN_PROCESS --> FAILED: mapped failure
  IN_PROCESS --> PROCESSING_FAILED: unmapped error
  PROCESSING_FAILED --> IN_PROCESS: re-push / reprocess / provider change
  COMPLETED --> REVERSED: reverse (maker-checker)
```

| Group | Statuses | Meaning |
|---|---|---|
| Waiting for a person | `ON_HOLD`, `AML_HELD`, `RULE_HELD` | Held by routing, screening or a rule |
| With the provider | `IN_PROCESS`, `IN_PROGRESS` | Sent; waiting for a callback or a poll |
| Needs attention | `PROCESSING_FAILED`, `SUCCESS_INDETERMINATE` | Not final. Reported as pending, or outcome unclear |
| Final | `COMPLETED`, `FAILED`, `CANCELLED`, `REVERSED` | Only a maker-checker action changes these |

## Reading what providers say

**Callbacks.** Each provider calls back on a per-payment address. The callback is verified, then stored with its headers, body and a hash, and mapped:

| Provider says | Switch status |
|---|---|
| Paid | `COMPLETED` |
| In progress | `IN_PROCESS` |
| Failed | Whatever the error mapping says |
| Anything else | `PROCESSING_FAILED` |

**Error mappings.** Each mapping matches a provider error by code, or by message (`EXACT`, `CONTAINS`, `STARTS_WITH`, `ENDS_WITH`, `REGEX`), and gives a switch status, an error code and actions (alert, provider change, health update). Unmapped errors become `PROCESSING_FAILED`, so **only a mapping can mark a payment `FAILED`**. Mappings can be toggled, and every change is kept in history.

**Polling.** Every 10 minutes, payments still with a provider and between 5 minutes and 2 days old are queried, so a lost callback doesn't strand a payment. Scheduled jobs take a database lock, so with several replicas each job runs once.

**Reporting back.** Results go to the routing service as `pacs.002`, with internal messages replaced by standard descriptions, and to the remittance service. For finished payments, the switch also asks an FX rate service for the **USD value** and stores it, which makes cross-corridor reporting possible.

## Fixing payments, two people at a time

Every manual action is a request by one person and an approval by a **different** person, and only pending requests can be decided:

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

Before reprocessing or changing provider, the runbook says to confirm the first provider didn't pay, because the payment goes out as a new one. Every status change is written to a history table **by a database trigger**, so no code path can skip it.

## Configuration without a config server

There's no central configuration server. Configuration lives where it's used:

| Where | What | When it's read |
|---|---|---|
| Switch database | Provider settings, FX and screening credentials, test mode | On every use |
| Switch database | Error mappings | On every provider failure |
| Routing service | Chosen provider and backups (with the payment), users and permissions (over HTTP) | Per payment, or per request |
| Environment (Helm) | Databases, service URLs, secrets, alert recipients, feature switches | At startup |

Changes to routing data (partners, providers, channels, priorities) go through maker-checker in the routing service too. The bypass flag for that exists only in staging.

## Security

- Every API needs a Keycloak token, apart from health checks and API docs. Only the routing service's client may submit payments.
- For people, the switch asks the routing service about the user **on every request**. The user must be active, and their permissions come from there, so disabling someone takes effect immediately.
- Permissions are granular: viewing transactions, requesting an edit, approving an edit, and viewing, creating or editing settings are all separate.
- Provider callbacks are verified before they can change anything.

## Running it

- **Live view:** a WebSocket stream of transactions for the operations portal, with filtered reports, streaming exports, statistics and the full status history of any payment.
- **Alerts:** operations are emailed when three problem statuses land within five minutes for the same company and account group, and compliance when screening holds a payment.
- **Test mode:** a test flag plus a list of test accounts, each producing a fixed outcome (completed, failed, reversed, cancelled), so integrations can be exercised end to end without moving money.
