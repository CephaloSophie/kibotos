/**
 * Surligner dans un libellé ce qui a été tapé.
 */
import { foldKeepLength } from './search-text';

/**
 * Morceaux d'un libellé à surligner pour des mots cherchés (début de mot,
 * sinon morceau de mot), fusionnés et triés.
 */
export function highlight(label: string, tokens: string[]): [number, number][] {
  const folded = foldKeepLength(label);
  const ranges: [number, number][] = [];
  for (const token of tokens) {
    if (!token) continue;
    let at = -1;
    const re = new RegExp(`(^|\\s)${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
    const m = re.exec(folded);
    if (m) at = m.index + m[1]!.length;
    else if (token.length >= 3) at = folded.indexOf(token);
    if (at >= 0) ranges.push([at, at + token.length]);
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([r[0], r[1]]);
  }
  return merged;
}

/** Découpe un libellé en morceaux { texte, surligné } (pour l'affichage). */
export function splitHighlight(label: string, ranges: [number, number][]): { text: string; on: boolean }[] {
  const out: { text: string; on: boolean }[] = [];
  let pos = 0;
  for (const [start, end] of ranges) {
    if (start > pos) out.push({ text: label.slice(pos, start), on: false });
    out.push({ text: label.slice(start, end), on: true });
    pos = end;
  }
  if (pos < label.length) out.push({ text: label.slice(pos), on: false });
  return out;
}
