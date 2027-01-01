/** L'image de la carte comparée à celles de la série. */
import { etat, signaler } from './etat.js';

// L'illustration, en couleur : sur le banc d'essai, c'est la zone qui sépare
// le mieux une carte des 140 autres de sa série (LECTEUR.md).
export const ZONE = { x: 0.06, y: 0.10, w: 0.88, h: 0.45 };
const SIG_L = 16, SIG_H = 10;
export const SEUIL_IMAGE = 0.45, MARGE_IMAGE = 0.05;          // texte et image d'accord
const SEUIL_SEULE = 0.62, MARGE_SEULE = 0.15;          // le total seul lu, l'image tranche
const SEUIL_CANDIDAT = 0.5, MARGE_CANDIDAT = 0.08;     // série pas encore toute chargée
const DECK_MAX = 400;                                  // au-delà, seulement les candidats

export function signature(source, sx, sy, sw, sh, toile) {
  toile.width = SIG_L; toile.height = SIG_H;
  const ctx = toile.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, SIG_L, SIG_H);
  const d = ctx.getImageData(0, 0, SIG_L, SIG_H).data, n = SIG_L * SIG_H, v = new Float32Array(n * 3);
  for (let k = 0; k < 3; k++) {
    let s = 0, q = 0;
    for (let i = 0; i < n; i++) { v[k * n + i] = d[i * 4 + k]; s += d[i * 4 + k]; }
    const moy = s / n;
    for (let i = 0; i < n; i++) { v[k * n + i] -= moy; q += v[k * n + i] * v[k * n + i]; }
    const et = Math.sqrt(q / n) || 1;
    for (let i = 0; i < n; i++) v[k * n + i] /= et;
  }
  return v;
}
export function correlation(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s / a.length;
}

const references = new Map();   // id de carte → promesse de signature (null : pas de visuel lisible)
export const pretes = new Map();        // id de carte → signature, une fois chargée
export function reference(carte) {
  const id = String(carte.id);
  if (references.has(id)) return references.get(id);
  const p = new Promise(function (ok) {
    const src = carte.image;
    if (!src || src.indexOf('sans-visuel') >= 0) { ok(null); return; }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = function () {
      try {
        const w = img.naturalWidth, h = img.naturalHeight;
        ok(signature(img, ZONE.x * w, ZONE.y * h, ZONE.w * w, ZONE.h * h, document.createElement('canvas')));
      } catch (e) { ok(null); }
    };
    img.onerror = function () { ok(null); };
    // Une adresse à part : la copie en cache, prise sans CORS par le thème, rendrait la toile illisible.
    img.src = src + (src.indexOf('?') >= 0 ? '&' : '?') + 'kbl=1';
  });
  references.set(id, p);
  p.then(function (sig) { pretes.set(id, sig); });
  return p;
}
export function precharger(e) {
  const cartes = e.savoir.cartes;
  if (cartes.length > DECK_MAX) return;
  const file = cartes.slice();
  let enCours = 0;
  function suite() {
    if (etat !== e) return;
    if (!file.length && !enCours) { e.deckPret = true; signaler('images', { cartes: cartes.length }); return; }
    while (enCours < 4 && file.length) {
      enCours++;
      reference(file.shift()).then(function () { enCours--; suite(); });
    }
  }
  suite();
}

/** Le texte propose, l'image confirme : une carte, ou rien. */
export function decider(lu, cam, e) {
  const candidats = lu ? lu.candidats : [];
  candidats.forEach(function (x) { reference(x.carte); });
  const note = function (c) { const sig = pretes.get(String(c.id)); return sig ? correlation(cam, sig) : null; };
  if (e.deckPret) {
    let t1 = null, s1 = -2, s2 = -2;
    e.savoir.cartes.forEach(function (c) {
      const s = note(c);
      if (s === null) return;
      if (s > s1) { s2 = s1; s1 = s; t1 = c; } else if (s > s2) s2 = s;
    });
    if (t1) {
      const dansTexte = candidats.some(function (x) { return x.carte === t1; });
      if (dansTexte && s1 >= SEUIL_IMAGE && s1 - s2 >= MARGE_IMAGE) return { carte: t1, mode: 'texte+image', s: s1, marge: s1 - s2 };
      if (lu && lu.totalVu && s1 >= SEUIL_SEULE && s1 - s2 >= MARGE_SEULE) return { carte: t1, mode: 'image', s: s1, marge: s1 - s2 };
    }
  } else if (candidats.length) {
    const notes = candidats.map(function (x) { return { carte: x.carte, s: note(x.carte) }; })
      .filter(function (x) { return x.s !== null; }).sort(function (a, b) { return b.s - a.s; });
    if (notes.length && notes.length === candidats.length) {
      const m = notes.length > 1 ? notes[0].s - notes[1].s : 1;
      if (notes[0].s >= SEUIL_CANDIDAT && m >= MARGE_CANDIDAT) return { carte: notes[0].carte, mode: 'candidats', s: notes[0].s, marge: m };
    }
  }
  // Une carte sans visuel : le texte seul, numéro exact et code de la série lus ensemble.
  const exacts = candidats.filter(function (x) { return x.exact; });
  if (lu && lu.sur && exacts.length === 1 && pretes.has(String(exacts[0].carte.id)) && pretes.get(String(exacts[0].carte.id)) === null) {
    return { carte: exacts[0].carte, mode: 'texte', s: 0, marge: 0 };
  }
  return null;
}
