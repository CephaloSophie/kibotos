import { HttpError } from '../../../core/http/HttpError.js';

const MAX_INDEX = 99999;
const MAX_RANGES = 500;

/** « 12 » ou « 1-103 » → [from, to] ; toute autre écriture est refusée. */
function readRange(part, label) {
  const m = part.match(/^(\d{1,5})(?:-(\d{1,5}))?$/);
  const from = Number(m?.[1]);
  const to = m?.[2] === undefined ? from : Number(m[2]);
  if (!m || from < 1 || to > MAX_INDEX || to < from) {
    throw new HttpError(400, `${label} : « ${part.slice(0, 20)} » n'est pas une position ou un intervalle (« 1-103 »)`);
  }
  return [from, to];
}

/** « 1-103, 141 » → [[1, 103], [141, 141]], triées et fusionnées. */
export function parseRanges(raw, label = 'Objectif') {
  const parts = String(raw ?? '').replace(/\s*[-–—]\s*/g, '-').split(/[,;\s]+/).filter(Boolean);
  if (!parts.length) throw new HttpError(400, `${label} : dites quelles cartes en font partie (« 1-103, 141 », ou « * » pour toutes)`);
  if (parts.length > MAX_RANGES) throw new HttpError(400, `${label} : ${MAX_RANGES} intervalles au plus`);

  const merged = [];
  for (const [from, to] of parts.map((part) => readRange(part, label)).sort((a, b) => a[0] - b[0] || a[1] - b[1])) {
    const last = merged.at(-1);
    if (last && from <= last[1] + 1) last[1] = Math.max(last[1], to);
    else merged.push([from, to]);
  }
  return merged;
}

export const formatRanges = (ranges) => ranges.map(([from, to]) => (from === to ? `${from}` : `${from}-${to}`)).join(', ');

/** Les positions d'une série, écrites en intervalles : [1, 2, 3, 7] → « 1-3, 7 ». */
export const rangesOf = (indexes) => formatRanges(parseRanges(indexes.join(',')));
