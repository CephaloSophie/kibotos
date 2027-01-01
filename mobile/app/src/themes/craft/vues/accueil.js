/** Le sommaire du carnet : où en est la série. */
import { JOURS, K, dateFr, esc, eur, hasard, ico, int, pct, src } from '../outils.js';
import { SERIE, TODAY, aTrouver, cards, totaux } from '../donnees.js';
import { rubanObjectif } from '../objectif.js';
import { VUES } from '../registre.js';

/** Le classeur que montre l'accueil, et le moyen d'en changer (noyau : data-kb="choisir-classeur"). */
function choixClasseur() {
  const ici = K.mesClasseurs.find(function (x) { return x.courant; }) || K.mesClasseurs[0];
  return '<button class="classeur-affiche carte-papier" type="button" data-kb="choisir-classeur" aria-haspopup="dialog">' +
    '<span class="ca-dos" aria-hidden="true" style="background:' + ici.fond + ';color:' + ici.couverture.ink + '">' + esc(SERIE.code) + '</span>' +
    '<span class="ca-txt"><small class="main">classeur affiché' + (SERIE.accueil === K.niveau ? ' · celui de l’accueil' : '') + '</small><b>' + esc(K.niveauTitre) + '</b></span>' +
    '<span class="ca-go">Changer' + ico('suiv') + '</span></button>';
}

VUES.accueil = {
  html: function () {
    const t = totaux(), but = KB.objectifs.actif(), ruban = rubanObjectif(false);
    const possedees = cards.filter(function (c) { return c.qty > 0; });
    const chere = possedees.slice().sort(function (a, b) { return b.price - a.price || a.index - b.index; })[0];
    const repetee = possedees.slice().sort(function (a, b) { return b.qty - a.qty || a.index - b.index; })[0];
    const derniere = possedees.slice().sort(function (a, b) { return (b.lastAt || '').localeCompare(a.lastAt || '') || b.seq - a.seq || b.index - a.index; })[0];
    const d = new Date(TODAY + 'T12:00:00');
    // Groupé par tranches au-delà de 8 exemplaires (KB.repartition) : une ligne par quantité
    // faisait 285 lignes pour une carte détenue 285 fois.
    const tranches = KB.repartition(possedees);
    const hmax = Math.max.apply(null, [1].concat(tranches.map(function (x) { return x.n; })));
    let barres = '';
    tranches.forEach(function (x) {
      barres += '<li class="barre"><span class="barre-lab">' + x.court + ' ex.</span><span class="barre-piste"><span class="barre-tissu" style="--v:' + (x.n / hmax * 78).toFixed(1) + '%"></span><span class="barre-val">' + x.n + '</span></span></li>';
    });
    function polaroid(c, titre, val, r, wr, washi) {
      return '<a class="polaroid" href="#/carte/' + c.index + '" style="--r:' + r + 'deg;--wr:' + wr + 'deg" aria-label="' + esc(titre + ' : ' + c.name + ', ' + val) + '">' +
        '<span class="washi washi--' + washi + '"></span>' +
        '<span class="polaroid-img"><img src="' + src(c) + '" alt="" loading="lazy"><i class="coins" style="--c:12px"></i></span>' +
        '<span class="main">' + titre + '</span><span class="polaroid-val">' + val + '</span></a>';
    }
    return '' +
      '<header class="tete tete--accueil">' +
        '<div class="marque"><span class="marque-ruban">Kibôtos</span><span class="marque-grec">ΚΙΒΩΤΟΣ</span></div>' +
        '<p class="date-tape">' + JOURS[d.getDay()] + ' ' + dateFr(TODAY) + '<br>' + d.getFullYear() + '</p>' +
      '</header>' +
      '<p class="main accroche">Mon carnet de collection — ' + esc(SERIE.name) + '</p>' +
      choixClasseur() +

      '<section class="bloc carte-papier canevas" aria-labelledby="tCanevas">' +
        '<span class="washi washi--ciel"></span><span class="washi washi--corail"></span>' +
        '<div class="canevas-tete">' +
          '<div>' + (ruban ? '<h2 class="vh" id="tCanevas">Avancement</h2>' + ruban : '<h2 class="etiq" id="tCanevas">cartes différentes</h2>') +
          '<p class="canevas-nombre"><b class="chiffre">' + but.owned + '</b><span>/ ' + but.total + '</span></p></div>' +
          '<div class="pct-tampon" role="img" aria-label="Progression : ' + pct(but.pct) + '"><b>' + pct(but.pct) + '</b><small>FAITE</small></div>' +
        '</div>' +
        canevas() +
        '<div class="canevas-pied"><span class="main">' + (but.manque ? 'encore ' + but.manque + ' à trouver' : 'plus rien à trouver !') + '</span></div>' +
      '</section>' +

      '<section class="bloc tickets" aria-label="Compteurs">' +
        '<a class="ticket" href="#/cartes" data-vue-lien="toutes" style="--t:var(--sauge);--r:-1deg"><b class="chiffre">' + int(t.qty) + '</b><span class="etiq">exemplaires</span><span class="main">doublons compris</span></a>' +
        '<a class="ticket" href="#/cartes" data-vue-lien="double" style="--t:var(--moutarde);--r:.8deg"><b class="chiffre">' + t.dupCards + '</b><span class="etiq">cartes en double</span><span class="main">détenues 2 fois et plus</span></a>' +
        '<a class="ticket" href="#/cartes" data-vue-lien="double" style="--t:var(--corail);--r:.6deg"><b class="chiffre">' + int(t.extra) + '</b><span class="etiq">exemplaires en trop</span><span class="main">au-delà du premier</span></a>' +
        '<a class="ticket" href="#/cartes" data-vue-lien="manquantes" style="--t:var(--lilas);--r:-.7deg"><b class="chiffre">' + but.manque + '</b><span class="etiq">' + (but.cle ? 'à trouver' : 'manquantes') + '</span><span class="main">à dénicher</span></a>' +
        '<div class="ticket ticket--large" style="--t:var(--bristol);--r:-.3deg"><div><b class="chiffre">' + eur(t.value) + '</b><span class="etiq">valeur</span></div><span class="main">la série complète vaudrait ' + eur(t.catValue) + '</span></div>' +
      '</section>' +
      '<p class="mots-fins">dont <b>' + t.singles + '</b> en un seul exemplaire et <b>' + t.dupCopies + '</b> exemplaires en double.</p>' +

      (chere ? '<section class="bloc" aria-labelledby="tPieces" style="margin-top:26px">' +
        '<h2 class="titre-section" id="tPieces">Les pièces <span class="main">épinglées au carnet</span></h2>' +
        '<div class="pieces">' +
          polaroid(chere, 'la plus chère', eur(chere.price), -2.2, -5, 'corail') +
          polaroid(repetee, 'la plus répétée', '×' + repetee.qty + ' · ' + esc(repetee.name), 1.6, 4, 'sauge') +
          polaroid(derniere, 'la dernière', dateFr(derniere.lastAt) + ' · ' + esc(derniere.name), -1, -3, 'moutarde') +
        '</div>' +
      '</section>' : '') +

      '<section class="bloc carte-papier graph" aria-labelledby="tGraph" style="margin-top:28px">' +
        '<span class="washi washi--lilas"></span>' +
        '<h2 class="titre-section" id="tGraph" style="font-size:19px">Combien d’exemplaires par carte</h2>' +
        '<ul class="barres">' + barres + '</ul>' +
        '<p class="graph-note">nombre de cartes détenues 1 fois, 2 fois…, groupées au-delà de 8 — total ' + t.distinct + ' cartes différentes.</p>' +
      '</section>';
  }
};
/** La broderie : un point de croix par carte de l'objectif ; un demi-point s'il manque encore un de ses tirages. */
function canevas() {
  const liste = KB.objectifs.cartes(), cols = 18, s = 16, n = liste.length, rows = Math.ceil(n / cols);
  const w = cols * s, h = rows * s, m = 3.4, fils = [], reflets = [];
  let croix = 0, demis = 0;
  liste.forEach(function (c, i) {
    if (!c.qty) return;
    const x = (i % cols) * s, y = Math.floor(i / cols) * s, j = (hasard(i) - 0.5) * 0.9, k = (hasard(i + 99) - 0.5) * 0.9;
    const demi = aTrouver(c);
    if (demi) demis++; else { croix++; fils.push('M' + (x + m + j) + ' ' + (y + m) + 'L' + (x + s - m) + ' ' + (y + s - m + k)); }
    fils.push('M' + (x + s - m + k) + ' ' + (y + m + j) + 'L' + (x + m) + ' ' + (y + s - m));
    reflets.push('M' + (x + s - m + k - .6) + ' ' + (y + m + j + .9) + 'L' + (x + m + 1.2) + ' ' + (y + s - m - .9));
  });
  return '<div class="canevas-toile"><svg viewBox="-2 -2 ' + (w + 4) + ' ' + (h + 4) + '" role="img" aria-label="Canevas brodé : ' + (croix + demis) + ' cartes possédées sur ' + n + (demis ? ', dont ' + demis + ' avec un tirage à trouver' : '') + ', une rangée par double page du classeur">' +
    '<defs><pattern id="aida" width="' + s / 2 + '" height="' + s / 2 + '" patternUnits="userSpaceOnUse"><circle cx="' + s / 4 + '" cy="' + s / 4 + '" r=".95" fill="rgba(87,75,63,.38)"/></pattern></defs>' +
    '<rect x="0" y="0" width="' + w + '" height="' + h + '" fill="url(#aida)"/>' +
    '<path d="M' + w / 2 + ' -2V' + (h + 2) + '" stroke="rgba(87,75,63,.45)" stroke-width="1" stroke-dasharray="3 3"/>' +
    '<path d="' + fils.join('') + '" fill="none" stroke="#b34a33" stroke-width="2.9" stroke-linecap="round"/>' +
    '<path d="' + reflets.join('') + '" fill="none" stroke="rgba(255,236,220,.55)" stroke-width=".8" stroke-linecap="round"/>' +
    '</svg></div>' +
    '<p class="legende-point"><span><i></i>une carte possédée</span>' + (demis ? '<span><i class="demi"></i>un tirage à trouver</span>' : '') + '</p>';
}
