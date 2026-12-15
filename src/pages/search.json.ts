import { kinds, areaLabel } from '../config/site';
import { getLog, getSystems } from '../lib/content';

export async function GET() {
  const [log, systems] = await Promise.all([getLog(), getSystems()]);
  const items = [
    ...systems.map((s) => ({
      title: s.data.title,
      summary: s.data.summary,
      url: `/solutions/${s.id}`,
      kind: 'Solution',
      areas: s.data.areas.map(areaLabel).join(' '),
    })),
    ...log.map((e) => ({
      title: e.data.title,
      summary: e.data.summary,
      url: `/log/${e.id}`,
      kind: kinds[e.data.kind].label,
      areas: e.data.areas.map(areaLabel).join(' '),
    })),
  ];
  return new Response(JSON.stringify(items), { headers: { 'Content-Type': 'application/json' } });
}
