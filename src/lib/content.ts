import { getCollection } from 'astro:content';
import { sortEntries } from './graph';

// Drafts show while you run `npm run dev`, never in the built site.
export async function getLog() {
  const all = await getCollection('log', ({ data }) => import.meta.env.DEV || !data.draft);
  return sortEntries(all);
}

export async function getSystems() {
  const all = await getCollection('systems');
  return all.sort((a, b) => a.data.order - b.data.order);
}

export function countByKind(entries: { data: { kind: string } }[]) {
  const n = (k: string) => entries.filter((e) => e.data.kind === k).length;
  const parts = [
    [n('rfc'), 'RFC', 'RFCs'],
    [n('adr'), 'decision', 'decisions'],
    [n('diagram'), 'diagram', 'diagrams'],
    [n('post') + n('note'), 'note', 'notes'],
  ] as const;
  return parts.filter(([c]) => c > 0).map(([c, one, many]) => `${c} ${c === 1 ? one : many}`).join(' · ');
}
