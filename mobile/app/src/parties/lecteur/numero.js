/** Lire une référence : série, langue, numéro, et les confusions courantes de l'OCR. */
import { LANGUES } from './reglages.js';

export function pad3(n) { return String(n).padStart(3, '0'); }
export function connaissance() {
  const K = window.KIBOTOS || {};
  const serie = (K.series || []).find(function (s) { return s.id === K.currentSeriesId; }) || (K.series || [])[0] || {};
  const parNumero = new Map(), generiques = [], totaux = new Set();
  (K.cards || []).forEach(function (c) {
    const m = String(c.number || '').replace(/\s+/g, '').match(/^(\d+)\/(\d+)$/);
    if (m) { parNumero.set(Number(m[1]) + '/' + Number(m[2]), c); totaux.add(Number(m[2])); }
    else if (String(c.number || '').length >= 4) generiques.push({ cle: String(c.number).replace(/\s+/g, '').toUpperCase(), carte: c });
  });
  const codes = (K.series || []).map(function (s) { return String(s.code || '').toUpperCase(); }).filter(Boolean);
  return {
    serie: serie,
    code: String(serie.code || '').toUpperCase(),
    langue: String(serie.language || '').toUpperCase(),
    parNumero: parNumero, generiques: generiques, totaux: totaux, codes: codes,
    cartes: K.cards || [],
    parId: new Map((K.cards || []).map(function (c) { return [String(c.id), c]; }))
  };
}

// Ce que le moteur confond dans un numéro italique d'une dizaine de pixels.
const CHIFFRES = { O: '0', Q: '0', D: '0', U: '0', I: '1', L: '1', T: '1', J: '1', Z: '2', S: '5', G: '6', B: '8', A: '4' };
const VOISINS = { 0: '9683', 1: '74', 2: '7', 3: '8095', 4: '1', 5: '63', 6: '0985', 7: '12', 8: '0963', 9: '0683' };
export const RE_NUMERO = /([0-9A-Z]{1,4})\s*\/\s*([0-9A-Z]{2,4})/g;
export const RE_SANS_BARRE = /([0-9A-Z]{2,3}) +([0-9]{3})(?![0-9])/g;
export const RE_BARRE_LUE = /([0-9A-Z]{2,3})[71LI|]([0-9]{3})(?![0-9])/g;   // « 6757103 » : la barre lue comme un 7
export function chiffres(s) { return s.replace(/[OQDUILTJZSGBA]/g, function (c) { return CHIFFRES[c]; }); }
function distance(a, b) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 1) return 2;
  const d = [];
  let i, j;
  for (i = 0; i <= a.length; i++) d[i] = [i];
  for (j = 0; j <= b.length; j++) d[0][j] = j;
  for (i = 1; i <= a.length; i++) {
    for (j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  }
  return d[a.length][b.length];
}
/** Le chiffre lu, et ceux qu'il peut cacher, un seul à la fois. */
export function variantes(n) {
  const out = [n];
  for (let i = 0; i < n.length; i++) {
    (VOISINS[n[i]] || '').split('').forEach(function (v) { out.push(n.slice(0, i) + v + n.slice(i + 1)); });
  }
  return out;
}
/** Le total imprimé (« 103 »), ramené à un total connu de la série. */
export function totalConnu(brut, savoir) {
  const t = chiffres(brut.slice(0, 3));
  if (!/^\d+$/.test(t)) return null;
  if (savoir.totaux.has(Number(t))) return Number(t);
  const v = variantes(t).slice(1).find(function (x) { return savoir.totaux.has(Number(x)); });
  return v ? Number(v) : null;
}
/** Le code de série et la langue, dans ce qui précède le numéro : « J DLR FR ». */
export function codeEtLangue(avant, savoir) {
  const t = avant.replace(/[^A-Z0-9]+/g, ' ').trim();
  const res = { code: null, langue: null, autreCode: null };
  if (!t) return res;
  const mots = t.split(' ');
  const colle = t.replace(/ /g, '');
  const c = savoir.code;
  if (c) {
    let i = colle.lastIndexOf(c);
    if (i < 0) {
      // À une lettre près : « OLR » pour « DLR ».
      for (let k = Math.max(0, colle.length - c.length - 3); k <= colle.length - c.length + 1 && i < 0; k++) {
        const bout = colle.substr(k, c.length);
        if (c.length >= 3 && bout.length === c.length && distance(bout, c) <= 1) i = k;
      }
    }
    if (i >= 0) {
      res.code = c;
      const suite = colle.slice(i + c.length, i + c.length + 2);
      if (LANGUES.indexOf(suite) >= 0) res.langue = suite;
      return res;
    }
  }
  // Un autre code connu du compte, lu tel quel.
  mots.forEach(function (m) {
    savoir.codes.forEach(function (code) {
      if (code && code !== c && (m === code || m.indexOf(code) === 0)) {
        res.autreCode = code;
        const suite = m.slice(code.length, code.length + 2);
        if (LANGUES.indexOf(suite) >= 0) res.langue = suite;
      }
    });
  });
  return res;
}

/**
 * Le numéro et le total lus tels qu'ils sont imprimés, chiffre pour chiffre :
 * « 007/103 », pas « 07/103 », ni « OO7/103 », ni « T25/103 » (125 ou 025 ?).
 */
export function lectureExacte(brutN, brutT, savoir) {
  const n = (brutN.match(/\d+$/) || [''])[0];
  let t = (brutT.match(/^\d+/) || [''])[0];
  if (!n || !t) return null;
  // Le symbole de rareté « ● », collé au total, se lit « 0 » : « 072/1280 ».
  if (!savoir.totaux.has(Number(t)) && /0$/.test(t) && savoir.totaux.has(Number(t.slice(0, -1)))) t = t.slice(0, -1);
  const c = savoir.parNumero.get(Number(n) + '/' + Number(t));
  if (!c) return null;
  // Une lettre qui peut être un chiffre, collée devant : « T25 » est-il 025 ou 125 ?
  // Ambigu seulement si cet autre numéro existe (« D072 » ne peut être que 072).
  const avant = brutN.charAt(brutN.length - n.length - 1);
  if (avant && CHIFFRES[avant]) {
    const plus = savoir.parNumero.get(Number(CHIFFRES[avant] + n) + '/' + Number(t));
    if (plus && plus !== c) return null;
  }
  const imprime = String(c.number).replace(/\s+/g, '').split('/');
  return imprime[0] === n && imprime[1] === t ? c : null;
}
