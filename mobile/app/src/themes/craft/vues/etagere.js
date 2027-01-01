/** Mes séries et Mes classeurs : des carnets sur une étagère. */
import { $, $$, K, clamp, esc, ico, pct, pluriel, reduit } from '../outils.js';
import { TITRES, VUES } from '../registre.js';

// « Mes séries » : un carnet par série ; « Mes classeurs » : un par fois, chacun à sa couverture.
// Un carnet a deux faces, le dos et la couverture : styles.css l'écarte, le penche et le tourne d'après
// --d et --a, que KB.rayon écrit pendant le geste. Rien ici ne bouge un carnet.
export const Etagere = {
  quoi: 'classeurs', rayon: null, liste: [], carnets: {},
  html: function (quoi) {
    const B = KB.bibliotheque, series = quoi === 'series', n = (series ? K.mesSeries : K.mesClasseurs).length, plusieurs = n > 1;
    // Sans ligne de filtres, un filtre resté posé cacherait le seul carnet.
    if (!plusieurs) B.regler({ filtre: 'tous', q: '' }, quoi);
    this.quoi = quoi; this.carnets = {};
    const q = B.etat().q;
    return '<header class="tete tete--etagere"><div id="etTitre"' + (q ? ' hidden' : '') + '><h1 class="titre">' + TITRES[quoi] + '</h1>' +
        '<p class="main">' + esc(series ? pluriel(n, 'série suivie', 'séries suivies') : KB.texteClasseurs() || pluriel(n, 'classeur', 'classeurs')) + '</p></div>' +
        (plusieurs ? '<div class="recherche" id="etRecherche"' + (q ? '' : ' hidden') + '><label class="vh" for="champEtagere">Chercher un classeur par titre, série ou code</label>' + ico('loupe') +
          '<input id="champEtagere" type="search" data-biblio-q inputmode="search" autocomplete="off" enterkeyhint="search" placeholder="un titre, un code…" value="' + esc(q) + '"></div>' +
          '<button class="btn btn-reglages carre" type="button" data-biblio-chercher aria-expanded="' + !!q + '" aria-label="' + (q ? 'Fermer la recherche' : 'Chercher un classeur') + '">' + ico(q ? 'fermer' : 'loupe') + '</button>' + KB.mur.bouton('btn btn-reglages carre', 'ico-mur') : '') +
      '</header>' +
      (plusieurs ? '<div class="et-filtres" id="etFiltres" role="group" aria-label="Montrer">' + B.filtres(quoi).map(function (f) {
        return '<button class="et-filtre" type="button" data-biblio-filtre="' + f.cle + '" aria-pressed="' + f.actif + '">' + f.nom + ' <small>' + f.n + '</small></button>';
      }).join('') + '</div>' : '') +
      '<section class="etagere" id="etagere" aria-label="' + TITRES[quoi] + '">' +
        '<div class="rayon" id="rayon"></div>' +
        '<div class="et-vide"><span class="et-vide-carnets" aria-hidden="true"><i></i><i></i><i></i></span><p class="main" id="etVide" role="status"></p></div>' +
        '<div class="planche">' + (plusieurs ? '<button class="planche-tri" type="button" data-biblio-tri></button>' : '') + '</div>' +
      '</section>' +
      '<div class="et-gestes" id="etGestes">' +
        '<button class="btn btn--encre" type="button">' + ico('classeur') + 'Ouvrir</button>' +
        '<button class="btn" type="button" aria-haspopup="dialog">' + ico('palette') + 'Couverture</button>' +
        '<button class="btn btn-coeur carre" type="button">' + ico('coeur') + '</button></div>';
  },
  apres: function () {
    const self = this;
    this.rayon = KB.rayon($('#rayon'), { memoire: this.quoi, centre: function (cle, livre) { self.presenter(cle, livre); } });
    this.ranger(false);
  },
  /** Le carnet du centre reçoit les trois gestes, et le seul arrêt du clavier dans le rayon. */
  presenter: function (cle, livre) {
    const c = this.liste.filter(function (x) { return x.cle === cle; })[0], n = c.id + ':' + (c.niveau || 1);
    const b = $('#etGestes').children, nom = c.titre + (c.sous ? ', ' + c.sous : '');
    b[0].setAttribute('data-kb', livre.dataset.kb); b[0].setAttribute('aria-label', 'Ouvrir ' + nom);
    b[1].setAttribute('data-kb', 'couverture:' + n); b[1].setAttribute('aria-label', 'Couverture de ' + nom);
    b[2].setAttribute('data-kb', 'favori:' + cle); b[2].setAttribute('aria-label', 'Favori : ' + nom); b[2].setAttribute('aria-pressed', c.favori);
    const avant = $('.livre[tabindex="0"]'), auClavier = avant && avant === document.activeElement;
    if (avant) avant.tabIndex = -1;
    livre.tabIndex = 0;
    // Aux flèches, Entrée doit ouvrir le carnet qu'on voit de face, pas celui d'où l'on vient.
    if (auClavier) livre.focus({ preventScroll: true });
  },
  /** Pose les carnets dans l'ordre : ceux qui restent glissent à leur place, les autres descendent sur la planche. */
  ranger: function (anime, versLeDebut) {
    const r = $('#rayon'), self = this, places = {};
    if (anime) $$('.livre', r).forEach(function (l) { places[l.dataset.kbLivre] = l.getBoundingClientRect().left; });
    this.liste = KB.bibliotheque.liste(this.quoi);
    r.textContent = '';
    this.liste.forEach(function (c) { r.appendChild(self.carnets[c.cle] || (self.carnets[c.cle] = carnet(c))); });
    this.rayon.maj();
    if (versLeDebut && this.liste.length) this.rayon.aller(this.liste[0].cle, 'auto');
    $('#etagere').classList.toggle('est-vide', !this.liste.length);
    $('#etVide').textContent = this.liste.length ? '' : KB.bibliotheque.vide(this.quoi);
    const tri = $('[data-biblio-tri]');
    if (tri) tri.innerHTML = '<span>' + ico('trier') + 'Tri : ' + KB.bibliotheque.tris().filter(function (t) { return t.actif; })[0].nom + '</span>';
    if (!anime || reduit()) return;
    $$('.livre', r).forEach(function (l) {
      const x = l.getBoundingClientRect().left, d = places[l.dataset.kbLivre];
      if (x < -90 || x > window.innerWidth + 50) return;
      l.animate(d === undefined ? { transform: ['translateY(-22px)', 'none'], opacity: [0, 1] } : { transform: ['translateX(' + clamp(d - x, -260, 260) + 'px)', 'none'] },
        { duration: 360, easing: 'cubic-bezier(.3,.7,.2,1)' });
    });
  },
  regler: function (choix) {
    KB.bibliotheque.regler(choix, this.quoi);
    this.ranger(true);
    this.majFiltres();
  },
  trier: function () {
    const t = KB.bibliotheque.tris(), i = t.findIndex(function (x) { return x.actif; });
    KB.bibliotheque.regler({ tri: t[(i + 1) % t.length].cle }, this.quoi);
    this.ranger(true, true);
  },
  majFiltres: function () {
    KB.bibliotheque.filtres(this.quoi).forEach(function (f) {
      const b = $('[data-biblio-filtre="' + f.cle + '"]');
      if (b) { b.setAttribute('aria-pressed', f.actif); b.lastChild.textContent = f.n; }
    });
  },
  chercher: function (ouvert) {
    const b = $('[data-biblio-chercher]'), champ = $('#champEtagere');
    $('#etRecherche').hidden = !ouvert; $('#etTitre').hidden = ouvert;
    b.setAttribute('aria-expanded', ouvert);
    b.setAttribute('aria-label', ouvert ? 'Fermer la recherche' : 'Chercher un classeur');
    b.innerHTML = ico(ouvert ? 'fermer' : 'loupe');
    if (ouvert) { champ.focus(); return; }
    b.focus({ preventScroll: true });
    if (champ.value) { champ.value = ''; this.regler({ q: '' }); }
  },
  /** Un cœur posé ou retiré : le carnet change, puis rejoint les favoris, en tête. */
  coeur: function (cle) {
    delete this.carnets[cle];
    this.ranger(true);
    this.majFiltres();
  }
};
/** Un carnet cousu : son dos toilé et sa couverture étiquetée, aux couleurs choisies par le collectionneur. */
function carnet(c) {
  const v = c.voir, g = c.cle.split('').reduce(function (h, x) { return (h * 31 + x.charCodeAt(0)) % 9973; }, 7);
  const fois = c.fois ? '<span class="fois">' + c.fois + '</span>' : '', signet = c.courant ? '<i class="signet"></i>' : '';
  const coeur = c.favori ? ico('coeur', 'feutre') : '', p = '<b class="chiffre">' + pct(c.pct) + '</b>';
  const code = [v.code ? esc(c.code) : '', v.valeur ? KB.eur(c.valueEur || 0) : ''].filter(Boolean).join(' · ');
  const b = document.createElement('button');
  b.type = 'button'; b.tabIndex = -1;
  b.className = 'livre' + (c.total && c.owned >= c.total ? ' livre--fini' : '') + (c.objectif ? ' livre--vise' : '');
  b.dataset.kbLivre = c.cle;
  // Le noyau ne donne pas de code au classeur déjà affiché : le sien mène à sa page 1.
  b.dataset.kb = c.kb || 'classeur:' + c.id + ':' + (c.niveau || 1);
  b.setAttribute('aria-label', KB.libelleClasseur(c));
  if (c.courant) b.setAttribute('aria-current', 'true');
  // Un carnet a l'épaisseur de sa série ; son format et son aplomb lui sont propres.
  b.style.cssText = '--fond:' + c.fond + ';--fil-c:' + c.couverture.accent + ';--p:' + c.pct + '%;--ep:' + (32 + Math.min(1, c.total / 200) * 7).toFixed(1) + 'px;--format:' + (1 - (g % 4) * 0.022).toFixed(3) + ';--biais:' + ((g % 7 - 3) * 0.28).toFixed(2) + 'deg;--frise:var(--frise-' + (g % 3 + 1) + ')';
  b.innerHTML = '<span class="livre-pose"><span class="livre-tour">' +
    '<span class="dos"><i class="couture"></i><span class="dos-titre"><b>' + esc(c.titre) + '</b>' + fois + '</span>' + (v.pourcentage ? '<span class="dos-pied">' + p + '</span>' : '') + coeur + signet + '</span>' +
    '<span class="couv"><i class="couv-frise"></i><span class="couv-titre"><b>' + esc(c.titre) + '</b>' + (c.sous ? '<span class="main">' + esc(c.sous) + '</span>' : '') +
      (code || fois ? '<span class="couv-code"><span class="typo">' + code + '</span>' + fois + '</span>' : '') + '</span>' +
      '<span class="couv-cote">' + (c.objectif ? '<span class="couv-objectif">' + esc(c.objectif.nom) + '</span>' : '') + (v.pourcentage ? p : '') + (v.cartes ? '<small>' + c.owned + ' / ' + c.total + '</small>' : '') + '<i class="metre"></i></span>' + coeur + signet + '</span>' +
    '</span></span>';
  return b;
}
VUES.series = { html: function () { return Etagere.html('series'); }, apres: function () { Etagere.apres(); } };
VUES.classeurs = { html: function () { return Etagere.html('classeurs'); }, apres: function () { Etagere.apres(); } };
