// Everything personal about the site lives here.
// Adding a new focus area = one new line in `areas`.

export const site = {
  name: 'Frank Mwangi',
  // Shown under your name in the header.
  role: 'Backend engineer · fintech & compliance',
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
  { id: 'security', name: 'Security', label: 'Security', blurb: 'crypto that outlives its threats' },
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

// The menu. Your name links home. `match` lists the other paths that light up each item.
export const nav = [
  { href: '/solutions', label: 'Work', match: ['/solutions'] },
  { href: '/decisions', label: 'Decisions', match: ['/decisions'] },
  { href: '/writing', label: 'Writing', match: ['/writing', '/blog', '/btw', '/proposals'] },
  { href: '/about', label: 'About', match: ['/about'] },
];

// The "Hire me" section: the band on the home page and the /hire page.
// Set available to false to show "Not taking new work right now" instead.
export const hire = {
  available: true,
  headline: 'Building payments, compliance or agent infrastructure? I can help.',
  intro:
    'I design and build the backend systems that move money and keep it compliant: payment and remittance rails, KYC and AML pipelines, and the controls that let AI agents act safely. I work mostly in Java, Go and Python.',
  // What you're open to. Edit freely.
  openTo: ['Full-time backend or platform roles', 'Contract and consulting work', 'Remote, or on-site in Nairobi'],
  services: [
    {
      title: 'Payments and remittance backends',
      text: 'Provider integrations, mobile money, orchestration and failover, wallets and ledgers that never double-charge.',
      proof: '/solutions/payfuse',
    },
    {
      title: 'KYC, AML and risk scoring',
      text: 'Identity verification flows, sanctions and PEP screening, and risk models you can explain to an auditor.',
      proof: '/solutions/screening-and-cra',
    },
    {
      title: 'Human-in-the-loop controls for AI agents',
      text: 'Policy-driven approvals, signed receipts and audit trails for agents that touch money or accounts.',
      proof: '/solutions/countersign',
    },
    {
      title: 'Architecture reviews',
      text: 'A second pair of eyes on a design before it ships: failure modes, data integrity and what happens under load.',
      proof: '/decisions',
    },
  ],
};
