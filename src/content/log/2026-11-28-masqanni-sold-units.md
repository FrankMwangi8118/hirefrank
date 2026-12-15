---
title: Appointments stop at sold units
date: 2026-11-28T15:00:00Z
kind: adr
summary: When a unit sells, control passes to the owner, and the developer's agency loses it automatically.
areas: [devex]
system: masqanni
---

**Status:** Accepted

## Context

A property company appoints an agency for a whole project to sell and manage it. Units then sell one by one. If the project-level appointment still reached sold units, the developer's agency would keep managing homes that belong to someone else, without the owner ever agreeing to it.

## Decision

- The **controller** of an object is the property company until a unit has an owner, and the owner after that.
- An appointment made on a project or block **stops at sold units**. For those, only an appointment the owner makes on the unit itself counts.
- Property-company staff keep only `UNIT_VIEW` and `PAYMENTS_VIEW` on a unit once it has an owner.
- An appointment carries a chosen subset of delegable actions and a repair-approval ceiling. The agency principal gets the grant, and an agent gets it only where the agency assigned them.

## Consequences

Ownership changes rights the moment it changes, with no clean-up job and no forgotten grants. Owners decide who manages their unit.
