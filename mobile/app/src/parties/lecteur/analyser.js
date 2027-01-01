/** Ce que disent les lignes lues : la carte la plus probable. */
import { RE_BARRE_LUE, RE_NUMERO, RE_SANS_BARRE, chiffres, codeEtLangue, lectureExacte, pad3, totalConnu, variantes } from './numero.js';

/** « DLR-fr-007/103 ». */
const referenceDe = (code, langue, numero, total) => code + '-' + (langue || '').toLowerCase() + '-' + pad3(Number(numero)) + '/' + pad3(Number(total));
const autreLangue = (lue, attendue) => !!lue && !!attendue && lue !== attendue && !(lue === 'JP' && attendue === 'JA');

/**
 * Une lecture → les cartes qu'elle peut désigner. Le texte ne tranche pas
 * seul : « T25 » se lit 125, et 016 alterne avec 019 sur la même image.
 * Il propose des candidats (le numéro lu, ses voisins à un chiffre près),
 * l'image de la carte choisit (decider).
 */
export function analyser(texte, savoir) {
  const t = String(texte || '').toUpperCase();
  const res = { candidats: [], exactes: [], totalVu: false, sur: false, autre: null, brut: null };
  const vus = new Map();
  function proposer(carte, exact) {
    const id = String(carte.id);
    let deja = vus.get(id);
    if (!deja) { deja = { carte: carte, exact: false }; vus.set(id, deja); res.candidats.push(deja); }
    if (exact) deja.exact = true;
  }
  function numeros(brutN, total, debut) {
    // Les 3 derniers signes avant la barre, puis 2, puis 1 : « T25 » peut être 125 ou 25.
    for (let k = Math.min(3, brutN.length); k >= 1; k--) {
      const n = chiffres(brutN.slice(-k));
      if (!/^\d+$/.test(n)) continue;
      variantes(n).forEach(function (v, i) {
        const c = savoir.parNumero.get(Number(v) + '/' + total);
        if (c) proposer(c, i === 0 && k === 3 && debut);
      });
    }
  }
  let m;
  RE_NUMERO.lastIndex = 0;
  while ((m = RE_NUMERO.exec(t))) {
    const total = totalConnu(m[2], savoir);
    if (!res.brut) res.brut = m[0];
    const debutLigne = t.lastIndexOf('\n', m.index) + 1;
    const cl = codeEtLangue(t.slice(Math.max(debutLigne, m.index - 14), m.index), savoir);
    const n = chiffres(m[1].slice(-3));
    if (total === null) {
      // Le code d'une autre de vos séries, avec son propre total : on dit laquelle.
      const totalLu = chiffres(m[2].slice(0, 3));
      if (cl.autreCode && /^\d+$/.test(n) && /^\d+$/.test(totalLu) && !res.autre) {
        res.autre = referenceDe(cl.autreCode, cl.langue || savoir.langue, n, totalLu);
      }
      continue;
    }
    res.totalVu = true;
    if (cl.autreCode || autreLangue(cl.langue, savoir.langue)) {
      if (/^\d+$/.test(n) && !res.autre) {
        res.autre = referenceDe(cl.autreCode || savoir.code, cl.langue || savoir.langue, n, total);
      }
      continue;
    }
    if (cl.code) res.sur = true;
    const exacte = lectureExacte(m[1], m[2], savoir);
    if (exacte && res.exactes.indexOf(exacte) < 0) res.exactes.push(exacte);
    numeros(m[1], total, true);
  }
  // La barre oblique perdue : « 434 103 », seulement si le total est connu tel quel.
  RE_SANS_BARRE.lastIndex = 0;
  while ((m = RE_SANS_BARRE.exec(t))) {
    if (!savoir.totaux.has(Number(m[2]))) continue;
    res.totalVu = true;
    if (!res.brut) res.brut = m[0];
    numeros(m[1], Number(m[2]), false);
  }
  RE_BARRE_LUE.lastIndex = 0;
  while ((m = RE_BARRE_LUE.exec(t))) {
    if (!savoir.totaux.has(Number(m[2]))) continue;
    res.totalVu = true;
    // « 1097128 » : numéro et total gardent leur longueur imprimée, la barre ne peut être qu'au milieu.
    const exacteBarre = lectureExacte(m[1], m[2], savoir);
    if (exacteBarre && res.exactes.indexOf(exacteBarre) < 0) res.exactes.push(exacteBarre);
    numeros(m[1], Number(m[2]), false);
  }
  // Séries numérotées autrement (« OP01-001 ») : le numéro tel qu'imprimé.
  if (savoir.generiques.length) {
    const compact = t.replace(/\s+/g, '');
    savoir.generiques.forEach(function (x) {
      if (compact.indexOf(x.cle) < 0) return;
      proposer(x.carte, true);
      if (res.exactes.indexOf(x.carte) < 0) res.exactes.push(x.carte);
      res.brut = res.brut || x.cle;
    });
  }
  if (res.candidats.length) res.autre = null;
  return res;
}
