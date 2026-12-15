// Everything personal about the site lives here.
// Adding a new focus area = one new line in `areas`.

export const site = {
  name: 'Frank Mwangi',
  title: 'Frank Mwangi: systems, decisions and notes',
  description:
    'Francis (Frank) Mwangi: backend engineer for fintech, distributed systems and AI-driven compliance. Systems, architecture decisions and notes.',
  headline: 'I build systems, and I write down why.',
  intro:
    "A working log of what I've shipped, what's half-built, and what I'm still arguing with myself about: architecture decisions, diagrams, proposals and rough notes, in the order they happened.",
  now: 'Working out where an agent should stop and ask a person.',
  links: {
    github: 'https://github.com/FrankMwangi8118',
    email: 'mailto:frankmwangi8118@gmail.com',
  },
};

export const areas = [
  { id: 'agents', name: 'Agents', label: 'Agents', blurb: 'with a human in the loop' },
  { id: 'regtech', name: 'Regulatory tech', label: 'Regtech', blurb: 'compliance as code' },
  { id: 'devex', name: 'Developer experience', label: 'DevEx', blurb: 'tools people want to use' },
  { id: 'ai-skills', name: 'AI skills', label: 'AI skills', blurb: 'teaching models the job' },
  { id: 'fintech', name: 'Fintech', label: 'Fintech', blurb: 'money, moved correctly' },
] as const;

export type AreaId = (typeof areas)[number]['id'];
export const areaIds = areas.map((a) => a.id) as [AreaId, ...AreaId[]];
export const areaLabel = (id: string) => areas.find((a) => a.id === id)?.label ?? id;

// How each kind of entry is labelled and coloured in the log.
export const kinds = {
  note: { label: 'Note', color: '#8A918D' },
  rfc: { label: 'RFC', color: '#7DB7FF' },
  adr: { label: 'ADR', color: '#C9A0FF' },
  diagram: { label: 'Diagram', color: '#6FD6C0' },
  post: { label: 'Post', color: '#E8EAE6' },
  shipped: { label: 'Shipped', color: 'var(--accent)' },
  dropped: { label: 'Dropped', color: '#7C837F' },
} as const;

export type Kind = keyof typeof kinds;
export const kindIds = Object.keys(kinds) as [Kind, ...Kind[]];

// The menu. Blog only shows once there is at least one post (kind: post).
export const nav = [
  { href: '/', label: 'Home' },
  { href: '/blog', label: 'Blog' },
  { href: '/solutions', label: 'Solutions' },
  { href: '/btw', label: 'BTW' },
  { href: '/about', label: 'About' },
];
