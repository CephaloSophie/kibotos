/** Mes séries et Mes classeurs : des stèles dans la dune. */
import { $, $$, K, esc, ic, pluriel, reduit } from '../outils.js';
import { PIGMENTS, sceauHTML } from '../sceau.js';
import { ruisseler } from '../grains.js';
import { scene } from '../page.js';

/* II · Mes séries, III · Mes classeurs : le champ de fouilles.
   Des stèles dressées dans le sable, vues par la tranche ; celle du milieu s'en dégage, pivote et
   montre sa face. Chacune sort du sable d'autant que son classeur est rempli (--p) : la ligne des
   sommets se lit comme un avancement. « Mes séries » en dresse une par série, « Mes classeurs » une par fois. */
let champ = null; // l'étagère affichée : { quoi, rayon, liste }
// La crête du premier plan : un creux au pied de la stèle du milieu, le déblai rejeté de part et d'autre.
const CRETE = 'M0 24C90 14 190 36 262 27 296 25 312 15 330 15c20 0 28 15 74 16 30 1 62 1 92 0 44-1 52-13 72-13 24 0 34 8 76 9 90 3 166-16 256-5';
const LOINTAIN = '<svg class="lointain" viewBox="0 0 900 120" aria-hidden="true"><path d="M0 62C120 20 210 30 330 58s190 30 300-2 180-34 270-8v72H0Z"/><path d="M0 92c90-24 190-28 300-6s210 16 330-10 190-14 270 2v42H0Z"/></svg>';
const DUNE = '<svg class="dune" viewBox="0 0 900 380" aria-hidden="true"><defs>' +
  '<linearGradient id="dune-fond" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E3CBA3"/><stop offset=".16" stop-color="#EBD9BB"/><stop offset=".5" stop-color="#F2E8D8"/></linearGradient>' +
  '<linearGradient id="dune-poudre" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E3CBA3" stop-opacity="0"/><stop offset="1" stop-color="#E3CBA3" stop-opacity=".62"/></linearGradient>' +
  '<linearGradient id="dune-ombre" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1E2759" stop-opacity=".34"/><stop offset="1" stop-color="#1E2759" stop-opacity="0"/></linearGradient>' +
  '<filter id="dune-flou" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5"/></filter></defs>' +
  '<path fill="url(#dune-poudre)" d="M0 6H900V40H0Z"/>' +
  '<path fill="url(#dune-fond)" d="' + CRETE + 'V380H0Z"/>' +
  '<path class="dune-ombre" fill="url(#dune-ombre)" filter="url(#dune-flou)" d="M362 33h176L396 128H128Z"/>' +
  '<path class="dune-crete" d="' + CRETE + '"/>' +
  '<path class="dune-rides" d="M150 62c60-9 120 8 190 1s110-11 180-3 130 7 220-3M210 88c70-8 110 7 170 1s120-9 200-1 90 4 130 0M120 134c80-8 160 8 240 1s130-9 200-2 150 6 210-2"/></svg>';
// Un carré de fouille vide : quatre piquets, une corde, rien dedans.
const CARRE = '<svg class="carre" viewBox="0 0 168 74" aria-hidden="true"><path class="carre-corde" d="M34 22h100l20 38H14Z"/><path d="M34 12v14M134 12v14M14 48v18M154 48v18"/><path class="carre-rides" d="M44 34c14-4 26 4 40 0s26-4 40 0M36 46c16-4 30 4 48 0s30-4 48 0"/></svg>';

export function vueFouille(quoi) {
  const series = quoi === 'series', total = (series ? K.mesSeries : K.mesClasseurs).length;
  const note = series ? pluriel(total, 'série suivie', 'séries suivies') : KB.texteClasseurs();
  KB.bibliotheque.regler({ q: '' });
  scene.innerHTML = '<section class="vue vue-fouille">' +
    '<header><p class="heure-k"><span class="num">' + (series ? 'II' : 'III') + '</span><span class="fouille-note">' + esc(note) + '</span></p>' +
    '<h1 class="titre">' + (series ? 'Mes séries' : 'Mes classeurs') + '</h1></header>' +
    (total > 1 ? '<div class="outils" id="outils">' +
      '<button type="button" class="outil" data-action="chercher" data-biblio-chercher aria-expanded="false" aria-label="Chercher un classeur">' + ic('loupe') + '</button>' + KB.mur.bouton('outil', 'ic') +
      '<div class="tamis" id="tamis" role="group" aria-label="Filtrer"></div>' +
      '<button type="button" class="outil outil-tri" id="tri" data-action="trier" data-biblio-tri></button>' +
      '<label class="champ champ-stele">' + ic('loupe') + '<span class="vh">Chercher un classeur</span>' +
      '<input type="search" id="q-stele" data-biblio-q autocomplete="off" enterkeyhint="search" placeholder="Nom, série ou code">' +
      '<button type="button" class="champ-vider" data-action="fermer-recherche" aria-label="Fermer la recherche">' + ic('fermer') + '</button></label></div>' : '') +
    '<div class="chantier" id="chantier">' + LOINTAIN + '<div class="rayon" id="rayon"></div>' + DUNE + '<div class="pied" id="pied"></div></div></section>';
  champ = { quoi: quoi, liste: [], rayon: KB.rayon($('#rayon'), { memoire: quoi, centre: degager }) };
  const q = $('#q-stele');
  if (q) {
    q.addEventListener('input', function () { tamiser({ q: q.value }); });
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter') q.blur(); });
  }
  majOutils();
  dresser();
}
function entree(cle) { return champ.liste.find(function (c) { return c.cle === cle; }); }
/** Le classeur déjà affiché n'a pas de code (kb null) : le noyau mène alors à sa première page. */
function codeOuvrir(c) { return c.kb || 'classeur:' + c.id + ':' + (c.niveau || 1); }

function stele(c) {
  // Les douze couleurs d'origine ont leur pigment ; les autres couvertures gardent leurs teintes.
  const p = PIGMENTS[c.theme] || c.couverture || PIGMENTS.classique, v = c.voir;
  const compte = [v.cartes ? c.owned + ' / ' + c.total + (c.objectif ? '' : ' cartes') : '', v.valeur ? KB.eur(c.valueEur || 0) : ''].filter(Boolean).join(' · ');
  return '<button type="button" class="stele' + (c.favori ? ' favori' : '') + '" data-kb-livre="' + c.cle + '" data-kb="' + codeOuvrir(c) + '" aria-label="' + esc(KB.libelleClasseur(c)) + '"' +
    ' style="--p:' + (c.total ? c.owned / c.total : 0).toFixed(3) + ';--p-from:' + p.from + ';--p-to:' + p.to + ';--p-ink:' + p.ink + ';--p-accent:' + p.accent + ';--kb-matiere:' + c.matiere + '">' +
    '<span class="stele-place"><span class="stele-bloc">' +
    '<span class="stele-tranche">' + ic('coeur') + '<span class="stele-titre">' + esc(c.titre) + '</span></span>' +
    '<span class="stele-face">' + ic('coeur') +
    '<span class="stele-code">' + (v.code ? esc(c.code) : '') + '</span>' +
    '<span class="stele-nom">' + esc(c.titre) + '</span>' +
    (c.sous ? '<span class="stele-alias">' + esc(c.sous) + '</span>' : '') +
    '<span class="stele-chiffres">' + (v.pourcentage ? '<span class="stele-pct">' + c.pct + '<small> %</small></span>' : '<span></span>') + (c.fois ? '<span class="stele-runs">' + c.fois + '</span>' : '') + '</span>' +
    (compte ? '<span class="stele-compte">' + compte + '</span>' : '') +
    (c.objectif ? '<span class="stele-alias">' + esc(c.objectif.nom) + '</span>' : '') +
    (c.total && c.owned >= c.total ? sceauHTML('stele-sceau') : '') +
    '</span></span></span></button>';
}

/** Dresse les stèles que garde le tamis. Celles qui restent glissent à leur place, les autres montent du sable. */
export function dresser(force) {
  const el = $('#rayon'), liste = KB.bibliotheque.liste(champ.quoi), avant = {};
  function cles(l) { return l.map(function (c) { return c.cle; }).join(' '); }
  $('#chantier').classList.toggle('desert-plat', !liste.length);
  if (!liste.length) $('#pied').innerHTML = CARRE + '<p>' + esc(KB.bibliotheque.vide(champ.quoi)) + '</p>';
  if (!force && cles(liste) === cles(champ.liste)) return;
  $$('.stele-place', el).forEach(function (x) { avant[x.parentNode.dataset.kbLivre] = x.getBoundingClientRect().left; });
  champ.liste = liste;
  el.innerHTML = liste.map(stele).join('');
  champ.rayon.maj();
  if (!reduit.matches) ranger(el, avant);
}
function ranger(el, avant) {
  $$('.stele-place', el).forEach(function (x) {
    const ici = x.getBoundingClientRect().left, de = avant[x.parentNode.dataset.kbLivre], loin = Math.abs(ici - innerWidth / 2);
    if (loin > innerWidth) return;
    const reste = de !== undefined && Math.abs(de - ici) < innerWidth;
    x.animate([{ transform: reste ? 'translateX(' + (de - ici) + 'px)' : 'translateY(62%)' }, { transform: 'none' }],
      { duration: reste ? 380 : 520, delay: reste ? 0 : loin * .55, easing: 'cubic-bezier(.16, .84, .24, 1)', fill: 'backwards' });
  });
}

/** Une stèle arrive au milieu : son pied la suit, et le sable coule le long d'elle une fois le geste fini. */
let coulee = 0;
function degager(cle) {
  const c = entree(cle);
  $('#pied').innerHTML = '<button type="button" class="rond pied-coeur" data-kb="favori:' + c.cle + '" aria-pressed="' + c.favori + '" aria-label="Favori : ' + esc(c.titre) + '">' + ic('coeur') + '</button>' +
    '<button type="button" class="pierre pierre-ombre" data-kb="' + codeOuvrir(c) + '">Ouvrir</button>' +
    '<button type="button" class="pierre" data-kb="couverture:' + c.id + ':' + (c.niveau || 1) + '" aria-haspopup="dialog">' + ic('palette') + 'Couverture</button>';
  clearTimeout(coulee);
  coulee = setTimeout(function () {
    const face = $('.stele.est-centre .stele-face');
    if (!face) return;
    const r = face.getBoundingClientRect();
    ruisseler(r.left, r.right, $('#pied').getBoundingClientRect().top - 14);
  }, 180);
}

function majOutils() {
  const tamis = $('#tamis');
  if (!tamis) return;
  const x = tamis.scrollLeft, tri = KB.bibliotheque.tris().find(function (t) { return t.actif; });
  tamis.innerHTML = KB.bibliotheque.filtres(champ.quoi).map(function (f) {
    return '<button type="button" data-action="tamis" data-biblio-filtre="' + f.cle + '" aria-pressed="' + f.actif + '"><span>' + f.nom + '</span> <em>' + f.n + '</em></button>';
  }).join('');
  tamis.scrollLeft = x;
  $('#tri').innerHTML = ic('trier') + '<span>' + tri.nom + '</span>';
  $('#tri').setAttribute('aria-label', 'Ordre des classeurs : ' + tri.nom + '. Changer');
}
export function tamiser(choix) {
  KB.bibliotheque.regler(choix);
  majOutils();
  dresser();
}
export function chercherStele(on) {
  const q = $('#q-stele'), loupe = $('[data-biblio-chercher]');
  $('#outils').classList.toggle('cherche', on);
  loupe.setAttribute('aria-expanded', String(on));
  if (on) { q.focus(); return; }
  q.value = '';
  tamiser({ q: '' });
  loupe.focus({ preventScroll: true });
}
KB.bibliotheque.quandChange(function (cle, favori) {
  if (!$('#rayon')) return;
  majOutils();
  // Un cœur posé ne fait pas fuir la stèle sous le doigt : l'ordre attendra. Seul le tamis « Favoris » s'en ressent.
  if (KB.bibliotheque.etat().filtre === 'favoris') { dresser(); return; }
  const l = $('.stele[data-kb-livre="' + cle + '"]');
  if (!l) return;
  l.classList.toggle('favori', favori);
  l.setAttribute('aria-label', KB.libelleClasseur(entree(cle)));
});
