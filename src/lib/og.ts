// Link preview images (1200×630) rendered at build time with satori (layout → SVG) and resvg (SVG → PNG).
import fs from 'node:fs';
import path from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { site } from '../config/site';

const fontDir = path.join(process.cwd(), 'node_modules/@fontsource/inter/files');
const font = (weight: 400 | 600 | 700) => fs.readFileSync(path.join(fontDir, `inter-latin-${weight}-normal.woff`));
const fonts = [
  { name: 'Inter', data: font(400), weight: 400 as const, style: 'normal' as const },
  { name: 'Inter', data: font(600), weight: 600 as const, style: 'normal' as const },
  { name: 'Inter', data: font(700), weight: 700 as const, style: 'normal' as const },
];

const ACCENT = '#F2A65A';
const W = 1056; // 1200 minus 72 px padding each side
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

type El = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, children?: unknown): El => ({ type, props: { style, children } });

export interface OgCard {
  eyebrow: string;
  eyebrowColor?: string;
  title: string;
  subtitle?: string;
  tags?: string[];
}

export async function renderOg(card: OgCard): Promise<Buffer> {
  const title = clip(card.title, 90);
  const titleSize = title.length > 60 ? 52 : title.length > 36 ? 62 : 72;
  const host = new URL(import.meta.env.SITE ?? 'https://example.com').host;

  const tree = h(
    'div',
    {
      width: '1200px', height: '630px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
      background: '#0A0C0B', color: '#E8EAE6', fontFamily: 'Inter', padding: '56px 72px 60px',
      borderTop: `8px solid ${ACCENT}`, boxSizing: 'border-box',
    },
    [
      h('div', { display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: W }, [
        h('div', { display: 'flex', flexDirection: 'column' }, [
          h('div', { fontSize: 28, fontWeight: 600 }, site.name),
          h('div', { fontSize: 20, color: '#8A918D', marginTop: 4 }, site.role),
        ]),
        // a tiny branch-graph mark
        h('div', { display: 'flex', alignItems: 'center' }, [
          h('div', { width: 14, height: 14, borderRadius: 7, background: '#E8EAE6' }),
          h('div', { width: 36, height: 3, background: '#3E4542' }),
          h('div', { width: 14, height: 14, borderRadius: 7, background: ACCENT }),
          h('div', { width: 36, height: 3, background: '#3E4542' }),
          h('div', { width: 14, height: 14, borderRadius: 7, border: '3px solid #7DB7FF' }),
        ]),
      ]),
      h('div', { display: 'flex', flexDirection: 'column', width: W }, [
        h('div', { fontSize: 22, fontWeight: 700, letterSpacing: 2, color: card.eyebrowColor ?? ACCENT, textTransform: 'uppercase' }, card.eyebrow),
        h('div', { display: 'flex', width: W, fontSize: titleSize, fontWeight: 600, lineHeight: 1.1, letterSpacing: -1.5, marginTop: 18 }, title),
        card.subtitle
          ? h('div', { display: 'flex', width: W, fontSize: 26, lineHeight: 1.45, color: '#A3AAA6', marginTop: 22 }, clip(card.subtitle, 150))
          : h('div', {}, ''),
      ]),
      h('div', { display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: W }, [
        h('div', { display: 'flex' }, (card.tags ?? []).slice(0, 4).map((t) =>
          h('div', { fontSize: 20, color: '#B5BBB7', border: '2px solid #2A302D', borderRadius: 20, padding: '6px 16px', marginRight: 10 }, t),
        )),
        h('div', { fontSize: 22, color: '#7C837F' }, host),
      ]),
    ],
  );

  const svg = await satori(tree as never, { width: 1200, height: 630, fonts });
  return new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
}
