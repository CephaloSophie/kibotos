/** Reconnaître un nom de carte à une lettre près. */
/* ML Kit lit toute la carte : le nom, en gros en haut, se lit bien mieux que le numéro de
   1,2 mm. Le numéro désigne la carte, le nom le confirme ; l'un sans l'autre ne fait que
   proposer, et l'utilisateur confirme toujours d'un toucher. */
export function normal(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '');
}
function indexNoms(savoir) {
  if (savoir.noms) return savoir.noms;
  const m = new Map();
  savoir.cartes.forEach(function (c) {
    const n = normal(c.name);
    if (n.length < 3) return;
    if (!m.has(n)) m.set(n, []);
    m.get(n).push(c);
  });
  savoir.noms = Array.from(m, function (x) { return { nom: x[0], cartes: x[1] }; });
  return savoir.noms;
}
/** Levenshtein, arrêté dès que max est dépassé. */
function ecartMots(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let avant = [], i, j;
  for (j = 0; j <= b.length; j++) avant[j] = j;
  for (i = 1; i <= a.length; i++) {
    const ligne = [i];
    let mini = i;
    for (j = 1; j <= b.length; j++) {
      ligne[j] = Math.min(avant[j] + 1, ligne[j - 1] + 1, avant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (ligne[j] < mini) mini = ligne[j];
    }
    if (mini > max) return max + 1;
    avant = ligne;
  }
  return avant[b.length];
}
/** Les cartes dont le nom est écrit sur cette ligne (« Giratina PV130 », « Lanterne Aventure »). */
export function nomsLus(ligne, savoir) {
  const l = normal(ligne).replace(/(PV|HP)?\d+$/, '');
  if (l.length < 3) return [];
  const out = [];
  indexNoms(savoir).forEach(function (x) {
    const n = x.nom;
    let ok = l === n;
    if (!ok && n.length >= 6) ok = l.indexOf(n) >= 0;
    if (!ok && n.length >= 5) ok = ecartMots(l, n, n.length >= 9 ? 2 : 1) <= (n.length >= 9 ? 2 : 1);
    if (ok) out.push.apply(out, x.cartes);
  });
  return out;
}
