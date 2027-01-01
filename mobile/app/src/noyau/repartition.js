/** Combien de cartes détenues une fois, deux fois, dix fois. */
/* Combien de cartes détenues 1 fois, 2 fois….
   Une barre par quantité ne tient plus quand une carte est détenue 285 fois : au-delà
   de 8, on groupe par tranches (5–9, 10–19, 20–49…), les mêmes dans les sept thèmes. */
const TRANCHES = [1, 2, 3, 4, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
export function repartition(cartes) {
  const qtes = (cartes || (window.KIBOTOS && window.KIBOTOS.cards) || []).map(function (c) { return c.qty || 0; }).filter(function (q) { return q > 0; });
  const max = qtes.reduce(function (m, q) { return Math.max(m, q); }, 0);
  const bornes = [];
  if (max <= 8) for (let q = 1; q <= Math.max(max, 1); q++) bornes.push([q, q]);
  else {
    for (let i = 0; i < TRANCHES.length && TRANCHES[i] <= max; i++) bornes.push([TRANCHES[i], (TRANCHES[i + 1] || Infinity) - 1]);
    // La dernière tranche reste ouverte : « 200+ » plutôt que « 200–499 » quand le maximum est 285.
    bornes[bornes.length - 1][1] = Infinity;
  }
  return bornes.map(function (b) {
    const n = qtes.filter(function (x) { return x >= b[0] && x <= b[1]; }).length;
    const seul = b[0] === b[1], fin = b[1] === Infinity;
    return {
      min: b[0], max: b[1], n: n,
      court: seul ? String(b[0]) : fin ? b[0] + '+' : b[0] + '–' + b[1],
      long: seul ? b[0] + (b[0] > 1 ? ' exemplaires' : ' exemplaire') : fin ? b[0] + ' exemplaires et plus' : b[0] + ' à ' + b[1] + ' exemplaires'
    };
  });
}
