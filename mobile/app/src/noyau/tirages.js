/** Les tirages qu'un objectif demande et ceux qu'on tient. */
/** Ce que j'ai de chaque tirage, pour `q` exemplaires : le surplus va au premier tirage. */
export function tiragesTenus(c, q) {
  const tenus = {};
  let reste = q;
  const premier = c.versions && c.versions[0];
  (c.versions || []).slice().reverse().forEach(function (v) {
    const n = Math.min(reste, (c.tirages || {})[v] || 0);
    if (n) tenus[v] = n;
    reste -= n;
  });
  if (reste > 0 && premier) tenus[premier] = (tenus[premier] || 0) + reste;
  return tenus;
}
/** La réponse du serveur après une écriture : chaque exemplaire y porte son tirage. */
export function relireTirages(c, item) {
  if (!item || !item.copies || !c.versions || !c.versions.length) return;
  c.tirages = {};
  item.copies.forEach(function (x) { const v = x.version || c.versions[0]; c.tirages[v] = (c.tirages[v] || 0) + 1; });
}
/** Les tirages qu'un objectif demande d'une carte ; null si elle n'en fait pas partie, [] si un seul exemplaire suffit. */
export function demande(c, cle) {
  if (!cle) return [];
  const b = (c.buts || []).find(function (g) { return g.k === cle; });
  return b ? (b.v || []) : null;
}
export function tiragesManquants(c, cle) {
  const K = window.KIBOTOS, v = demande(c, cle);
  // Une reverse qui a sa pochette (c.tirage, kb/classeur.js) est complète dès qu'on l'a.
  if (!v || v.length < 2 || c.tirage || !(c.qty > 0) || (K && K.niveau > 1)) return [];
  const tenus = tiragesTenus(c, c.qty);
  return v.filter(function (x) { return !tenus[x]; });
}
