---
title: Never overwrite published media
date: 2026-11-18T11:00:00Z
kind: adr
summary: Each processing run writes a new version folder, so files can be cached forever and viewers never see half a scene.
areas: [devex]
system: 360view
---

**Status:** Accepted

## Context

Tiles are served from Cloudflare R2 behind a CDN. Re-processing a scene, for a better source photo or a new tiling setting, would normally mean overwriting hundreds of files, then purging the CDN, during which viewers see a mix of old and new tiles.

## Decision

- Media lives under `spaces/{space}/scenes/{scene}/v{n}/`. A processing run writes everything to `v{n+1}`, uploading tiles in parallel on virtual threads (16 at a time).
- Only when every file has uploaded does the scene's `media_version` move to `n+1`, in one update.
- Every object is written with `Cache-Control: public, max-age=31536000, immutable`.
- A scene that's already live stays on its current version while it's being re-processed, and keeps it if the new run fails.

## Consequences

There are no CDN purges and no half-written scenes, and browsers never revalidate a tile. Old versions take up storage until they're cleaned up, which is cheap compared with serving stale or broken tiles.
