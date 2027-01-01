/** Mes séries et Mes classeurs : une serre de pots. */
import { $, $$, K, creer, esc, ico, reduit } from '../outils.js';
import { MONTER, VUES } from './registre.js';
import { empreinte } from './accueil.js';

/* Une espèce par série. `limbe` : la feuille couchée, de sa base (0,0) à sa pointe, en couples x, y pour quatre courbes.
   `port` : son angle avec l'horizontale ; `taille` : au pied puis au sommet ; `paires` : opposées, sinon alternes. */
const ESPECES = [
  { noeuds: 6, port: 26, taille: [1.05, .62], paires: false, limbe: [4, -9, 14, -10, 25, -3, 18, 5, 8, 7, 0, 0] },
  { noeuds: 11, port: 14, taille: [1.12, .3], paires: true, limbe: [6, -4, 15, -4, 23, 1, 15, 3, 6, 3, 0, 0] },
  { noeuds: 7, port: 48, taille: [.95, .66], paires: true, limbe: [5, -5, 15, -5, 23, 0, 15, 4, 5, 4, 0, 0] },
  { noeuds: 5, port: 30, taille: [1.1, .7], paires: true, limbe: [-2, -9, 13, -14, 22, 0, 14, 12, -1, 9, 0, 0] }
];
const PETALE = [-7, -5, -6, -14, 0, -17, 6, -14, 7, -5, 0, 0];

/** Pose un contour (des couples x, y) en un point, agrandi, tourné, et retourné si sens vaut -1. */
function poserForme(forme, x, y, taille, degres, sens) {
  const a = degres * Math.PI / 180, cos = Math.cos(a) * taille, sin = Math.sin(a) * taille;
  let d = 'M' + x.toFixed(1) + ' ' + y.toFixed(1);
  for (let i = 0; i < forme.length; i += 2) {
    d += (i % 6 ? ' ' : 'C') + (x + sens * (forme[i] * cos + forme[i + 1] * sin)).toFixed(1) + ' ' + (y - forme[i] * sin + forme[i + 1] * cos).toFixed(1);
  }
  return d + 'Z';
}

/** L'avancement d'un livre : la tige monte avec le pourcentage, ce qui reste à pousser est au crayon ; elle fleurit à 100 %. */
function croissance(c) {
  const e = ESPECES[empreinte(c.id) % ESPECES.length], part = c.total ? Math.min(1, c.owned / c.total) : 0;
  function point(t) { return [32 + 3.4 * Math.sin(t * 5.6) * (.3 + t), 121 - 98 * t]; }
  function tige(de, a) {
    let d = '';
    for (let k = 0; k <= 10; k++) { const p = point(de + (a - de) * k / 10); d += (k ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }
    return d;
  }
  let vives = '', promises = '';
  for (let i = 0; i < e.noeuds; i++) {
    const t = (i + .8) / e.noeuds, p = point(t), taille = e.taille[0] + (e.taille[1] - e.taille[0]) * t;
    const f = (e.paires || i % 2 ? poserForme(e.limbe, p[0], p[1], taille, e.port, 1) : '') + (e.paires || !(i % 2) ? poserForme(e.limbe, p[0], p[1], taille, e.port, -1) : '');
    if (t <= part) vives += f; else promises += f;
  }
  const bout = point(part);
  if (part === 1) for (let r = 0; r < 360; r += 72) vives += poserForme(PETALE, bout[0], bout[1], .95, r, 1);
  return '<svg class="plante" viewBox="0 0 64 124" aria-hidden="true"><path class="pl-terre" d="M8 122C20 120.4 44 123.4 56 121.6"/>' +
    (part < 1 ? '<path class="pl-promise" d="' + tige(part, 1) + promises + '"/>' : '') +
    '<g class="pl-vive">' + (part ? '<path class="pl-tige" d="' + tige(0, part) + '"/><path d="' + vives + '"/>' : '') +
    '<circle' + (part === 1 ? ' class="pl-coeur"' : '') + ' cx="' + bout[0].toFixed(1) + '" cy="' + bout[1].toFixed(1) + '" r="' + (part === 1 ? 3.4 : 2.4) + '"/></g></svg>';
}

/** Le classeur affiché n'a pas de kb (KB.bibliotheque) : on l'ouvre comme les autres, sans recharger. */
function ouvrirKb(c) { return c.kb || 'classeur:' + c.id + ':' + (c.niveau || 1); }

/** Un livre du rayon : son dos, et sa couverture qui se découvre quand il en sort (styles.css, --ouvert). */
function livre(c) {
  const v = c.voir, h = empreinte(c.cle), dessin = croissance(c);
  const mesure = (v.pourcentage ? '<b>' + c.pct + '<small> %</small></b>' : '') + (v.cartes ? '<span>' + c.owned + ' / ' + c.total + '</span>' : '') +
    (c.objectif ? '<em>' + esc(c.objectif.nom) + '</em>' : '') + (v.valeur ? '<span>' + KB.eur(c.valueEur || 0) + '</span>' : '');
  return creer('<div class="livre' + (c.favori ? ' favori' : '') + '" data-kb-livre="' + c.cle + '">' +
    '<button class="tome" type="button" data-kb="' + ouvrirKb(c) + '" aria-label="' + esc(KB.libelleClasseur(c)) + '" style="--fond:' + c.fond + ';--encre:' + c.couverture.ink + ';--dore:' + c.couverture.accent + ';--retrait:' + h % 4 * 5 + 'px">' +
    (h % 5 < 2 ? '<svg class="brin" aria-hidden="true"><use href="#brin-' + h % 3 + '"/></svg>' : '') +
    '<svg class="signet" aria-hidden="true"><use href="#signet"/></svg>' +
    '<span class="dos"><span class="dos-etiq"><span>' + esc(c.titre) + '</span></span>' + dessin + '</span>' +
    '<span class="plat"><span class="plat-etiq">' + (v.code ? '<small>' + esc(c.code) + '</small>' : '') + '<b>' + esc(c.titre) + '</b>' + (c.sous ? '<i>' + esc(c.sous) + '</i>' : '') + '</span>' +
    '<span class="plat-bas">' + dessin + '<span class="plat-mesure">' + mesure + '</span></span>' +
    (c.fois ? '<span class="plat-fois">' + c.fois + '</span>' : '') + '</span></button></div>');
}

// La bibliothèque affichée : { quoi, livres (cle → élément), outils (KB.rayon) } ; null sur les autres écrans.
let biblio = null;
export function quitterBiblio() { biblio = null; }

function bibliotheque(quoi) {
  const seul = (quoi === 'series' ? K.mesSeries : K.mesClasseurs).length < 2;
  // Un seul livre : la ligne de filtres disparaît, un filtre retenu d'avant ne doit pas le cacher.
  if (seul) KB.bibliotheque.regler({ filtre: 'tous', q: '' });
  const q = KB.bibliotheque.etat().q;
  return '<div class="biblio">' +
    '<header class="tete"><div><p class="surtitre">La bibliothèque</p><h1 class="titre">Mes <em>' + (quoi === 'series' ? 'séries' : 'classeurs') + '</em></h1></div>' +
    (seul ? '' : '<button class="biblio-tri" type="button" data-act="biblio-tri" data-biblio-tri>' + ico('i-tri') + '<span><small>Rangés par</small><b id="tri-nom"></b></span></button>') + '</header>' +
    (seul ? '' : '<div class="biblio-outils' + (q ? ' cherche' : '') + '" id="outils"><div class="etiquettes" id="filtres" role="group" aria-label="Montrer"></div>' +
      '<div class="recherche" role="search">' + ico('i-loupe') + '<label class="vh" for="champ-biblio">Chercher un classeur par titre, série ou code</label>' +
      '<input id="champ-biblio" class="champ" type="search" data-biblio-q autocomplete="off" placeholder="Titre, série ou code" value="' + esc(q) + '"></div>' +
      '<button class="btn-rond" type="button" data-act="biblio-chercher" data-biblio-chercher aria-controls="champ-biblio">' + ico('i-loupe') + ico('i-fermer') + '</button>' + KB.mur.bouton('btn-rond', 'ico-mur') + '</div>') +
    '<section class="serre" aria-label="Le rayon">' + VERRIERE + '<div class="rayon" id="rayon"></div>' +
    '<p class="rayon-vide" id="rayon-vide" role="status" hidden></p><p class="cote" id="cote" aria-hidden="true"></p></section>' +
    '<div class="gestes" id="gestes"></div>' +
    (quoi === 'classeurs' && KB.texteClasseurs() ? '<p class="biblio-note">' + esc(KB.texteClasseurs()) + '</p>' : '') + '</div>';
}
VUES.series = function () { return bibliotheque('series'); };
VUES.classeurs = function () { return bibliotheque('classeurs'); };

/** Une verrière d'encre et de crayon, étirée à la hauteur qui reste ; les suspensions n'y pendent que s'il y a la place. */
const VERRIERE = '<svg class="verriere" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
  '<path class="vr-jour" d="M2 100V40C2 14 24 2 50 2S98 14 98 40V100Z"/>' +
  '<path class="vr-petit" d="M18 100V40M34 100V40M66 100V40M82 100V40M4 70H96M50 40L16 17M50 40L33 6M50 40L67 6M50 40L84 17"/>' +
  '<path class="vr-fer" d="M2 100V40C2 14 24 2 50 2S98 14 98 40V100M2 40H98M50 2V100M34 40C34 31 41 27 50 27S66 31 66 40"/></svg>' +
  '<svg class="suspension g" viewBox="0 0 80 150" aria-hidden="true"><use href="#suspension"/></svg><svg class="suspension d" viewBox="0 0 80 150" aria-hidden="true"><use href="#suspension"/></svg>';

// Une étagère sans livre : un pot où rien n'a encore levé.
const POT_VIDE = '<svg viewBox="0 0 86 74" aria-hidden="true"><ellipse class="terreau" cx="43" cy="25" rx="29" ry="4.6"/><path class="brin-tige" d="M43 24C42.6 19 43.4 15 43 11"/>' +
  '<path class="brin-feuilles" d="M43 13C38 13.4 34 10.6 33 5.4C38.4 5.2 42 8 43 13ZM43 11C43.4 6 47 2.6 52.6 2.4C52.6 7.8 49 10.8 43 11Z"/><path class="sp-pot" d="M10 24C30 28.6 56 28.6 76 24L74 34H12ZM15 34H71L64 73H22Z"/></svg>';

function majFiltres() {
  const f = $('#filtres');
  if (!f) return;
  const tenu = f.contains(document.activeElement) && document.activeElement.dataset.biblioFiltre, x = f.scrollLeft;
  f.innerHTML = KB.bibliotheque.filtres(biblio.quoi).map(function (o) {
    return '<button type="button" class="etiq-btn" data-act="biblio-filtre" data-biblio-filtre="' + o.cle + '" aria-pressed="' + o.actif + '">' + o.nom + ' <small>' + o.n + '</small></button>';
  }).join('');
  f.scrollLeft = x;
  if (tenu) $('[data-biblio-filtre="' + tenu + '"]', f).focus({ preventScroll: true });
  const tri = KB.bibliotheque.tris().find(function (t) { return t.actif; });
  $('#tri-nom').textContent = tri.nom;
  $('.biblio-tri').setAttribute('aria-label', 'Rangés par : ' + tri.nom + '. Changer de tri');
  const cherche = $('#outils').classList.contains('cherche'), loupe = $('[data-biblio-chercher]');
  loupe.setAttribute('aria-expanded', cherche);
  loupe.setAttribute('aria-label', cherche ? 'Fermer la recherche' : 'Chercher un classeur');
}

/** Le livre du milieu : ce qu'on peut en faire, et sa place au rayon. */
function majGestes(cle) {
  const liste = KB.bibliotheque.liste(biblio.quoi), i = liste.findIndex(function (c) { return c.cle === cle; }), c = liste[i];
  if (!c) return;
  $('#gestes').innerHTML = '<button type="button" class="btn-rond coeur" data-kb="favori:' + c.cle + '" aria-pressed="' + c.favori + '" aria-label="Favori : ' + esc(c.titre) + '">' + ico('i-favori') + '</button>' +
    '<button type="button" class="btn fleuri" data-kb="' + ouvrirKb(c) + '">' + ico('i-classeur') + 'Ouvrir</button>' +
    '<button type="button" class="btn" data-kb="couverture:' + c.id + ':' + (c.niveau || 1) + '" aria-haspopup="dialog">' + ico('i-palette') + 'Couverture</button>';
  $('#cote').textContent = (i + 1) + ' / ' + liste.length;
}

/** Range les livres de la liste : chaque élément est gardé, le rayon n'en redessine aucun. */
function garnirRayon() {
  const liste = KB.bibliotheque.liste(biblio.quoi), vide = $('#rayon-vide');
  $('#rayon').replaceChildren.apply($('#rayon'), liste.map(function (c) {
    if (!biblio.livres.has(c.cle)) biblio.livres.set(c.cle, livre(c));
    return biblio.livres.get(c.cle);
  }));
  vide.hidden = !!liste.length;
  if (!liste.length) vide.innerHTML = '<span>' + esc(KB.bibliotheque.vide(biblio.quoi)) + '</span>' + POT_VIDE;
  $('#gestes').classList.toggle('sans-livre', !liste.length);
  $('#cote').hidden = !liste.length;
  if (biblio.outils) biblio.outils.maj();
  majFiltres();
}

function sortirDuRayon(l) {
  if (l && !reduit()) $('.tome', l).animate({ '--ouvert': [0, 1] }, { duration: 520, easing: 'cubic-bezier(.3,.7,.2,1)' });
}

/** Filtrer, trier, chercher : les livres qui restent glissent à leur nouvelle place, les autres poussent du rayon. */
export function reglerBiblio(choix) {
  const avant = new Map(), centre = $('.livre.est-centre');
  function visibles() {
    return $$('.livre').map(function (l) { return [l, l.getBoundingClientRect().left]; }).filter(function (x) { return x[1] > -60 && x[1] < window.innerWidth + 20; });
  }
  if (!reduit()) visibles().forEach(function (x) { avant.set(x[0], x[1]); });
  KB.bibliotheque.regler(choix, biblio.quoi);
  garnirRayon();
  if (reduit()) return;
  visibles().forEach(function (x) {
    const de = avant.get(x[0]);
    if (de === x[1]) return;
    x[0].animate([de === undefined ? { transform: 'scaleY(.2)', opacity: 0 } : { transform: 'translateX(' + (de - x[1]) + 'px)' }, { transform: 'none', opacity: 1 }],
      { duration: 420, easing: 'cubic-bezier(.2,.85,.25,1)' });
  });
  const neuf = $('.livre.est-centre');
  if (neuf !== centre) sortirDuRayon(neuf);
}

export function ouvrirRecherche(oui) {
  $('#outils').classList.toggle('cherche', oui);
  const champ = $('#champ-biblio');
  if (oui) { majFiltres(); champ.focus(); return; }
  champ.value = '';
  if (KB.bibliotheque.etat().q) reglerBiblio({ q: '' }); else majFiltres();
}

function monterBiblio(quoi) {
  biblio = { quoi: quoi, livres: new Map(), outils: null };
  garnirRayon();
  let premier = true;
  biblio.outils = KB.rayon($('#rayon'), {
    memoire: quoi,
    centre: function (cle, l) {
      majGestes(cle);
      if (premier) sortirDuRayon(l);
      premier = false;
    }
  });
  const champ = $('#champ-biblio');
  if (champ) champ.addEventListener('input', function () { reglerBiblio({ q: champ.value }); });
}
MONTER.series = function () { monterBiblio('series'); };
MONTER.classeurs = function () { monterBiblio('classeurs'); };

// Le cœur : la feuille se glisse dans le livre. Il garde sa place ; seul le rayon des favoris se resserre.
KB.bibliotheque.quandChange(function (cle, oui) {
  if (!biblio) return;
  const l = biblio.livres.get(cle);
  if (l) l.classList.toggle('favori', oui);
  if (KB.bibliotheque.etat().filtre === 'favoris') setTimeout(function () { if (biblio) reglerBiblio({}); }, 360);
  else majFiltres();
});
