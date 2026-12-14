import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { site, kinds } from '../config/site';
import { getLog } from '../lib/content';

export async function GET(context: APIContext) {
  const log = await getLog();
  return rss({
    title: site.name,
    description: site.description,
    site: context.site!,
    items: log.map((e) => ({
      title: `${kinds[e.data.kind].label}: ${e.data.title}`,
      description: e.data.summary,
      pubDate: e.data.date,
      link: `/log/${e.id}/`,
      categories: [...e.data.areas],
    })),
  });
}
