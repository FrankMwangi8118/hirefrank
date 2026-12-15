---
title: Floor arrows come in pairs
date: 2026-11-18T13:00:00Z
kind: adr
summary: Linking A to B also links B back to A, aimed the way you came, so a hallway is one click per step.
areas: [devex]
system: 360view
---

**Status:** Accepted

## Context

A tour is a graph of scenes connected by arrows on the floor. Authors almost always want to walk back the way they came, but placing every return arrow by hand doubles the work and leaves dead ends whenever one is forgotten.

## Decision

- Creating an arrow from A to B (at a yaw and pitch in A) also creates the arrow from B to A by default. The return arrow is placed 180° from the way you face on arrival, so it's behind you, exactly where you'd turn to go back.
- Each arrow can set an **arrive yaw**: which way you face when you land in the target. Changing it re-aims the paired return arrow.
- The return arrow is marked **auto-placed**. It follows its pair only until someone moves it by hand, and from then on it keeps its own position.
- Arrows can only link scenes in the same space, and never a scene to itself.

## Consequences

Building a walkable tour takes half the clicks, and there are no one-way dead ends by accident. Manual adjustments are never overwritten by the automation.
