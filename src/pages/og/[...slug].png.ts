// One preview image per solution, per log entry, plus a few fixed pages. Built once, served as static PNGs.
import type { APIRoute, GetStaticPaths } from 'astro';
import { renderOg, type OgCard } from '../../lib/og';
import { getLog, getSystems } from '../../lib/content';
import { site, kinds, areaLabel, hire } from '../../config/site';

export const getStaticPaths: GetStaticPaths = async () => {
  const [log, systems] = await Promise.all([getLog(), getSystems()]);
  const titleOf = new Map(systems.map((s) => [s.id, s.data.title]));
  const cards: { slug: string; card: OgCard }[] = [
    { slug: 'default', card: { eyebrow: 'Systems · decisions · notes', title: site.headline, subtitle: site.intro, tags: ['Fintech', 'Regtech', 'Agents', 'DevEx'] } },
    { slug: 'hire', card: { eyebrow: hire.available ? 'Available for work' : 'Hire me', title: hire.headline, subtitle: hire.openTo.join(' · ') } },
    { slug: 'cv', card: { eyebrow: 'CV', title: `${site.name}`, subtitle: site.role } },
    ...systems.map((s) => ({
      slug: `solutions/${s.id}`,
      card: {
        eyebrow: ['Solution', s.data.status].filter(Boolean).join(' · '),
        title: s.data.title,
        subtitle: s.data.summary,
        tags: s.data.areas.map(areaLabel),
      },
    })),
    ...log.map((e) => {
      const k = kinds[e.data.kind];
      const sys = e.data.system ? titleOf.get(e.data.system) : undefined;
      return {
        slug: `log/${e.id}`,
        card: {
          eyebrow: [k.label, sys].filter(Boolean).join(' · '),
          eyebrowColor: k.color.startsWith('var(') ? undefined : k.color,
          title: e.data.title,
          subtitle: e.data.summary,
          tags: e.data.areas.map(areaLabel),
        },
      };
    }),
  ];
  return cards.map(({ slug, card }) => ({ params: { slug }, props: { card } }));
};

export const GET: APIRoute = async ({ props }) => {
  const png = await renderOg(props.card as OgCard);
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
