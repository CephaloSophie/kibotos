/** Chaque écran a sa profondeur. */
import { ico } from './outils.js';

export const LIEUX = {
  accueil: { zone: 'surface', prof: 0, lieu: 'Surface' },
  ajout: { zone: 'surface', prof: 0, lieu: 'Surface' },
  series: { zone: 'recif', prof: 12, lieu: 'Le récif' },
  cartes: { zone: 'pleine', prof: 40, lieu: 'Pleine eau' },
  carte: { zone: 'pleine', prof: 40, lieu: 'Pleine eau' },
  // Les classeurs reposent au bord du tombant : de là, on plonge dans l'un d'eux.
  classeurs: { zone: 'pleine', prof: 120, lieu: 'Le tombant' },
  classeur: { zone: 'abysses', prof: 200, lieu: 'Les abysses' }
};
export function fmtProf(p) { return p === 0 ? '0 m' : '−' + p + ' m'; }
export function lieuTexte(nom) { const l = LIEUX[nom]; return l.lieu + ' · ' + fmtProf(l.prof); }

/* Coquille Saint-Jacques vue de face : un éventail de côtes rayonnantes, la perle posée à côté de la charnière. */
export function coquilleSVG(vide) {
  const cx = 32, cy = 48, r = 34, n = 9, a0 = 200, a1 = 340, pts = [];
  for (let i = 0; i < n; i++) { const a = (a0 + (a1 - a0) * i / (n - 1)) * Math.PI / 180; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a), a]); }
  let d = 'M' + cx + ' ' + cy + ' L' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
  for (let k = 1; k < n; k++) {
    const am = (pts[k - 1][2] + pts[k][2]) / 2, rb = r + 5.5;
    d += ' Q' + (cx + rb * Math.cos(am)).toFixed(1) + ' ' + (cy + rb * Math.sin(am)).toFixed(1) + ' ' + pts[k][0].toFixed(1) + ' ' + pts[k][1].toFixed(1);
  }
  d += ' Z';
  const cotes = pts.slice(1, -1).map(function (p) { return 'M' + cx + ' ' + cy + ' L' + (cx + (p[0] - cx) * .93).toFixed(1) + ' ' + (cy + (p[1] - cy) * .93).toFixed(1); }).join(' ');
  return '<svg viewBox="0 0 64 60" aria-hidden="true"><g class="coq">' +
    '<path d="M32 48 L19 45 L17.5 53.5 L32 55 Z M32 48 L45 45 L46.5 53.5 L32 55 Z" fill="#E6D6DD" stroke="#7E6478" stroke-width="1.2" stroke-linejoin="round"/>' +
    '<path d="' + d + '" fill="url(#g-nacre)" stroke="#7E6478" stroke-width="1.3" stroke-linejoin="round"/>' +
    '<path d="' + d + '" fill="url(#g-nacre-eclat)" opacity=".7"/>' +
    '<path d="' + cotes + '" fill="none" stroke="#A98CA2" stroke-width="1.1" stroke-linecap="round"/></g>' + (vide ? '' :
    '<g class="perle"><circle cx="51" cy="51.5" r="6" fill="url(#g-perle)" stroke="#7F8EA6" stroke-width=".6"/><circle cx="49.2" cy="49.6" r="1.7" fill="#fff"/></g>') + '</svg>';
}

const MOT = 'Kib<span class="o">o<svg viewBox="0 0 14 9" aria-hidden="true"><path d="M1.4 7.6C3.6 7.6 4.6 2.1 8.2 1.6c2.4-.3 3.9 1.4 3.3 3.1-.5 1.3-2.2 1.4-2.6.4"/></svg></span>tos';

/** `gauche` prend la place du mot-symbole : sur un classeur, ce qu'on vise vaut mieux que la marque. */
export function tete(nom, droite, sansSonde, gauche) {
  const p = LIEUX[nom].prof;
  return '<header class="tete">' + (gauche || '<a class="marque" href="#/accueil" aria-label="Kibôtos, remonter à l’accueil">' + MOT + '</a>') +
    '<div class="tete__droite">' + (droite || '') +
    (sansSonde ? '' : '<span class="sonde">' + ico('i-sonde') + '<span class="vh">Profondeur : </span><span class="sonde__m" data-prof="' + p + '">' + fmtProf(p) + '</span></span>') +
    '</div></header>';
}
