---
title: 360view
summary: "A 360° virtual tour engine: upload equirectangular panoramas, and it tiles them into multi-resolution WebP pyramids with libvips, serves them from Cloudflare R2 with immutable caching, and links scenes with floor arrows that walk you from room to room."
areas: [devex]
status: In progress
order: 5.5
overview:
  problem: "A walkthrough of a property is a set of 360° photos, each tens of megapixels. Shipping the full image to a phone is slow, re-processing a scene must never show viewers a half-written result, and linking rooms by hand gets tedious fast."
  solution: "Upload a panorama and a background worker turns it into a small preview plus 512 px tiles at two resolutions, published under a new versioned folder. The viewer loads the preview first and streams only the tiles in view. Arrows between scenes are created in pairs, so walking back is automatic."
  today: "A Spring Boot port of an earlier Node prototype. Upload, tiling, R2 publishing, the viewer and the arrow editor work. A depth model and a 3D walk mode are parked for later."
stack:
  - name: Java 26, Spring Boot 4.1
    why: "The REST API and the tiling worker, which can run in the same process or separately (`WORKER_ENABLED=false` gives an API-only instance)."
  - name: Postgres (JdbcClient, Flyway)
    why: Spaces, scenes, hotspots, and the job queue itself. No message broker.
  - name: libvips
    why: Resizing and Deep Zoom tiling of very large images in streaming fashion, without loading whole panoramas into the JVM heap.
  - name: Cloudflare R2 (AWS SDK v2)
    why: Public media behind a CDN, every object written with `Cache-Control public, max-age=31536000, immutable`.
  - name: Virtual threads
    why: Uploads of hundreds of tiles in parallel, with a semaphore capping concurrency at 16.
  - name: Photo Sphere Viewer
    why: The viewer, with the equirectangular-tiles adapter, markers for the arrows, and autorotate.
---

## From upload to viewer

```mermaid
flowchart LR
  up[Upload panorama] --> orig[(Original: private store)]
  up --> q[(job table)]
  w[Worker] -->|FOR UPDATE SKIP LOCKED| q
  w --> chk{2:1 ratio?}
  chk -->|no| fail[Scene failed, no retry]
  chk -->|yes| prev[preview.webp 2048x1024]
  chk --> low[low: 2048 wide, 512 px tiles]
  chk --> med[medium: 4096 wide, if the source is big enough]
  prev --> r2[(R2: spaces/.../v n+1/)]
  low --> r2
  med --> r2
  r2 --> ready[Point scene at v n+1]
  ready --> view[Viewer: preview first, then tiles in view]
```

## Tiling

The `Tiler` treats every upload as an equirectangular panorama and checks the 2:1 aspect ratio first (±0.02). A photo that isn't a 360 fails immediately and isn't retried, because bad input won't get better.

- **Preview.** A 2048×1024 WebP that the viewer shows first. It already looks sharp at the default wide field of view.
- **Tiers.** `low` (2048 wide) always exists. `medium` (4096 wide) is only produced when the source is at least 65% of that width, so the engine never ships tiers that are mostly invented pixels. Widths are 512 × a power of two, because the viewer needs power-of-two columns and rows.
- **Tiles.** `vips dzsave` with the Google layout, 512 px tiles, no overlap and a single level per tier, then renamed from `{level}/{row}/{col}` to the viewer's `{col}_{row}.webp`.
- **Encoding.** WebP at quality 60, effort 5, with metadata stripped. That's about 40% smaller than quality 80 and hard to tell apart at viewing size. The extra CPU is spent once, at processing time, to save bytes on every view.
- **Why stop at 4096?** At a ~120° field of view that's plenty, and it's roughly 4× fewer tiles per view than 8192.

## The queue is a table

Jobs live in Postgres. A worker claims the oldest queued job in one statement:

```sql
update job set status = 'running', attempts = attempts + 1, updated_at = now()
where id = (select id from job where status = 'queued'
            order by id for update skip locked limit 1)
returning id, scene_id, attempts;
```

`SKIP LOCKED` means any number of workers, whether threads or separate processes, can drain the same queue without ever claiming the same job. A partial index on queued jobs keeps the claim cheap. A failed job goes back to `queued` until it reaches the attempt limit (3). A once-a-minute sweep requeues any job left `running` for over 10 minutes, so a worker that died mid-job doesn't strand its scene.

## Never overwrite published media

Every processing run writes to a **new version folder**, `spaces/{space}/scenes/{scene}/v{n+1}/`, and only after every tile has uploaded does it point the scene at that version. So:

- Files can be cached forever (`max-age=31536000, immutable`), and re-processing needs no CDN purge, because nothing at an old URL ever changes.
- Viewers never see a half-written scene. They're on `v{n}` until `v{n+1}` is complete.
- Re-processing a scene that's already live doesn't take it offline: it stays on its current version, and if the new run fails for good, the old version keeps serving.

Originals stay in a private store and never touch the public bucket.

## Floor arrows that come in pairs

Scenes are linked by `nav` hotspots drawn as floor arrows, positioned by yaw and pitch in the source scene. Creating an arrow from A to B also creates the arrow back from B to A, placed 180° from the direction you'll be facing when you arrive. That makes a hallway one click per step. Each arrow can set its **arrive yaw** (which way you face on landing), and moving it re-aims its return arrow, but only while that return arrow is still auto-placed. Once someone positions it by hand, it keeps its own position.
