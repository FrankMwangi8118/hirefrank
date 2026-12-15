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
    // Paste your LinkedIn profile URL here; it then shows on the Hire me page, About page, CV and footer.
    linkedin: 'https://www.linkedin.com/in/frank-mwangi-dev',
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

// The CV at /cv (and its PDF). Projects come from src/content/systems; list their ids in the order to show.
// Experience and education are optional: a section with no entries is left out.
export const cv = {
  title: 'Backend Engineer · Java, Microservices & Fintech / AML Systems',
  location: 'Nairobi, Kenya',
  pdf: '/Frank-Mwangi-CV.pdf',
  summary:
    'Backend engineer with 3 years building payment, remittance and compliance systems for fintechs operating across Central and East Africa and Europe, working mainly in Java (Spring Boot), Go (Gin) and Python. Built a cross-border remittance platform, mobile-money and bill-payment services, an in-house AML transaction-monitoring system and a multi-tenant FX rates system used across several products. Collaborated on an agency-banking service operating in the CEMAC zone and Europe, and a USSD gateway handling 20K+ concurrent users per minute. Stepped up as solution architect for the integration with GIMAC, Central Africa\'s regional interbank switch, across all six CEMAC countries. Most recently architected a KYC/KYB identity-verification platform with biometric checks, sanctions screening, agentic verification and a configurable customer risk-scoring engine.',
  experience: [
    {
      org: 'Intact-ID',
      role: 'Software Engineer & System Architect',
      where: 'Nairobi, Kenya',
      from: 'Jan 2026',
      to: 'Present',
      points: [
        'Architected and built a production KYC/KYB identity-verification platform: live document verification, biometric face matching, sanctions and PEP screening, a configurable customer risk assessment (CRA) engine and agentic verification.',
        'Designed the CRA as a multi-tenant rules engine where institutions define their own versioned risk models: weighted and roll-up scoring, a validation layer enforcing compliance guardrails, and override rules that force HIGH risk on dispositive signals such as confirmed sanctions matches.',
        'Built Countersign (agent-hip), a human-in-the-loop approval service for AI agents: each action is checked against company rules and allowed, denied or sent for human approval (owner confirmation, KYC, maker-checker). Approvals produce receipts tied to the exact action, it fails closed, and every decision is kept in a tamper-evident log.',
        'Integrated live sanctions and PEP screening (OpenSanctions) into the risk pipeline, mapping raw matches into structured evidence.',
        'Built an append-only audit trail (assessments, category results, per-attribute contribution lines) so any score can be reconstructed for regulators.',
        'Built asynchronous verification over Kafka coordinating Python (FastAPI) face and OCR services with signed, retried webhooks, on a hardened container stack (Docker, Traefik, PostgreSQL, Kafka, Redis).',
      ],
    },
    {
      org: 'Dadanada Group',
      role: 'Backend Engineer (Java / Go)',
      where: 'Nairobi, Kenya',
      from: 'Apr 2024',
      to: 'Present',
      points: [
        'Co-designed and built DaRemit, a cross-border remittance platform, including a generic remittance-provider abstraction reaching 90%+ conformity across new provider integrations.',
        'Co-designed and built DaPay, a payments platform covering MNO interoperability, utility bill payments and agency services.',
        'Designed and built an in-house AML transaction-monitoring system for MNO payment flows, closing a gap left by providers without native AML support, with an MCP client for configuration and testing.',
        'Led the integration of ComplyAdvantage for real-time sanctions and PEP screening across payment flows.',
        'Integrated 5+ financial and telco providers (Choice Bank, Orange, MTN Congo, Selcom, GIMAC) for collections and disbursements across their markets.',
        'Built a multi-tenant FX configuration system used across products and partners, with maker-checker approvals, audit trails and alerts for stale rates.',
        'Stepped up as solution architect for the GIMAC integration, Central Africa\'s regional interbank switch: designed the send/receive flow across all 6 CEMAC countries, consuming and exposing 24+ platform services.',
        'Designed and maintained the agency service (institution → agency → sales agent → agent) in production across DRC, Congo-Brazzaville, Uganda and Belgium.',
        'Built an in-house AI skills marketplace, publishing skills that guide the AI agents used by engineering and compliance: provider integrations, safeguards against double payments, and configuring and testing the compliance systems.',
        'Maintained legacy Apache Camel integrations between services and external partners.',
      ],
    },
  ] as { role: string; org: string; where?: string; from: string; to: string; points: string[] }[],
  // Projects from src/content/systems, in the order to show.
  selected: ['remittance-switch', 'countersign', 'screening-and-cra', 'payfuse', 'api-billing', 'masqanni', 'pqc-inventory'],
  skills: [
    { group: 'Languages', items: 'Java, Go, Python, JavaScript / TypeScript, SQL' },
    { group: 'Frameworks & APIs', items: 'Spring Boot, Spring WebFlux, Gin, FastAPI, React, REST, SOAP, gRPC, OAuth / JWT' },
    { group: 'Architecture', items: 'Event-driven systems, Kafka, RabbitMQ, AWS SQS, reactive / non-blocking, ISO 20022, Redis, MCP' },
    { group: 'Payments & compliance', items: 'Remittance, mobile money, interbank switches (GIMAC), AML transaction monitoring, KYC/KYB, sanctions & PEP screening, risk scoring' },
    { group: 'AI', items: 'AI agent skills, human-in-the-loop controls for AI agents, agentic development workflows' },
    { group: 'DevOps', items: 'Docker, Kubernetes, Helm, Jenkins, GitHub Actions, Traefik, Grafana' },
    { group: 'Databases', items: 'PostgreSQL, MySQL, Redis' },
  ],
  education: [
    { what: 'Diploma in Computer Science', where: 'Ziwa Technical Training Institute, Eldoret', when: 'Jan 2022 – Jan 2024' },
  ] as { what: string; where: string; when?: string }[],
  learning: 'AWS Solutions Architect Associate (in progress); self-study in AML / compliance and cybersecurity (Cisco).',
};
