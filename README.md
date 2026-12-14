# Personal log site

A portfolio, blog and engineering notebook in one. Every note, proposal (RFC), decision (ADR), diagram, launch and dropped idea is one Markdown file. The home page draws them as a branch graph, so visitors can see how an idea grew into a system or got dropped.

Built with Astro and deployed on Vercel as a static site. Comments on RFCs use Supabase.

## Run it

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # outputs to dist/
```

## Make it yours

1. **`src/config/site.ts`**: your name, headline, intro, "Now" line, links, and your focus areas. Adding an area is one line.
2. **`src/pages/about.astro`**: your bio.
3. **`astro.config.mjs`**: set `site` to your real domain.
4. Replace the sample files in `src/content/` (each one starts with "Sample content").

## Writing

### A log entry: `src/content/log/2026-12-20-my-entry.md`

```yaml
---
title: KYC rules as data, not code
date: 2026-12-09
kind: adr            # note | rfc | adr | diagram | post | shipped | dropped
summary: One line shown in the log and in search.
areas: [regtech]     # ids from src/config/site.ts
system: compliance-engine   # optional: puts this entry on that system's branch
open: true           # RFCs only: shows "open for comment" and the comment box
featured: true       # optional: shows it in Featured on the home page
draft: true          # optional: visible in `npm run dev` only
---
```

The file name becomes the URL: `/log/2026-12-20-my-entry`.

### A system: `src/content/systems/compliance-engine.md`

```yaml
---
title: Compliance engine
summary: One or two sentences for the card.
areas: [regtech, fintech]
status: Live         # free text: Live, In design, Retired…
featured: true
order: 1             # order on the home page and /systems
private: false       # true adds a "client work" note
stack:
  - name: Postgres
    why: An audit log you can lose is not an audit log.
---
```

The file name (`compliance-engine`) is the id that log entries point to with `system:`.

### Diagrams

Write Mermaid in a fenced code block. It turns into a diagram in the browser:

````md
```mermaid
flowchart LR
  a[Agent] --> g[Approval gate] --> s[System]
```
````

### How the graph works

- Entries without `system` sit on the main line.
- Entries that share a `system` form a branch, starting at the oldest one.
- A `shipped` entry merges the branch back into main.
- A `dropped` entry ends the branch with an ✕.
- Otherwise the branch stays open.

Dates like "3d ago" are worked out when the site is built. Anything older than a week shows as a date.

## Comments (Supabase)

Comments appear on RFC pages. Anyone can read them, and people sign in with GitHub to post.

1. Create a project at supabase.com.
2. **SQL Editor** → paste `supabase/comments.sql` → Run.
3. **Authentication → Sign In / Providers → GitHub**: turn it on. Create a GitHub OAuth app (GitHub → Settings → Developer settings → OAuth Apps) with the callback URL that Supabase shows you.
4. **Authentication → URL Configuration**: add your site's URL (and `http://localhost:4321` for testing) to the redirect URLs.
5. Copy **Project URL** and the **anon public key** (Project Settings → API) into `.env` (see `.env.example`) and into your host's environment variables.

Without these two values the site still builds, and the comment box shows a short note instead.

## Deploy (Vercel)

1. Push this folder to a GitHub repo.
2. In Vercel: **Add New → Project**, import the repo. Vercel detects Astro; keep the defaults (build `npm run build`, output `dist`).
3. **Supabase keys**: if Supabase is connected through Vercel's integration, nothing to do. The build reads `NEXT_PUBLIC_SUPABASE_URL` / `SUPABASE_URL` and the anon or publishable key automatically. Otherwise add `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_ANON_KEY`. Redeploy after any change, because the keys are read at build time.
4. **Settings → Domains**: add your domain, then set the same domain as `site` in `astro.config.mjs`.
5. In Supabase, add your Vercel URL (and any custom domain) to the allowed redirect URLs so GitHub sign-in returns to the right place.

Every push to `main` redeploys, and every pull request gets its own preview URL. A redeploy also refreshes the "Today / 3d ago" labels; if you post rarely, a Vercel deploy hook on a daily cron keeps them fresh.

## Layout

```
src/
  config/site.ts         name, areas, kinds, menu
  content/log/           every entry
  content/systems/       one file per project
  content.config.ts      the fields each file can have
  lib/graph.ts           turns entries into the branch graph
  components/            LogList, GraphCell, Card, Comments
  pages/                 home, systems, log entries, areas, decisions, proposals, notes, about, rss, search
supabase/comments.sql    database setup for comments
```
