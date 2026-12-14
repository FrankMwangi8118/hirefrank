// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  // TODO: set this to your real domain before deploying (used for RSS + canonical URLs)
  site: 'https://example.com',
  markdown: {
    // Mermaid blocks are left as plain code and turned into diagrams in the browser
    syntaxHighlight: { type: 'shiki', excludeLangs: ['mermaid'] },
    shikiConfig: { theme: 'github-dark-dimmed' },
  },
});
