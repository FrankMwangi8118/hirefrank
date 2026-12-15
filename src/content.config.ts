import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { areaIds, kindIds } from './config/site';

// Every post, note, RFC, ADR, diagram, launch or dropped idea is one file in src/content/log.
const log = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/log' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    kind: z.enum(kindIds),
    summary: z.string(),
    areas: z.array(z.enum(areaIds)).default([]),
    // Which system this belongs to. Entries that share a system form one branch in the graph.
    system: z.string().optional(),
    // RFCs: still taking feedback? Shows the comment box and the "open for comment" marker.
    open: z.boolean().default(false),
    // Shows up in the Featured section on the home page.
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
  }),
});

// One file per project in src/content/systems. The file name is the id that log entries point to.
const systems = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/systems' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    areas: z.array(z.enum(areaIds)).default([]),
    stack: z.array(z.object({ name: z.string(), why: z.string().optional() })).default([]),
    status: z.string().optional(),
    // The high-level version, shown first on the page: three short answers anyone can follow.
    overview: z
      .object({
        problem: z.string(),
        solution: z.string(),
        today: z.string().optional(),
      })
      .optional(),
    // Public source code, if any. Leave out for private repos.
    repo: z.string().url().optional(),
    // Under NDA? Leave out client names in the text; this adds a small note on the page.
    private: z.boolean().default(false),
    featured: z.boolean().default(false),
    order: z.number().default(0),
  }),
});

export const collections = { log, systems };
