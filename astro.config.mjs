// @ts-check
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';

// Supabase keys can arrive under different names: our own PUBLIC_* ones, or the ones the
// Vercel ↔ Supabase integration creates (NEXT_PUBLIC_*, SUPABASE_*). Use whichever is set.
// Only the public URL and the anon/publishable key are read: never the service role key.
// The integration can also add a custom prefix (e.g. STORAGE_SUPABASE_URL), so names are
// matched by their ending: exact names first, then any prefixed variant.
const env = { ...loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), ''), ...process.env };
const pick = (...suffixes) => {
  for (const suffix of suffixes) {
    if (env[suffix]) return env[suffix];
    const prefixed = Object.keys(env).sort().find((k) => k.endsWith(`_${suffix}`) && env[k]);
    if (prefixed) return env[prefixed];
  }
  return '';
};

const supabaseUrl = pick('PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_URL');
const supabaseKey = pick(
  'PUBLIC_SUPABASE_ANON_KEY',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_ANON_KEY',
  'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  'SUPABASE_PUBLISHABLE_KEY',
);
// Safety net: this key ends up in the browser, so refuse anything that isn't a public key.
const jwtRole = (() => {
  try { return JSON.parse(Buffer.from(supabaseKey.split('.')[1], 'base64url').toString()).role; } catch { return undefined; }
})();
if (supabaseKey.startsWith('sb_secret_') || jwtRole === 'service_role') {
  throw new Error('Refusing to build: the Supabase key found is a secret/service key, not the public anon key.');
}

export default defineConfig({
  // Old addresses keep working.
  redirects: {
    '/systems': '/solutions',
    '/systems/[id]': '/solutions/[id]',
    '/notes': '/btw',
    '/solutions/agent-hip': '/solutions/countersign',
    '/solutions/halflife': '/solutions/pqc-inventory',
  },
  // TODO: set this to your real domain (used for RSS + canonical URLs)
  site: 'https://hirefrank.vercel.app',
  markdown: {
    // Mermaid blocks are left as plain code and turned into diagrams in the browser
    syntaxHighlight: { type: 'shiki', excludeLangs: ['mermaid'] },
    shikiConfig: { theme: 'github-dark-dimmed' },
  },
  vite: {
    define: {
      __SUPABASE_URL__: JSON.stringify(supabaseUrl),
      __SUPABASE_KEY__: JSON.stringify(supabaseKey),
    },
  },
});
