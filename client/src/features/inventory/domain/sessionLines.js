const isCounted = (line) => line.counted !== null && line.counted !== undefined;
const isGap = (line) => isCounted(line) && line.counted !== line.expected;
const sum = (lines, value) => lines.reduce((total, line) => total + value(line), 0);

/** Les lignes d'un pointage, selon ce qu'on veut y voir. */
export const LINE_FILTERS = {
  tout: (lines) => lines,
  restantes: (lines) => lines.filter((line) => !isCounted(line)),
  ecarts: (lines) => lines.filter(isGap),
};

/** Où en est le pointage : lignes comptées, écarts, exemplaires manquants et en surplus. */
export function sessionStats(lines) {
  const counted = lines.filter(isCounted);
  const gaps = lines.filter(isGap);
  return {
    total: lines.length,
    pointees: counted.length,
    ecarts: gaps.length,
    manques: sum(gaps, (line) => Math.max(0, line.expected - line.counted)),
    surplus: sum(gaps, (line) => Math.max(0, line.counted - line.expected)),
    attendu: sum(lines, (line) => line.expected),
    compte: sum(counted, (line) => line.counted),
  };
}
