// Turns a list of log entries into a branch graph, like `git log --graph`.
//
// Rules:
// - Entries without a `system` sit on the main line.
// - Entries that share a `system` form a branch. It splits off main at its oldest entry.
// - A `shipped` entry merges the branch back into main.
// - A `dropped` entry ends the branch with an X.
// - A branch that is neither shipped nor dropped stays open at its newest entry.
// Branches whose time ranges don't overlap reuse the same lane.

import type { CollectionEntry } from 'astro:content';

type Entry = CollectionEntry<'log'>;

export const ROW_H = 80;
const MID = ROW_H / 2;
const MAIN_X = 14;
const LANE_GAP = 20;
const MAIN_COLOR = '#3E4542';
// Blue is kept for 'open for comment', so branches never use it.
const LANE_COLORS = ['var(--accent)', '#6FD6C0', '#C9A0FF', '#F27A9B'];

export type Segment =
  | { type: 'line'; x: number; y1: number; y2: number; color: string; dashed?: boolean }
  | { type: 'curve'; d: string; color: string; dashed?: boolean };

export type Dot =
  | { type: 'commit'; x: number; color: string }
  | { type: 'open'; x: number; color: string }
  | { type: 'merge'; x: number }
  | { type: 'dropped'; x: number };

export interface GraphRow {
  entry: Entry;
  segments: Segment[];
  dot: Dot;
  width: number;
}

interface Branch {
  system: string;
  start: number; // oldest row index (larger number)
  end: number; // newest row index on the branch
  merged: boolean;
  dropped: boolean;
  lane: number;
}

const laneX = (lane: number) => MAIN_X + lane * LANE_GAP;
const laneColor = (lane: number) => LANE_COLORS[(lane - 1) % LANE_COLORS.length];

export function sortEntries(entries: Entry[]) {
  return [...entries].sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export function buildGraph(input: Entry[]): GraphRow[] {
  const entries = sortEntries(input);

  // 1. Find each branch's span.
  const bySystem = new Map<string, number[]>();
  entries.forEach((e, i) => {
    if (!e.data.system) return;
    bySystem.set(e.data.system, [...(bySystem.get(e.data.system) ?? []), i]);
  });

  const branches: Branch[] = [];
  for (const [system, rows] of bySystem) {
    const start = Math.max(...rows);
    const mergeRow = rows.filter((i) => entries[i].data.kind === 'shipped').sort((a, b) => b - a)[0];
    const dropRow = rows.filter((i) => entries[i].data.kind === 'dropped').sort((a, b) => b - a)[0];
    const end = mergeRow ?? dropRow ?? Math.min(...rows);
    // A system whose only entry is the launch has no branch to draw.
    if (mergeRow !== undefined && mergeRow === start) continue;
    branches.push({ system, start, end, merged: mergeRow !== undefined, dropped: mergeRow === undefined && dropRow !== undefined, lane: 0 });
  }

  // 2. Give each branch a lane, oldest first, reusing lanes that are free again.
  const laneFreeAbove: number[] = []; // per lane: the row index the last branch ended at
  for (const b of [...branches].sort((a, z) => z.start - a.start)) {
    let lane = laneFreeAbove.findIndex((endedAt) => endedAt > b.start);
    if (lane === -1) lane = laneFreeAbove.length;
    laneFreeAbove[lane] = b.end;
    b.lane = lane + 1;
  }
  const maxLane = Math.max(0, ...branches.map((b) => b.lane));
  const width = laneX(maxLane) + MAIN_X;
  const branchOf = new Map(branches.map((b) => [b.system, b]));

  // 3. Draw each row.
  return entries.map((entry, i) => {
    const segments: Segment[] = [];
    segments.push({ type: 'line', x: MAIN_X, y1: i === 0 ? MID : 0, y2: ROW_H, color: MAIN_COLOR });

    for (const b of branches) {
      if (i < b.end || i > b.start) continue;
      const x = laneX(b.lane);
      const color = b.dropped ? '#4A514D' : laneColor(b.lane);
      const dashed = b.dropped;
      if (i === b.start) {
        segments.push({ type: 'curve', d: `M${MAIN_X} ${ROW_H} C${MAIN_X} ${MID + 20} ${x} ${MID + 20} ${x} ${MID}`, color, dashed });
        if (b.start !== b.end) segments.push({ type: 'line', x, y1: 0, y2: MID, color, dashed });
      } else if (i === b.end) {
        if (b.merged) segments.push({ type: 'curve', d: `M${x} ${ROW_H} C${x} ${MID + 20} ${MAIN_X} ${MID + 20} ${MAIN_X} ${MID}`, color });
        else segments.push({ type: 'line', x, y1: MID, y2: ROW_H, color, dashed });
      } else {
        segments.push({ type: 'line', x, y1: 0, y2: ROW_H, color, dashed });
      }
    }

    const b = entry.data.system ? branchOf.get(entry.data.system) : undefined;
    const onBranch = b && i >= b.end && i <= b.start && entry.data.kind !== 'shipped';
    let dot: Dot;
    if (entry.data.kind === 'shipped') dot = { type: 'merge', x: MAIN_X };
    else if (entry.data.kind === 'dropped') dot = { type: 'dropped', x: onBranch ? laneX(b!.lane) : MAIN_X };
    else if (onBranch) {
      const x = laneX(b!.lane);
      dot = entry.data.open ? { type: 'open', x, color: '#7DB7FF' } : { type: 'commit', x, color: laneColor(b!.lane) };
    } else dot = entry.data.open ? { type: 'open', x: MAIN_X, color: '#7DB7FF' } : { type: 'commit', x: MAIN_X, color: '#E8EAE6' };

    return { entry, segments, dot, width };
  });
}
