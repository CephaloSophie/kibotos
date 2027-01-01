/** Mes séries et Mes classeurs : un rayon de cartouches. */
import { $, K, cogner, esc, nums, plural, reduced } from '../outils.js';
import { RAYONS, state } from '../donnees.js';
import { runs } from '../pixels.js';
import { ic } from '../sprites.js';
import { MOUNT, VIEWS } from '../registre.js';
import { cur, go } from '../adresse.js';

/* Mes séries et Mes classeurs : le rayon de cartouches.
   Chaque classeur est une cartouche rangée par la tranche, à la couleur de sa couverture.
   Celle du centre se retourne et montre son étiquette ; « Ouvrir » l'enfonce dans la console.
   KB.rayon mesure le défilement, styles.css (« Le rayon ») en fait un sprite qui pivote. */
const VIE = 12;               // les crans de la barre de vie
export let rayon = null;           // ce que rend KB.rayon, pour l'écran affiché
let auRayon = null;         // les clés rangées : rien ne se redessine tant qu'elles ne changent pas

function lum(hex) {
  const h = hex.replace('#', '');
  return [0, 2, 4].map(function (i) {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }).reduce(function (s, c, i) { return s + c * [0.2126, 0.7152, 0.0722][i]; }, 0);
}
function glowOf(t) { return lum(t.from) > lum(t.accent) ? t.from : t.accent; } // la plus lumineuse : lisible sur l'écran noir

function mesLivres() { return cur.name === 'series' ? K.mesSeries : K.mesClasseurs; }
/** Le code qui ouvre une cartouche ; le noyau n'en donne pas pour le classeur déjà affiché. */
function codeOuvrir(c) { return c.kb || 'classeur:' + c.id + ':' + (c.niveau || 1); }

/** Le blason d'une série : une petite créature de pixels tirée de son identifiant, toujours la même. */
function blason(id) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0;
  // Une moitié, qu'on retourne. Chaque rangée garde ce qui fait une créature : tête pleine, yeux, pattes.
  const tire = function (motifs) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; return motifs[h % motifs.length]; };
  const rangees = [
    tire(['...#..', '..#...', '.....#', '.#....', '....#.']),
    tire(['....##', '...###', '..#.##', '.#..##']),
    tire(['..####', '...###', '.#####']),
    tire(['.##.##', '.#..##', '.##..#']),
    tire(['######', '.#####', '#.####']),
    tire(['#.####', '#..###', '######', '..####']),
    tire(['#..#..', '..##..', '#.#..#', '...#.#']),
    tire(['..#...', '.#....', '...##.', '.##..#'])
  ].map(function (r) { return r + r.split('').reverse().join('').slice(1); });
  return '<svg class="fa-blason" viewBox="0 0 11 8"><path d="' + runs(rangees, '#') + '" fill="currentColor"/></svg>';
}

function cartouche(c) {
  const t = c.couverture, v = c.voir, pleine = c.pct >= 100;
  const but = c.objectif ? c.objectif.nom : pleine ? 'Complet' : '';
  // Ni pleine avant 100 %, ni éteinte dès la première carte : la barre ne ment pas aux deux bouts.
  const vie = pleine ? VIE : c.owned ? Math.max(1, Math.min(VIE - 1, Math.round(c.pct * VIE / 100))) : 0;
  const score = (v.cartes ? '<span class="lcd-n"><b>' + c.owned + '</b>/' + c.total + '</span>' : '') + (v.pourcentage ? '<span class="lcd-p">' + c.pct + ' %</span>' : '');
  return '<li class="livre' + (c.favori ? ' favori' : '') + '" data-kb-livre="' + esc(c.cle) + '">' +
    '<button type="button" class="cart" data-kb="' + esc(codeOuvrir(c)) + '" aria-label="' + esc(KB.libelleClasseur(c)) + '" style="--from:' + t.from + ';--to:' + t.to + ';--cink:' + t.ink + ';--glow:' + glowOf(t) + ';--matiere:' + c.matiere + ';--vie:' + vie + '">' +
      '<span class="tranche"><span class="tr-titre">' + nums(esc(c.titre)) + '</span>' + (c.fois ? '<span class="tr-fois">' + esc(c.fois) + '</span>' : '') + '</span>' +
      '<span class="face">' +
        '<span class="fa-code">' + (v.code ? esc(c.code) : '') + '</span>' +
        '<span class="fa-txt">' + blason(c.id) + '<span class="fa-mots"><span class="fa-titre">' + nums(esc(c.titre)) + '</span>' + (c.sous ? '<span class="fa-sous">' + nums(esc(c.sous)) + '</span>' : '') + '</span></span>' +
        '<span class="lcd">' +
          (but ? '<span class="lcd-but">' + ic(pleine ? 'etoile' : 'drapeau') + '<span>' + esc(but) + '</span></span>' : '') +
          (score ? '<span class="lcd-score">' + score + '</span>' : '') +
          '<span class="lcd-vie"></span>' +
          (v.valeur ? '<span class="lcd-val">' + KB.eur(c.valueEur || 0) + '</span>' : '') +
        '</span>' +
      '</span>' +
      (c.fois ? '<span class="cart-fois">' + esc(c.fois) + '</span>' : '') +
      '<span class="cart-coeur">' + ic('coeur') + '</span>' +
    '</button></li>';
}

function ecranRayon(r) {
  const n = mesLivres().length;
  const compte = (r.name === 'classeurs' && KB.texteClasseurs()) || plural(n, 'série suivie', 'séries suivies');
  return '' +
    '<div class="biblio">' +
      '<header class="bi-tete"><h1 class="ttl-xl">' + RAYONS[r.name] + '</h1><p class="bi-compte">' + nums(esc(compte)) + '</p></header>' +
      (n > 1 ? barreRayon(r.name) : '') +
      '<div class="vitrine"><ul class="rayon" id="rayon"></ul><p class="bi-vide" id="biVide" role="status"></p></div>' +
      '<div class="console" id="console">' +
        '<span class="co-fente" aria-hidden="true"></span><span class="co-led" aria-hidden="true"></span>' +
        '<button type="button" class="co-b" id="coCoeur">' + ic('coeur') + '<span>Favori</span></button>' +
        '<button type="button" class="btn btn-yel" id="coOuvrir">' + ic('cartouche') + '<span>Ouvrir</span></button>' +
        '<button type="button" class="co-b" id="coCouv" aria-haspopup="dialog">' + ic('palette') + '<span>Couverture</span></button>' +
      '</div>' +
    '</div>';
}
VIEWS.series = VIEWS.classeurs = ecranRayon;

/** Une seule ligne : chercher, filtrer, trier. La recherche dépliée prend la place des deux autres. */
function barreRayon(quoi) {
  const q = KB.bibliotheque.etat().q;
  state.cherche = state.cherche || !!q;
  return '<div class="bi-barre' + (state.cherche ? ' cherche' : '') + '" id="biBarre">' +
    '<button type="button" class="bi-loupe" data-act="chercher" data-biblio-chercher aria-expanded="' + state.cherche + '" aria-label="Chercher un classeur">' + ic('loupe', 'lo-ouvrir') + ic('croix', 'lo-fermer') + '</button>' + KB.mur.bouton('bi-loupe bi-mur', 'ic') +
    '<input class="bi-q" id="biQ" type="search" data-biblio-q autocomplete="off" spellcheck="false" enterkeyhint="search" placeholder="Nom ou code" aria-label="Chercher un classeur par nom ou code" value="' + esc(q) + '">' +
    '<div class="bi-filtres" role="group" aria-label="Filtrer les classeurs">' +
      KB.bibliotheque.filtres(quoi).map(function (f) {
        return '<button type="button" class="bi-f" data-act="filtrer" data-biblio-filtre="' + f.cle + '" aria-pressed="' + f.actif + '"><span>' + f.nom + '</span><b>' + f.n + '</b></button>';
      }).join('') +
    '</div>' +
    '<button type="button" class="bi-tri" data-act="trier" data-biblio-tri><span class="opt-k">Tri</span><span class="bi-tri-v" id="biTri"></span></button>' +
  '</div>';
}

/** L'état de la ligne et les comptes ; le champ de recherche, lui, n'est jamais redessiné. */
export function peindreBarre() {
  if (!$('#biBarre')) return;
  KB.bibliotheque.filtres(cur.name).forEach(function (f) {
    const b = $('[data-biblio-filtre="' + f.cle + '"]');
    if (!b) return;
    b.setAttribute('aria-pressed', String(f.actif));
    $('b', b).textContent = f.n;
    if (f.actif) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
  const tri = KB.bibliotheque.tris().find(function (t) { return t.actif; });
  $('#biTri').textContent = tri.nom;
  $('.bi-tri').setAttribute('aria-label', 'Tri : ' + tri.nom + ' (changer)');
}

export function peindreRayon() {
  const liste = KB.bibliotheque.liste(cur.name), cles = liste.map(function (c) { return c.cle; }).join();
  if (cles === auRayon && liste.length) return; // liste vide : la phrase, elle, change à chaque lettre
  const premier = auRayon === null, ul = $('#rayon');
  auRayon = cles;
  ul.innerHTML = liste.map(cartouche).join('');
  $('#biVide').innerHTML = liste.length ? '' : ic('question') + '<span>' + nums(esc(KB.bibliotheque.vide(cur.name))) + '</span>';
  if (!liste.length) brancherConsole(null);
  rayon.maj();
  if (premier || reduced()) return;
  // Les cartouches retombent dans le rayon, du centre vers les bords.
  ul.classList.remove('range');
  void ul.offsetWidth;
  ul.classList.add('range');
  clearTimeout(ul.kbFin);
  ul.kbFin = setTimeout(function () { ul.classList.remove('range'); }, 520);
}

/** Les trois boutons de la console valent pour la cartouche du centre. */
function brancherConsole(c) {
  const ouvrir = $('#coOuvrir'), couv = $('#coCouv'), coeur = $('#coCoeur');
  [ouvrir, couv, coeur].forEach(function (b) { b.disabled = !c; });
  if (!c) return;
  ouvrir.dataset.kb = codeOuvrir(c);
  ouvrir.setAttribute('aria-label', 'Ouvrir ' + c.titre);
  couv.dataset.kb = 'couverture:' + c.id + ':' + (c.niveau || 1);
  couv.setAttribute('aria-label', 'Couverture de ' + c.titre);
  coeur.dataset.kb = 'favori:' + c.cle;
  coeur.setAttribute('aria-label', 'Favori : ' + c.titre);
  coeur.setAttribute('aria-pressed', String(c.favori));
}

export function livre(cle) { return mesLivres().find(function (c) { return c.cle === cle; }); }

/** « Ouvrir » : la cartouche entre dans la console, puis seulement le classeur se charge. */
export function inserer(c) {
  const el = $('.livre.est-centre'), suite = function () {
    if (c.courant) go('#/classeur/1'); else KB.aller(c.kb);
  };
  if (reduced()) { suite(); return; }
  if (el.classList.contains('inseree')) return;
  el.classList.add('inseree');
  $('#console').classList.add('chargee');
  setTimeout(function () { KB.vibrer(12); }, 240);
  setTimeout(suite, 420);
}

export function pousserRayon(pas) {
  const el = $('.livre.est-centre');
  if (el && (pas > 0 ? el.nextElementSibling : el.previousElementSibling)) rayon.aller(pas);
  else cogner($('.vitrine'), pas);
}
export function reglerRayon(choix) {
  KB.bibliotheque.regler(choix, cur.name);
  peindreBarre();
  peindreRayon();
}
export function filtreVoisin(pas) {
  if (!$('#biBarre') || state.cherche) return;
  const f = KB.bibliotheque.filtres(cur.name), i = f.findIndex(function (x) { return x.actif; });
  reglerRayon({ filtre: f[(i + pas + f.length) % f.length].cle });
}

MOUNT.series = MOUNT.classeurs = function (r) {
  auRayon = null;
  rayon = KB.rayon($('#rayon'), { memoire: r.name, centre: function (cle) { brancherConsole(livre(cle)); } });
  peindreBarre();
  peindreRayon();
  const q = $('#biQ');
  if (!q) return;
  q.addEventListener('input', function () { reglerRayon({ q: q.value }); });
  q.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') q.blur(); // le clavier du téléphone laisse voir le rayon
    if (e.key === 'Escape') { e.stopPropagation(); $('[data-biblio-chercher]').click(); }
  });
};
