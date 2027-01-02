/** La course du soleil : où en est la série. */
import { K, dateCourte, ent, esc, eur, ic, pluriel, src } from '../outils.js';
import { BUT, SERIE, bilan, cartes } from '../donnees.js';
import { scene } from '../page.js';

export function titreDe(r) {
  return { accueil: 'Accueil', series: 'Mes séries', classeurs: 'Mes classeurs', classeur: 'Classeur, page ' + r.page, cartes: 'Mes cartes', carte: 'Carte ' + r.index, ajout: 'Ajouter des cartes' }[r.vue];
}
/** Le classeur que montre l'accueil, et le moyen d'en changer (noyau : data-kb="choisir-classeur"). */
function choixClasseur() {
  const ici = K.mesClasseurs.find(function (x) { return x.courant; }) || K.mesClasseurs[0];
  return '<button class="classeur-affiche" type="button" data-kb="choisir-classeur" aria-haspopup="dialog">' +
    '<span class="ca-dos" aria-hidden="true" style="background:' + ici.fond + ';color:' + ici.couverture.ink + '">' + esc(SERIE.code) + '</span>' +
    '<span class="ca-txt"><small>Classeur affiché' + (SERIE.accueil === K.niveau ? ' · celui de l’accueil' : '') + '</small><b>' + esc(K.niveauTitre) + '</b></span>' +
    '<span class="ca-go">Changer' + ic('suiv') + '</span></button>';
}

/** L'objectif poursuivi : son nom, et la course du soleil en petit. Rien si la série n'en a pas. */
export function choixObjectif() {
  if (!BUT.liste().length) return '';
  const o = BUT.actif(), a = Math.PI * (1 - o.pct / 100), pct = Math.floor(o.pct);
  return '<button class="objectif" type="button" data-kb="objectifs" aria-haspopup="dialog" aria-label="Objectif : ' + esc(o.nom) + ', ' + pct + ' %. Changer">' +
    '<svg viewBox="0 0 26 16" aria-hidden="true"><path d="M3 13a10 10 0 0 1 20 0"/><path d="M1 13.6h24"/><circle cx="' + (13 + 10 * Math.cos(a)).toFixed(1) + '" cy="' + (13 - 10 * Math.sin(a)).toFixed(1) + '" r="3"/></svg>' +
    '<span class="objectif-nom">' + (o.nom.length > 14 ? esc(o.court) : '<span class="but-long">' + esc(o.nom) + '</span><span class="but-court">' + esc(o.court) + '</span>') + '</span><span class="objectif-pct"><i class="objectif-sep">· </i>' + pct + ' %</span></button>';
}

export function vueAccueil() {
  const b = bilan(), but = BUT.actif();
  const poss = cartes.filter(function (c) { return c.qty > 0; });
  const chere = poss.slice().sort(function (a, c) { return c.price - a.price || a.index - c.index; })[0];
  const repetee = poss.slice().sort(function (a, c) { return c.qty - a.qty || c.price - a.price || a.index - c.index; })[0];
  const derniere = poss.slice().sort(function (a, c) { return (c.lastAt || '').localeCompare(a.lastAt || '') || c.index - a.index; })[0];
  const d = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

  // Groupé par tranches au-delà de 8 exemplaires (KB.repartition) : une colonne par quantité ne tient plus.
  const cols = KB.repartition(poss);
  const max = Math.max.apply(null, [1].concat(cols.map(function (x) { return x.n; })));
  const grille = ' style="--n:' + Math.max(7, cols.length) + '"', dense = cols.length > 7 ? ' rep--dense' : '';

  const h = '<section class="vue vue-accueil">' +
    '<header><div class="marque-ligne"><p class="marque" aria-label="Kibôtos">Kib<span class="marque-o" aria-hidden="true">o</span>tos</p>' +
    '<p class="marque-date">' + esc(d) + '</p></div>' +
    '<svg class="inscription" viewBox="0 0 112 14" role="img" aria-label="ΚΙΒΩΤΟΣ"><use href="#inscription"/></svg></header>' +
    '<h1 class="vh">Accueil</h1>' +
    choixClasseur() +
    course(but) +
    '<dl class="compteurs" aria-label="Les compteurs">' +
    cpt(ent.format(b.qty), 'exemplaires', 'doublons compris') +
    cpt(eur.format(b.valeur), 'valeur', 'valeur retenue', true, eur.format(b.valeur).length > 9) +
    cpt(ent.format(b.dupCards), 'cartes en double', 'détenues plus d’une fois') +
    cpt(ent.format(b.extra), 'exemplaires en trop', 'au-delà du premier') +
    cpt(ent.format(but.manque), but.cle ? 'à trouver' : 'manquantes', but.cle ? 'pour « ' + esc(but.nom) + ' »' : 'pour finir la série') +
    cpt(ent.format(b.singles), 'en un seul exemplaire', 'sans doublon') +
    '</dl>' +
    (chere ? '<div class="bloc-titre"><h2>Trois pièces</h2><p>sous le soleil</p></div>' +
    '<div class="pieces">' +
    piece(chere, 'La plus chère', eur.format(chere.price)) +
    piece(repetee, 'La plus répétée', '×' + repetee.qty) +
    piece(derniere, 'La dernière arrivée', dateCourte(derniere.lastAt)) +
    '</div>' : '') +
    '<div class="bloc-titre"><h2>Combien de fois</h2><p>cartes par nombre<br>d’exemplaires</p></div>' +
    '<div class="rep' + dense + '"' + grille + ' role="img" aria-label="Répartition par nombre d’exemplaires : ' + cols.map(function (x) { return x.n + ' cartes à ' + x.long; }).join(', ') + '">' +
    cols.map(function (x) { return '<div class="rep-col"><span class="rep-val">' + x.n + '</span><span class="rep-barre" style="height:' + Math.max(3, x.n / max * 138).toFixed(1) + 'px"></span></div>'; }).join('') +
    '</div><div class="rep-x' + dense + '"' + grille + ' aria-hidden="true">' + cols.map(function (x) { return '<span>×' + (x.min === x.max || x.max === Infinity ? x.court : x.min + '<br>–' + x.max) + '</span>'; }).join('') + '</div>' +
    '<p class="rep-note">' + pluriel(b.singles, 'carte', 'cartes') + ' en un seul exemplaire, ' + pluriel(b.dupCards, 'carte', 'cartes') + ' en double ou plus.</p>' +
    '<aside class="mode-emploi">' + ic('gnomon') + '<p><b>Le cadran, en bas.</b> Tournez-le du pouce : l’heure qui passe sous l’ombre du style est l’écran où vous allez. Une heure, une destination. Le soleil, au moyeu, ajoute des cartes.</p></aside>' +
    '</section>';
  scene.innerHTML = h;
}
function cpt(v, mot, glose, fort, long) {
  return '<div class="cpt' + (fort ? ' cpt-fort' : '') + (long ? ' cpt-long' : '') + '"><dt>' + mot + '</dt><dd>' + v + '</dd><span class="glose">' + glose + '</span></div>';
}
function piece(c, k, val) {
  return '<a class="piece" href="#/carte/' + c.index + '"><span class="piece-img"><img src="' + src(c) + '" alt="" width="63" height="88"></span>' +
    '<span class="piece-k">' + k + '</span><span class="piece-nom">' + esc(c.name) + '</span><span class="piece-val">' + val + '</span></a>';
}
/** L'avancement de l'objectif poursuivi (ou de la série entière) : le soleil sur son arc. */
function course(but) {
  const t = but.pct / 100, pct = Math.floor(but.pct), cx = 170, cy = 186, r = 150;
  function pt(u, rr) { const a = Math.PI * (1 - u); return [cx + (rr || r) * Math.cos(a), cy - (rr || r) * Math.sin(a)]; }
  const s = pt(t);
  let fait = '', ticks = '';
  for (let i = 0; i <= 10; i++) {
    const p1 = pt(i / 10, r + 6), p2 = pt(i / 10, r + (i % 5 === 0 ? 16 : 11));
    ticks += '<path d="M' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + 'L' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1) + '"/>';
  }
  fait = 'M' + (cx - r) + ' ' + cy + 'A' + r + ' ' + r + ' 0 0 1 ' + s[0].toFixed(1) + ' ' + s[1].toFixed(1);
  const reste = 'M' + s[0].toFixed(1) + ' ' + s[1].toFixed(1) + 'A' + r + ' ' + r + ' 0 0 1 ' + (cx + r) + ' ' + cy;
  return '<section class="course" aria-label="Progression : ' + pct + ' %, ' + but.owned + ' sur ' + but.total + '">' +
    (BUT.liste().length
      ? '<button class="course-k" type="button" data-kb="objectifs" aria-haspopup="dialog" aria-label="Objectif : ' + esc(but.nom) + ', ' + pct + ' %. Changer">' + esc(but.nom) + (but.nom.length > 14 ? '' : ' · la course du soleil') + ic('suiv') + '</button>'
      : '<p class="course-k">La course du soleil</p>') +
    '<svg viewBox="0 0 340 214" aria-hidden="true" focusable="false">' +
    '<g fill="none" stroke="#D3BD99" stroke-width="1.2" stroke-linecap="round">' +
    '<path d="M8 197c40-7 70 4 110-1s70-10 108-3 80 6 108 1"/><path d="M30 207c36-5 64 3 100-1s76-8 110-2 60 4 80 1"/></g>' +
    '<g stroke="#A88B66" stroke-width="1.4" stroke-linecap="round">' + ticks + '</g>' +
    '<path d="' + reste + '" fill="none" stroke="#8C6E52" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="0 8"/>' +
    '<path d="' + fait + '" fill="none" stroke="#C98B2E" stroke-width="3" stroke-linecap="round"/>' +
    '<line x1="4" y1="' + cy + '" x2="336" y2="' + cy + '" stroke="#2A1C12" stroke-width="1.5"/>' +
    '<text x="' + (cx - r) + '" y="' + (cy + 17) + '" text-anchor="middle" font-family="Syne, sans-serif" font-size="11.5" font-weight="700" fill="#5E4838" style="font-variant-numeric:lining-nums">0</text>' +
    '<text x="' + (cx + r) + '" y="' + (cy + 17) + '" text-anchor="middle" font-family="Syne, sans-serif" font-size="11.5" font-weight="700" fill="#5E4838" style="font-variant-numeric:lining-nums">' + but.total + '</text>' +
    '<text x="' + cx + '" y="' + (cy - 3) + '" text-anchor="middle" font-family="Instrument Serif, serif" font-size="104" fill="#2A1C12">' + pct + '<tspan font-size="44" fill="#5E4838" dx="4">%</tspan></text>' +
    '<g transform="translate(' + s[0].toFixed(1) + ' ' + s[1].toFixed(1) + ')">' +
    '<circle r="30" fill="#E9A64A" fill-opacity=".14"/><circle r="21" fill="#E9A64A" fill-opacity=".22"/>' +
    '<circle r="13" fill="#A8441D"/><circle r="8.5" fill="none" stroke="#F7D2B0" stroke-width="1"/></g>' +
    '</svg>' +
    '</section>' +
    '<p class="course-sous"><b>' + but.owned + ' / ' + but.total + '</b><span>' + (but.total > but.cartes ? 'cartes et tirages' : 'cartes différentes') + '</span></p>';
}
