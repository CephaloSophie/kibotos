/** Croiser le nom et le numéro : un numéro que le nom contredit n'est jamais retenu. */
import { analyser } from './analyser.js';
import { nomsLus, normal } from './noms.js';

/** Ce qu'une image de la rafale dit : la référence lue, et les noms (en haut de la carte). */
export function lireImage(d, savoir) {
  if (d.lu) return d.lu;
  const lignes = d.lignes || [];
  const lu = analyser(lignes.map(function (l) { return l.t; }).join('\n'), savoir);
  const noms = new Map();
  lignes.forEach(function (l) {
    // Le nom est en haut, et en gros : « Évolution de Pichu », plus petit, ne compte pas.
    const b = l.b;
    if (b && (b[1] > 250 || b[3] < 18)) return;
    nomsLus(l.t, savoir).forEach(function (c) { noms.set(String(c.id), c); });
  });
  d.lu = { lu: lu, noms: noms, n: lignes.length };
  return d.lu;
}
/**
 * Les images lues de la rafale → une carte, ou rien. « sure » arrête la rafale aussitôt ;
 * à la fin (final), on accepte moins, puisque l'utilisateur confirme de toute façon.
 * Un numéro lu que le nom contredit n'est jamais retenu (147 lu « 157 », section 15).
 */
export function identifier(lectures, savoir, final) {
  const stats = new Map(), autres = {}, nomsVus = new Map();
  const st = function (c) {
    const id = String(c.id);
    if (!stats.has(id)) stats.set(id, { carte: c, ex: 0, cand: 0, nom: 0 });
    return stats.get(id);
  };
  lectures.forEach(function (d) {
    const r = lireImage(d, savoir);
    if (r.lu.autre) autres[r.lu.autre] = (autres[r.lu.autre] || 0) + 1;
    r.lu.exactes.forEach(function (c) { st(c).ex++; });
    r.lu.candidats.forEach(function (x) { st(x.carte).cand++; });
    r.noms.forEach(function (c) { st(c).nom++; nomsVus.set(String(c.id), c); });
  });
  const liste = Array.from(stats.values());
  const avecNumero = liste.filter(function (s) { return s.ex > 0; });
  const lesDeux = avecNumero.filter(function (s) { return s.nom > 0; });
  if (lesDeux.length === 1) return { carte: lesDeux[0].carte, sure: true, mode: 'numero+nom' };
  if (avecNumero.length === 1 && avecNumero[0].ex >= 2 && !nomsVus.size) return { carte: avecNumero[0].carte, sure: true, mode: 'numero' };
  const autre = Object.keys(autres).filter(function (k) { return autres[k] >= 2; })[0];
  if (autre && !avecNumero.length && !nomsVus.size) return { autre: autre, sure: true };
  if (!final) return null;
  const procheEtNom = liste.filter(function (s) { return s.nom > 0 && s.cand > 0; });
  if (procheEtNom.length === 1) return { carte: procheEtNom[0].carte, mode: 'nom+proche' };
  if (avecNumero.length === 1 && !nomsVus.size) return { carte: avecNumero[0].carte, mode: 'numero-une-fois' };
  if (nomsVus.size === 1) {
    const seul = st(nomsVus.values().next().value);
    // Le nom, seul de la série à le porter : il l'emporte sur un numéro mal lu s'il est lu deux fois.
    if (!avecNumero.length || seul.nom >= 2) return { carte: seul.carte, mode: 'nom' };
  }
  if (autre) return { autre: autre };
  return null;
}
/** Les mots d'une veille : pour voir que la carte a changé sans quitter le cadre. */
export function motsDe(lignes) {
  const m = new Set();
  (lignes || []).forEach(function (l) {
    String(l.t || '').split(/\s+/).forEach(function (w) { w = normal(w); if (w.length >= 3) m.add(w); });
  });
  return m;
}
export function communs(a, b) {
  if (!a || !b || !a.size || !b.size) return 0;
  let n = 0;
  a.forEach(function (w) { if (b.has(w)) n++; });
  return n / Math.min(a.size, b.size);
}
