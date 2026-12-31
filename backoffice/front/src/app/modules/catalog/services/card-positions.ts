import type { GoalCard } from '../models/goal.model';

const ALL = '*';
const MAX_POSITION = 99_999;

/** « 1-103, 141 » → les positions ; « * » → `null`, toutes ; `undefined` si le texte ne se lit pas. */
function readPositions(text: string): Set<number> | null | undefined {
  const raw = text.trim();
  if (raw === ALL) return null;
  const positions = new Set<number>();
  for (const part of raw.replace(/\s*[-–—]\s*/g, '-').split(/[,;\s]+/).filter(Boolean)) {
    const [, first = '', last = first] = part.match(/^(\d{1,5})(?:-(\d{1,5}))?$/) ?? [];
    const from = Number(first);
    const to = Number(last);
    if (from < 1 || to < from || to > MAX_POSITION) return undefined;
    for (let i = from; i <= to; i += 1) positions.add(i);
  }
  return positions;
}

/** Les cartes que ce texte désigne ; `undefined` s'il ne se lit pas. */
export function cardsAt(cards: readonly GoalCard[], text: string): readonly GoalCard[] | undefined {
  const positions = readPositions(text);
  if (positions === undefined) return undefined;
  return positions === null ? cards : cards.filter((c) => positions.has(c.index));
}

/** Des cartes choisies, écrites comme un objectif les garde : « 1-3, 7 », ou « * » pour toute la série. */
export function positionsOf(chosen: readonly GoalCard[], cards: readonly GoalCard[]): string {
  if (chosen.length === cards.length) return ALL;
  const indexes = chosen.map((c) => c.index).sort((a, b) => a - b);
  const ranges: [number, number][] = [];
  for (const index of indexes) {
    const last = ranges.at(-1);
    if (last && index <= last[1] + 1) last[1] = index;
    else ranges.push([index, index]);
  }
  return ranges.map(([from, to]) => (from === to ? `${from}` : `${from}-${to}`)).join(', ');
}
