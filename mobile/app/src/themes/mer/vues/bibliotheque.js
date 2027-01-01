/** Mes séries et Mes classeurs : des livres sur la houle. */
import { $, $$, K, esc, eur, ico, mvtReduit, nb, pluriel } from '../outils.js';
import { totaux } from '../donnees.js';
import { coquilleSVG, lieuTexte, tete } from '../lieux.js';

/* ════════════════════ Écrans : mes séries (le récif), mes classeurs (le tombant) ════════════════════
   La bibliothèque du bord : des journaux debout derrière leur fargue, le rebord qui les retient par
   gros temps. La houle est immobile à l'écran, ce sont les livres qui la suivent en défilant : le CSS
   y pose chaque livre d'après --d, le SVG y plie la fargue, et tous deux lisent ces nombres. */
// En largeurs de dos : la hauteur de la houle, son pas (en radians), la place que le livre sorti prend à ses voisins.
const HOULE = { creux: .24, pas: 1.08, ecart: 1.62 };

function houle(x) { return HOULE.creux * (1 - Math.cos(HOULE.pas * x)); }

/* Le bas du rayon : la fargue de bois et son laiton, sur le sable du récif qui se perd dans le bleu. */
function fargueSVG() {
  let crete = 'M', rivets = '', x;
  for (x = -12; x <= 12; x += .25) crete += x + ' ' + houle(x).toFixed(3) + ' ';
  for (x = -11.6; x < 12; x += 2.9) rivets += '<circle cx="' + x.toFixed(1) + '" cy="' + (houle(x) + .34).toFixed(3) + '" r=".06"/>';
  function algues(x0, sens) {
    return [[0, .55], [.3, .72], [.62, .46], [-.28, .4]].map(function (a, i) {
      const bx = x0 + a[0] * sens, p = (i % 2 ? -.16 : .16) * sens;
      return '<path class="fargue__algue" stroke-width=".' + (i % 2 ? '08' : 13) + '" d="M' + bx + ' 1.1c' + p + ' ' + -a[1] * .35 + ' ' + -p + ' ' + -a[1] * .6 + ' ' + p * .4 + ' ' + -a[1] + '"/>';
    }).join('');
  }
  return '<svg class="fargue" viewBox="-12 -.2 24 2" aria-hidden="true">' +
    '<linearGradient id="sable-fond" gradientUnits="userSpaceOnUse" x1="0" y1=".15" x2="0" y2=".68"><stop stop-color="#C9B487"/><stop offset="1" stop-color="#4E7F88" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="algue-pied" gradientUnits="userSpaceOnUse" x1="0" y1=".55" x2="0" y2="1.1"><stop stop-color="#2FA59A"/><stop offset="1" stop-color="#0F6F72" stop-opacity="0"/></linearGradient>' +
    '<path class="fargue__sable" fill="url(#sable-fond)" d="' + crete + 'V2H-12Z"/><path class="fargue__bois" d="' + crete + '"/><path class="fargue__veine" d="' + crete + '"/>' +
    '<path class="fargue__laiton" d="' + crete + '"/><path class="fargue__reflet" d="' + crete + '"/><g class="fargue__rivets">' + rivets + '</g>' + algues(-3.75, 1) + algues(3.8, -1) + '</svg>';
}

function lienLivre(c) { return c.kb || 'classeur:' + c.id + ':' + (c.niveau || 1); }

/* Un journal de bord : son dos, sa couverture à angle droit, et le même niveau d'eau dans les deux. */
const TAILLES = [1, .95, .98, .925, .965];
function livreHTML(c) {
  const v = c.voir, eau = '<span class="livre__eau"></span>';
  const coeur = c.favori ? ico('i-coeur-plein', 'livre__coeur') : '', fois = c.fois ? '<span class="livre__fois num">' + c.fois + '</span>' : '';
  const perle = c.total && c.owned >= c.total ? '<span class="pastille" aria-hidden="true"></span>' : '';
  return '<div class="livre' + (c.couverture.light ? ' livre--clair' : '') + '" data-kb-livre="' + c.cle + '" ' +
      'style="--fond:' + c.fond + ';--encre-l:' + c.couverture.ink + ';--acc:' + c.couverture.accent + ';--to:' + c.couverture.to + ';--n:' + (c.total ? c.owned / c.total : 0).toFixed(3) + ';--taille:' + TAILLES[(c.titre.length + c.cle.charCodeAt(c.cle.length - 3)) % 5] + '">' +
    '<button type="button" class="livre__corps" data-kb="' + lienLivre(c) + '" aria-label="' + esc(KB.libelleClasseur(c)) + '">' +
      '<span class="dos">' + eau +
        '<span class="dos__haut">' + (v.code ? '<span class="dos__code">' + esc(c.code) + '</span>' : '') + fois + coeur + '</span>' +
        '<b class="dos__titre">' + esc(c.titre) + '</b>' +
        '<span class="dos__pied num">' + perle + (v.pourcentage ? c.pct + ' %' : v.cartes ? c.owned + '<br>/ ' + c.total : '') + '</span></span>' +
      '<span class="plat">' + eau +
        '<span class="plat__haut">' + (v.code ? '<span class="plat__code">' + esc(c.code) + '</span>' : '') + fois + coeur + '</span>' +
        '<b class="plat__titre">' + esc(c.titre) + '</b>' + (c.sous ? '<i class="plat__sous">' + esc(c.sous) + '</i>' : '') +
        '<span class="plat__pct num">' + c.pct + '<small> %</small>' + perle + '</span>' +
        '<span class="plat__compte num"><b>' + c.owned + ' / ' + c.total + '</b>' + (c.objectif ? ' ' + esc(c.objectif.nom) : '') + '</span></span>' +
    '</button></div>';
}

export function ecranBibliotheque(el, r) {
  const quoi = r.nom, biblio = KB.bibliotheque, tous = quoi === 'classeurs' ? K.mesClasseurs : K.mesSeries;
  const compte = quoi === 'classeurs' && KB.texteClasseurs() || pluriel(tous.length, quoi === 'classeurs' ? 'classeur' : 'série suivie', quoi === 'classeurs' ? 'classeurs' : 'séries suivies');
  el.innerHTML = tete(quoi) +
    '<div class="titre"><p class="kicker">' + lieuTexte(quoi) + '</p><h1>' + (quoi === 'classeurs' ? 'Mes classeurs' : 'Mes séries') + '</h1><p class="sous">' + esc(compte) + '</p></div>' +
    (tous.length > 1 ? '<div class="reglette">' +
      '<button type="button" class="bouton-rond" data-biblio-chercher aria-expanded="false" aria-label="Chercher un classeur">' + ico('i-loupe') + '</button>' + KB.mur.bouton('bouton-rond', 'ico') +
      '<button type="button" class="banc" data-biblio-tri></button>' +
      '<div class="reglette__filtres" role="group" aria-label="Filtrer les classeurs"></div>' +
      '<label class="recherche__champ">' + ico('i-loupe') + '<span class="vh">Chercher un classeur</span>' +
        '<input type="search" data-biblio-q placeholder="Titre, série ou code" autocomplete="off" enterkeyhint="search">' +
        '<button type="button" class="recherche__vider" data-biblio-fermer aria-label="Fermer la recherche">' + ico('i-fermer') + '</button></label>' +
    '</div>' : '') +
    '<div class="biblio" style="--creux:' + HOULE.creux + ';--pas:' + HOULE.pas + 'rad;--ecart:' + HOULE.ecart + '">' +
      '<div class="biblio__rai" aria-hidden="true"></div>' +
      '<div class="rayon" role="group" aria-label="' + (quoi === 'classeurs' ? 'Mes classeurs' : 'Mes séries') + '"><div class="rayon__file"></div></div>' +
      '<div class="biblio__vide" role="status" hidden></div>' +
    '</div>' +
    '<div class="biblio__gestes">' +
      '<button type="button" class="bouton-rond coeur" aria-label="Favori">' + ico('i-coeur') + ico('i-coeur-plein') + '</button>' +
      '<button type="button" class="bouton-plein" data-geste="ouvrir">' + ico('i-hublot') + 'Ouvrir</button>' +
      '<button type="button" class="bouton-ligne" data-geste="habiller">' + ico('i-palette') + 'Couverture</button>' +
    '</div>' +
    '<dl class="biblio__releve"></dl>';
  const regle = $('.reglette', el), filtres = $('.reglette__filtres', el), champ = $('[data-biblio-q]', el);
  const file = $('.rayon__file', el), vide = $('.biblio__vide', el), gestes = $('.biblio__gestes', el), releve = $('.biblio__releve', el);
  const fargue = fargueSVG(), rayon = KB.rayon($('.rayon', el), { centre: montrer, memoire: quoi });

  /* Le livre du centre : ses gestes et son relevé, sous la fargue. */
  function montrer(cle) {
    const c = tous.find(function (x) { return x.cle === cle; }), t = c.courant ? totaux() : null;
    const coeur = $('.coeur', gestes), ouvrir = $('[data-geste="ouvrir"]', gestes);
    coeur.dataset.kb = 'favori:' + cle;
    coeur.setAttribute('aria-pressed', String(c.favori));
    ouvrir.dataset.kb = lienLivre(c);
    ouvrir.setAttribute('aria-label', 'Ouvrir ' + c.titre);
    $('[data-geste="habiller"]', gestes).dataset.kb = 'couverture:' + c.id + ':' + (c.niveau || 1);
    // Le classeur ouvert se compte sur les cartes en mémoire : son entrée date du chargement.
    releve.innerHTML = '<div><dt>exemplaires</dt><dd class="num">' + nb(t ? (c.niveau ? t.distinct : t.qty) : c.ownedQty) + '</dd></div>' +
      '<div><dt>valeur</dt><dd class="num">' + eur(t ? t.valeur : c.valueEur) + '</dd></div>';
  }

  function majReglette() {
    if (!regle) return;
    const tri = biblio.tris().find(function (t) { return t.actif; }), a = document.activeElement, tenu = filtres.contains(a) && a.dataset.biblioFiltre;
    const bouton = $('[data-biblio-tri]', regle);
    bouton.innerHTML = ico('i-descendant') + tri.nom;
    bouton.setAttribute('aria-label', 'Tri : ' + tri.nom + ', passer au suivant');
    filtres.innerHTML = biblio.filtres(quoi).map(function (f) {
      return '<button type="button" class="banc" data-biblio-filtre="' + f.cle + '" aria-pressed="' + f.actif + '">' + f.nom + ' <em class="num">' + f.n + '</em></button>';
    }).join('');
    if (tenu) $('[data-biblio-filtre="' + tenu + '"]', filtres).focus({ preventScroll: true });
  }

  function places() {
    const m = {};
    $$('.livre', file).forEach(function (l) { const x = l.getBoundingClientRect().left; if (x > -200 && x < window.innerWidth + 200) m[l.dataset.kbLivre] = x; });
    return m;
  }
  /* Les livres se rangent : ceux qui restent glissent à leur place, les autres remontent du fond, de proche en proche. */
  function glisser(avant) {
    const apres = places(), milieu = window.innerWidth / 2;
    $$('.livre', file).forEach(function (l) {
      const cle = l.dataset.kbLivre;
      if (!(cle in apres)) return;
      const depart = cle in avant ? { transform: 'translateX(' + (avant[cle] - apres[cle]) + 'px)' } : { transform: 'translateY(46%)', opacity: 0 };
      l.animate([depart, { transform: 'none', opacity: 1 }], { duration: 420, delay: Math.min(160, Math.abs(apres[cle] - milieu) * .6), easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    });
  }

  function dresser() {
    // Un livre seul n'a pas de filtres : un filtre resté posé le cacherait sans recours.
    const liste = regle ? biblio.liste(quoi) : tous;
    file.innerHTML = fargue + liste.map(livreHTML).join('');
    vide.hidden = liste.length > 0;
    vide.innerHTML = liste.length ? '' : coquilleSVG(true) + '<p>' + esc(biblio.vide(quoi)) + '</p>';
    gestes.inert = releve.inert = !liste.length;
    majReglette();
  }
  function ranger() {
    const avant = places();
    dresser();
    rayon.maj();
    if (!mvtReduit.matches) glisser(avant);
  }

  function chercher(ouvrir) {
    regle.classList.toggle('reglette--cherche', ouvrir);
    $('[data-biblio-chercher]', regle).setAttribute('aria-expanded', String(ouvrir));
    if (ouvrir) { champ.focus({ preventScroll: true }); return; }
    if (champ.value) { champ.value = ''; biblio.regler({ q: '' }); ranger(); }
    $('[data-biblio-chercher]', regle).focus({ preventScroll: true });
  }

  dresser();
  if (regle) {
    regle.addEventListener('click', function (e) {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.biblioFiltre) { biblio.regler({ filtre: b.dataset.biblioFiltre }); ranger(); }
      else if (b.hasAttribute('data-biblio-tri')) {
        const tris = biblio.tris(), i = tris.findIndex(function (t) { return t.actif; });
        biblio.regler({ tri: tris[(i + 1) % tris.length].cle }); ranger();
      } else chercher(b.hasAttribute('data-biblio-chercher'));
    });
    champ.addEventListener('input', function () { biblio.regler({ q: champ.value }); ranger(); });
    champ.addEventListener('keydown', function (e) { if (e.key === 'Enter') champ.blur(); });
  }
  return {
    ranger: ranger,
    echap: function () {
      if (!regle || !regle.classList.contains('reglette--cherche')) return false;
      chercher(false);
      return true;
    },
    detruire: function () { biblio.regler({ q: '' }); }
  };
}
