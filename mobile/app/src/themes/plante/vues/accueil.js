/** Le semis : où en est la série. */
import { K, dateFr, ent, esc, eur, ico, p3, src } from '../outils.js';
import { AUJOURDHUI, aTrouver, cartes, prochaineATrouver, serie, totaux } from '../donnees.js';
import { BANDES } from '../cachets.js';
import { VUES } from './registre.js';

function motSymbole() {
  return '<a class="mot" href="#/accueil" aria-label="Kibôtos, accueil"><span aria-hidden="true">Kib<span class="o">o' +
    '<svg viewBox="0 0 20 16"><path d="M10 15.4C10 12.6 10 10.8 10.2 8.6" fill="none" stroke="#3E6837" stroke-width="1.7" stroke-linecap="round"/>' +
    '<path d="M10.1 10.4C6.6 10.6 3.4 8.6 2.4 4.6C6.2 4.4 9.2 6.6 10.1 10.4Z" fill="#DFE8C8" stroke="#3E6837" stroke-width="1.4" stroke-linejoin="round"/>' +
    '<path d="M10.2 9C10.6 5 13.4 2 17.8 1.6C17.8 5.6 15 8.6 10.2 9Z" fill="#DFE8C8" stroke="#3E6837" stroke-width="1.4" stroke-linejoin="round"/></svg>' +
    '</span>tos</span></a>';
}

/** L'objectif poursuivi, et la feuille du noyau pour en changer ; '' si la série n'en propose pas. */
export function boutonObjectif(avecPct) {
  if (!KB.objectifs.liste().length) return '';
  const o = KB.objectifs.actif(), pct = Math.floor(o.pct);
  return '<button class="but" type="button" data-kb="objectifs" aria-haspopup="dialog" aria-label="Mon objectif : ' + esc(o.nom) + ', ' + pct + ' %. Changer">' +
    ico(!o.owned ? 'i-graine' : o.manque ? 'i-pousse' : 'i-fleur', 'petit') + '<span><span class="but-long">' + esc(o.nom) + '</span><span class="but-court">' + esc(o.court) + '</span></span>' + (avecPct ? '<b>' + pct + ' %</b>' : '') + ico('i-chevron', 'chevron') + '</button>';
}

/** Le semis : une pousse par carte du classeur ; il lui manque une feuille tant qu'un tirage est à trouver. */
function svgSemis() {
  const plants = KB.objectifs.cartes();
  const cols = 18, cell = 18, rows = Math.ceil(plants.length / cols);
  const W = cols * cell, H = rows * cell + 2;
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">';
  for (let r = 0; r < rows; r++) s += '<line class="rang" x1="2" x2="' + (W - 2) + '" y1="' + ((r + 1) * cell - 1.5) + '" y2="' + ((r + 1) * cell - 1.5) + '"/>';
  plants.forEach(function (c, k) {
    const x = (k % cols) * cell + cell / 2, y = Math.floor(k / cols) * cell + cell - 1.5;
    if (!c.qty) { s += '<ellipse class="graine-v" cx="' + x + '" cy="' + (y - 2.1) + '" rx="2.4" ry="1.7"/>'; return; }
    const h = 2.4 + Math.min(c.qty, 7) * 1.5;
    s += '<path class="pousse" d="M' + x + ' ' + y + 'V' + (y - h).toFixed(1) + '"/>' +
      '<path class="pousse-f" d="M' + x + ' ' + (y - h + 1.2).toFixed(1) + 'c-1.6-.1-3.5-1.3-3.9-3.3c2-.1 3.6 1.2 3.9 3.3z' +
      (aTrouver(c) ? '' : 'M' + x + ' ' + (y - h + .5).toFixed(1) + 'c1.5-.3 3.2-1.7 3.4-3.7c-2 .2-3.3 1.7-3.4 3.7z') + '"/>';
  });
  return s + '</svg>';
}

export function ligne(lbl, val, cls) {
  return '<div class="ligne ' + (cls || '') + '"><dt>' + lbl + '</dt><span class="pointilles" aria-hidden="true"></span><dd>' + val + '</dd></div>';
}

/** Le classeur que montre l'accueil, et le moyen d'en changer (noyau : data-kb="choisir-classeur"). */
function choixClasseur() {
  const ici = K.mesClasseurs.find(function (x) { return x.courant; }) || K.mesClasseurs[0];
  return '<button class="classeur-affiche" type="button" data-kb="choisir-classeur" aria-haspopup="dialog">' +
    '<span class="ca-dos" aria-hidden="true" style="background:' + ici.fond + ';color:' + ici.couverture.ink + '">' + esc(serie.code) + '</span>' +
    '<span class="ca-txt"><small>Classeur affiché' + (serie.accueil === K.niveau ? ' · celui de l’accueil' : '') + '</small><b>' + esc(K.niveauTitre) + '</b></span>' +
    '<span class="ca-go">Changer' + ico('i-suiv') + '</span></button>';
}

VUES.accueil = function () {
  const t = totaux(), o = KB.objectifs.actif(), pct = Math.floor(o.pct);
  const possedees = cartes.filter(function (c) { return c.qty > 0; });
  const chere = possedees.slice().sort(function (a, b) { return b.price - a.price || a.index - b.index; })[0];
  const repetee = possedees.slice().sort(function (a, b) { return b.qty - a.qty || a.index - b.index; })[0];
  const derniere = possedees.slice().sort(function (a, b) { return (b.lastAt || '').localeCompare(a.lastAt || '') || b.seq - a.seq || b.index - a.index; })[0];
  // Groupé par tranches au-delà de 8 exemplaires (KB.repartition) : une ligne par quantité ne tient plus.
  const qs = KB.repartition(possedees);
  const max = Math.max.apply(null, [1].concat(qs.map(function (q) { return q.n; })));
  const pm = prochaineATrouver(0);

  function piece(c, lbl, val) {
    return '<a class="piece" href="#/carte/' + c.index + '"><span class="monture"><img src="' + src(c) + '" alt="" width="444" height="620" loading="lazy">' + BANDES + '</span>' +
      '<span class="piece-leg"><small>' + lbl + '</small><b>' + esc(c.name) + '</b><span>' + val + '</span></span></a>';
  }

  return '' +
    '<header class="tete">' +
    '  <div>' + motSymbole() + '<p class="surtitre" style="margin:8px 0 0">Herbier de collection</p></div>' +
    '  <p class="tete-date"><b>' + dateFr(AUJOURDHUI, true) + '</b>' + esc(serie.name) + ' · ' + serie.code + '</p>' +
    '</header>' +
    choixClasseur() +
    '<section class="semis-bloc" aria-label="Progression">' +
    '  <div class="progres">' +
    '    <p class="progres-pct" aria-label="Progression : ' + pct + ' %">' + pct + '<small> %</small></p>' +
    '    <div class="progres-txt">' + (boutonObjectif() || '<p class="surtitre">Progression</p>') + '<p><b>' + o.owned + ' / ' + o.total + '</b> ' + (o.cle ? '· ' + o.manque + ' à trouver' : 'cartes différentes') + '</p></div>' +
    '  </div>' +
    '  <a class="semis" href="#/classeur/1" aria-label="Le semis : une pousse par carte détenue. Ouvrir le classeur.">' + svgSemis() + '</a>' +
    '  <p class="semis-legende"><span><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M7 13V6" stroke="#3E6837" stroke-width="1.3" stroke-linecap="round"/><path d="M7 7C5 7 3.4 5.6 3 3.6C5 3.6 6.6 5 7 7ZM7 6.4C7.6 4.6 9 3.2 11 3C10.8 5 9.4 6.2 7 6.4Z" fill="#3E6837"/></svg>pousse = carte détenue</span><span>hauteur = exemplaires</span><span><svg viewBox="0 0 14 14" aria-hidden="true"><ellipse cx="7" cy="9" rx="3" ry="2.2" fill="none" stroke="#857A6B" stroke-width="1.1"/></svg>graine = manquante</span>' +
    (KB.objectifs.cartes().some(function (c) { return KB.objectifs.manque(c).length; }) ? '<span><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M7 13V6" stroke="#3E6837" stroke-width="1.3" stroke-linecap="round"/><path d="M7 7C5 7 3.4 5.6 3 3.6C5 3.6 6.6 5 7 7Z" fill="#3E6837"/></svg>une feuille = tirage à trouver</span>' : '') + '</p>' +
    '</section>' +
    '<section class="registre" aria-labelledby="t-reg"><h2 id="t-reg">Registre de l’herbier</h2><dl>' +
    ligne('Cartes différentes', t.distinct + ' <small>/ ' + t.catalogue + '</small>') +
    ligne('dont en un seul exemplaire', t.singles, 'sous') +
    ligne('Exemplaires', ent(t.qty)) +
    ligne('Cartes en double', t.dupCards) +
    ligne('leurs exemplaires en double', ent(t.dupCopies), 'sous') +
    ligne('Exemplaires en trop', ent(t.trop)) +
    ligne(o.cle ? 'À trouver · ' + esc(o.nom) : 'Manquantes', ent(o.manque)) +
    ligne('Valeur', eur(t.val), 'valeur') +
    '</dl></section>' +
    (chere ? '<div class="rubrique"><h2>Pièces remarquables</h2></div>' +
    '<div class="pieces">' +
    piece(chere, 'La plus chère', eur(chere.price)) +
    piece(repetee, 'La plus répétée', '×' + repetee.qty) +
    piece(derniere, 'Dernière arrivée', dateFr(derniere.lastAt)) +
    '</div>' : '') +
    '<div class="rubrique"><h2>Par nombre d’exemplaires</h2><small>en cartes</small></div>' +
    '<figure class="graphe">' +
    qs.map(function (q, i) {
      const v = q.n;
      return '<div class="barre" style="--i:' + i + '"><span class="barre-lbl">' + q.court + ' <small>' + (q.max > 1 ? 'exemplaires' : 'exemplaire') + '</small></span>' +
        '<span class="barre-pied"><span class="barre-tige" style="width:calc((100% - 34px) * ' + (v / max).toFixed(4) + ');--i:' + i + '"></span><span class="barre-val">' + v + '</span></span></div>';
    }).join('') +
    '<figcaption>Cartes détenues 1 fois, 2 fois… groupées au-delà de 8. Une seule teinte : la longueur dit tout.</figcaption></figure>' +
    (pm ? '<a class="raccourci" href="#/classeur/' + pm.page + '">' + ico('i-manquante', 'grand') + '<div><b>Prochaine à récolter</b><small>n° ' + p3(pm.carte.index) + ' · ' + esc(pm.carte.name) + ' — page ' + pm.page + '</small></div>' + ico('i-suiv') + '</a>' : '');
};

/** Un nombre stable tiré d'une clé : la même plante, la même taille de livre à chaque visite. */
export function empreinte(cle) {
  let h = 7;
  for (let i = 0; i < cle.length; i++) h = (h * 31 + cle.charCodeAt(i)) >>> 0;
  return h;
}
