/** L'écran de titre : la partie en cours. */
import { $$, K, NF0, dateFr, esc, eur, nums, plural, reduced, src } from '../outils.js';
import { CARDS, OBJ, SERIE, nextMissing, pageInfo, pages, totals } from '../donnees.js';
import { ic } from '../sprites.js';
import { MOUNT, VIEWS } from '../registre.js';
import { screen } from '../pieces.js';

VIEWS.accueil = function () {
  const t = totals(), a = OBJ.actif(), buts = OBJ.liste().length > 0, pct = Math.floor(a.pct);
  const owned = CARDS.filter(function (c) { return c.qty > 0; });
  const priciest = owned.slice().sort(function (a, b) { return b.price - a.price || a.index - b.index; })[0];
  const most = owned.slice().sort(function (a, b) { return b.qty - a.qty || b.price - a.price || a.index - b.index; })[0];
  const last = owned.slice().sort(function (a, b) {
    return (b.lastAt || '').localeCompare(a.lastAt || '') || (b.firstAt || '').localeCompare(a.firstAt || '') || b.index - a.index;
  })[0];
  // Groupé par tranches au-delà de 8 exemplaires (KB.repartition) : une barre par quantité ne tient plus.
  const tranches = KB.repartition(owned);
  const maxN = Math.max.apply(null, [1].concat(tranches.map(function (x) { return x.n; })));
  const segs = 28, lit = Math.round(a.owned / (a.total || 1) * segs);
  const nextP = nextMissing(0, 1) || 1;
  const nextInfo = pageInfo(nextP);

  const scoreRow = function (icon, label, val, fmt, extra) {
    return '<li class="score">' + ic(icon, 's-ic') + '<span class="s-lbl">' + label + '</span><span class="s-dots" aria-hidden="true"></span>' +
      '<b class="s-val" data-count="' + val + '" data-fmt="' + (fmt || 'int') + '">' + (fmt === 'eur' ? eur(val) : NF0.format(val)) + '</b>' + (extra || '') + '</li>';
  };
  const piece = function (tag, c, stat) {
    return '<a class="piece" href="#/carte/' + c.index + '">' +
      '<span class="p-tag">' + tag + '</span>' +
      '<span class="p-art"><img src="' + src(c) + '" alt="" width="63" height="88"></span>' +
      '<span class="p-name">' + esc(c.name) + '</span><b class="p-stat">' + stat + '</b></a>';
  };
  // Une case par carte tant que la plus longue barre en compte 24 au plus ; au-delà, une case
  // en vaut plusieurs, sinon les cases n'auraient plus un pixel.
  const unite = Math.max(1, Math.ceil(maxN / 24));
  let bars = '';
  tranches.forEach(function (x) {
    const cases = Math.ceil(x.n / unite);
    bars += '<li class="bar"><span class="b-k">×' + x.court + '</span><span class="b-track"><span class="b-fill" style="--n:' + Math.max(1, cases) + ';width:' + Math.min(100, cases * unite / maxN * 100) + '%"></span></span><b class="b-v">' + x.n + '</b></li>';
  });

  const ici = K.mesClasseurs.find(function (x) { return x.courant; }) || K.mesClasseurs[0];
  return '' +
    '<button class="classeur-affiche" type="button" data-kb="choisir-classeur" aria-haspopup="dialog">' +
      '<span class="ca-dos" aria-hidden="true" style="background:' + ici.fond + ';color:' + ici.couverture.ink + '">' + esc(SERIE.code) + '</span>' +
      '<span class="ca-txt"><small>Classeur affiché' + (SERIE.accueil === K.niveau ? ' · celui de l’accueil' : '') + '</small><b>' + esc(K.niveauTitre) + '</b></span>' +
      '<span class="ca-go">Changer' + ic('droite') + '</span></button>' +
    '<section class="hero" aria-labelledby="hero-t">' +
      '<p class="hud"><span class="chip-1p">1P</span><span class="hud-s">' + esc(SERIE.name) + '</span><span class="hud-c">' + esc(SERIE.code) + ' · ' + esc(SERIE.setNumber || SERIE.code) + '</span></p>' +
      '<h1 id="hero-t" class="hi-lbl">' + (buts
        ? '<button type="button" class="hi-but" data-kb="objectifs" aria-haspopup="dialog" aria-label="Objectif : ' + esc(a.nom) + ', ' + pct + ' %. Changer d’objectif">' + ic('drapeau') + '<span>' + esc(a.nom) + '</span>' + ic('droite', 'hb-go') + '</button>'
        : 'Cartes différentes') + '</h1>' +
      '<p class="hi-num"><b data-count="' + a.owned + '">' + a.owned + '</b><span class="hi-of">/' + a.total + '</span>' +
        '<span class="hi-pct"><b data-count="' + pct + '">' + pct + '</b> %</span></p>' +
      '<div class="meter" role="img" aria-label="Progression : ' + pct + ' %">' +
        Array.from({ length: segs }, function (_, i) { return '<i class="' + (i < lit ? 'on' : '') + '" style="--i:' + i + '"></i>'; }).join('') +
      '</div>' +
      '<p class="hero-foot">' + nums(a.cle ? NF0.format(a.manque) + ' à trouver pour finir l’objectif' : plural(a.manque, 'manquante', 'manquantes') + ' pour finir la série') + '</p>' +
    '</section>' +

    '<section class="block" aria-labelledby="sc-t">' +
      '<h2 class="ttl" id="sc-t"><span>Meilleurs scores</span></h2>' +
      '<ul class="scores">' +
        scoreRow('pile', 'Exemplaires', t.qty) +
        scoreRow('doublons', 'Cartes en double', t.dupCards) +
        scoreRow('echange', 'Exemplaires en trop', t.extra) +
        scoreRow('question', a.cle ? 'À trouver' : 'Manquantes', a.manque) +
        scoreRow('gemme', 'Valeur', t.value, 'eur') +
      '</ul>' +
      '<p class="note">' + nums('Une carte détenue 3 fois compte 2 exemplaires en trop.') + '</p>' +
    '</section>' +

    (priciest ? '<section class="block" aria-labelledby="pc-t">' +
      '<h2 class="ttl" id="pc-t"><span>Tableau d\'honneur</span></h2>' +
      '<div class="trio">' +
        piece('La plus chère', priciest, eur(priciest.price)) +
        piece('La plus répétée', most, '×' + most.qty) +
        piece('Dernière arrivée', last, dateFr(last.lastAt).slice(0, 5)) +
      '</div>' +
    '</section>' : '') +

    '<section class="block" aria-labelledby="ch-t">' +
      '<h2 class="ttl" id="ch-t"><span>Par nombre d\'exemplaires</span></h2>' +
      '<p class="note">' + nums((unite > 1 ? 'Une case = ' + unite + ' cartes' : 'Une case = une carte') + ' : combien de cartes vous détenez 1 fois, 2 fois…') + '</p>' +
      '<ul class="bars">' + bars + '</ul>' +
    '</section>' +

    '<a class="continue" href="#/classeur/' + nextP + '">' +
      '<span class="ct-tx"><span class="ct-k">Continue ?</span>' +
      '<span class="ct-t">' + nums('Page ' + nextP + ' sur ' + pages() + ' · ' + plural(nextInfo.reste, 'carte', 'cartes') + ' à trouver') + '</span></span>' +
      ic('droite', 'ct-ic') +
    '</a>';
};

function countUp(root) {
  const els = $$('[data-count]', root);
  if (reduced()) return;
  const t0 = performance.now(), dur = 900;
  els.forEach(function (el) { el.dataset.final = el.textContent; });
  function tick(now) {
    const p = Math.min(1, (now - t0) / dur);
    // Les chiffres défilent par paliers, comme un compteur de borne.
    const e = Math.floor((1 - Math.pow(1 - p, 3)) * 24) / 24;
    els.forEach(function (el) {
      const v = Number(el.dataset.count) * e;
      el.textContent = p >= 1 ? el.dataset.final : el.dataset.fmt === 'eur' ? eur(v) : NF0.format(Math.round(v));
    });
    if (p < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
MOUNT.accueil = function () { countUp(screen); };
