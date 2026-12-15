---
title: "Hardening the switch: 13 issues found by reading the code, all fixed"
date: 2026-12-15T17:00:00Z
kind: note
summary: "A line-by-line review of the payment switch turned up gaps in screening, approvals, callbacks and resends. Every one is fixed and in production."
areas: [fintech, regtech]
system: remittance-switch
---

A full read-through of the switch, feature by feature and setting by setting, wrote down what the code actually does rather than what everyone assumed it did. Thirteen issues came out of it. All of them are now fixed and running in production.

| Area | What the code did | Now |
|---|---|---|
| Screening | Every payment passed. The real screening client existed but was never called | Payments are screened, and a hit holds the payment and alerts compliance |
| Limits | Daily and monthly limit rules were never called, and their pass/fail logic was inverted | Limits are enforced, with the logic corrected |
| Provider switch-off | The active flag and the setting status were loaded but ignored | Deactivating a provider stops payments to it |
| Callbacks | The callback's security value was a constant and never checked, and no permission was needed | Callbacks are verified, so a caller can't mark a payment paid |
| Ambiguous sends | A timeout or 5xx became `PROCESSING_FAILED`, which the status check skipped, so a resend could pay twice | An unclear outcome stays visible and is reconciled before anyone resends |
| Failover | A backup was only used if another backup followed it | Every backup in the list can be used, including a single one |
| Attachments | No permission check on reading or deleting files | Attachment APIs are permission-checked |
| Approvals | Nothing stopped one person approving their own request, or approving a request that was already decided | Approver ≠ requester, and only pending requests can be decided |
| Final statuses | A late callback could overwrite a completed payment | Final statuses only change through maker-checker |
| Statistics | Date filters converted millisecond timestamps to a type too small to hold them | Date filtering works |
| Secrets in logs | Client secrets were logged when fetching a screening token | Secrets stay out of logs |
| Default keys | A real-looking API key sat in the default config | Removed from the defaults |
| Status sync | Manual changes reached one downstream service but not the other | Both receive every change |

Most of these were invisible in testing because the happy path worked. A screener that approves everything passes every test that expects approval, and a backup that's only used when there's another backup works in every test with two of them. Reading the code with the question "what does this actually do?" found what the tests couldn't.
