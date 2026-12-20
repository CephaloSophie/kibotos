/* Kibôtos · L'herbier — logique de la maquette « plante ».
   Script classique (aucun module) : la page s'ouvre aussi en file://.
   L'écran répond tout de suite ; ajouts, favoris et lots partent au serveur par window.KB. */
(function () {
  'use strict';

  var K = window.KIBOTOS;
  if (!K) { document.body.textContent = 'Données introuvables (_shared/data.js).'; return; }

  /* ------------------------------------------------------------------ données */
  var cartes = K.cards.map(function (c) { return Object.assign({}, c, { favorites: c.favorites.slice(), seq: 0 }); });
  var parIndex = new Map(cartes.map(function (c) { return [c.index, c]; }));
  var serie = K.series.find(function (s) { return s.id === K.currentSeriesId; }) || K.series[0];
  var PAR_PAGE = serie.binder.rows * serie.binder.cols;
  var NB_PAGES = Math.ceil(cartes.length / PAR_PAGE);
  var FAV1 = K.favorites[0] && K.favorites[0].id;
  var FAV1_NOM = K.favorites[0] ? K.favorites[0].name : 'Favoris';
  var THEMES = new Map(K.binderThemes.map(function (t) { return [t.key, t]; }));
  var AUJOURDHUI = K.today;

  var etat = {
    filtre: 'toutes', tri: 'numero', sens: { numero: 1, valeur: -1, quantite: -1, date: -1 }, fav: 'toutes', q: '',
    marquer: lire('plante.marquer', true),
    lot: [], page: 1, seq: 0, precedente: '#/accueil', route: ''
  };

  function lire(cle, defaut) {
    try { var v = localStorage.getItem(cle); return v === null ? defaut : JSON.parse(v); } catch (e) { return defaut; }
  }
  function ecrire(cle, v) { try { localStorage.setItem(cle, JSON.stringify(v)); } catch (e) { /* file:// sans stockage */ } }

  /* ------------------------------------------------------------------ outils */
  var nfEur = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var nfEnt = new Intl.NumberFormat('fr-FR');
  function eur(n) { return nfEur.format(n) + ' €'; }
  function ent(n) { return nfEnt.format(n); }
  function p3(i) { return String(i).padStart(3, '0'); }
  function plat(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dateFr(iso, long) {
    if (!iso) return '—';
    return new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: long ? 'long' : 'short', year: 'numeric' });
  }
  function src(c) { return K.imageBase + c.image; }
  function ico(id, cls) { return '<svg class="ico ' + (cls || '') + '" aria-hidden="true" focusable="false"><use href="#' + id + '"/></svg>'; }
  function pluriel(n, un, plus) { return n + ' ' + (n > 1 ? plus : un); }
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function creer(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  function reduit() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function totaux() {
    var t = { catalogue: cartes.length, qty: 0, distinct: 0, singles: 0, dupCards: 0, dupCopies: 0, val: 0 };
    cartes.forEach(function (c) {
      if (!c.qty) return;
      t.distinct++; t.qty += c.qty; t.val += c.qty * c.price;
      if (c.qty === 1) t.singles++; else { t.dupCards++; t.dupCopies += c.qty; }
    });
    t.trop = t.qty - t.distinct;
    t.manquantes = t.catalogue - t.distinct;
    t.pct = t.distinct / t.catalogue * 100;
    return t;
  }
  function cartesPage(p) { return cartes.slice((p - 1) * PAR_PAGE, p * PAR_PAGE); }
  function statutPage(p) {
    var cs = cartesPage(p);
    var owned = cs.filter(function (c) { return c.qty > 0; }).length;
    return { page: p, owned: owned, slots: cs.length, statut: owned === cs.length ? 'complete' : owned === 0 ? 'vide' : 'partielle' };
  }
  function pageDe(index) { return Math.ceil(index / PAR_PAGE); }
  function prochaineManquante(depuis) {
    for (var k = 1; k <= NB_PAGES; k++) {
      var p = ((depuis - 1 + k) % NB_PAGES) + 1;
      var c = cartesPage(p).find(function (x) { return !x.qty; });
      if (c) return { page: p, carte: c };
    }
    return null;
  }

  /* ------------------------------------------------------------------ dessins réutilisés */
  // Contour au crayon : un rectangle à main levée, légèrement repassé — chaque pochette a le sien.
  function contour(i) {
    var s = (i * 7919) % 233280;
    function r(k) { s = (s * 9301 + 49297) % 233280; return ((s / 233280) - 0.5) * k; }
    function f(n) { return n.toFixed(2); }
    var a = 1.6, b = 61.4, h = 1.6, v = 86.4, c = 3.4;
    var d1 = 'M' + f(a + c + 1) + ' ' + f(h + r(.7)) + 'L' + f(b - c) + ' ' + f(h + r(.9)) + 'Q' + b + ' ' + h + ' ' + f(b + r(.6)) + ' ' + f(h + c) +
      'L' + f(b + r(.9)) + ' ' + f(v - c) + 'Q' + b + ' ' + v + ' ' + f(b - c) + ' ' + f(v + r(.6)) +
      'L' + f(a + c) + ' ' + f(v + r(.9)) + 'Q' + a + ' ' + v + ' ' + f(a + r(.6)) + ' ' + f(v - c) +
      'L' + f(a + r(.9)) + ' ' + f(h + c) + 'Q' + a + ' ' + h + ' ' + f(a + c + 2.4) + ' ' + f(h + r(.5));
    var d2 = 'M' + f(a + 9 + r(3)) + ' ' + f(h - .7) + 'L' + f(b - 5 + r(3)) + ' ' + f(h + .6) +
      'M' + f(b + .7) + ' ' + f(h + 12 + r(4)) + 'L' + f(b - .4) + ' ' + f(v - 16 + r(4));
    var hach = 'M49 85L60 74M53 85.6L61 77.6M56.6 86L61.3 81.3';
    return '<svg class="crayon" viewBox="0 0 63 88" preserveAspectRatio="none" aria-hidden="true"><path d="' + d1 + '"/><path d="' + d2 + '" opacity=".6"/><path class="hachure" d="' + hach + '"/></svg>';
  }

  var BANDES = '<span class="bande b1"></span><span class="bande b2"></span>';

  function cachet(p) {
    var id = 'arc-' + p + '-' + Math.floor(Math.random() * 1e6);
    var pet = [0, 72, 144, 216, 288].map(function (r, i) {
      return '<path class="pet" style="--r:' + r + 'deg;--i:' + i + ';transform:rotate(' + r + 'deg)" d="M41 41C38.4 37.2 38.6 32 41 29.4C43.4 32 43.6 37.2 41 41Z"/>';
    }).join('');
    return '<div class="cachet" aria-hidden="true"><svg viewBox="0 0 82 82">' +
      '<defs><path id="' + id + '" d="M12 41a29 29 0 1 1 58 0a29 29 0 1 1 -58 0"/></defs>' +
      '<g class="marque"><circle class="anneau" cx="41" cy="41" r="38.5"/><circle class="anneau2" cx="41" cy="41" r="22"/>' +
      '<text><textPath href="#' + id + '" textLength="176" lengthAdjust="spacing">PLANCHE COMPLÈTE · HERBIER ·</textPath></text></g>' +
      '<path class="tigelle" d="M41 41C41.4 47 40.2 52 37.6 57.6M40.6 50C37.6 49.6 35.8 47.6 35.6 45"/>' + pet +
      '<circle class="pistil" cx="41" cy="41" r="2.6"/></svg></div>';
  }

  var MINI_FLEUR = '<svg class="cp-fleur" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-fleur" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';

  /* ------------------------------------------------------------------ la coquille : sol + tige */
  var app = $('#app');
  var vue = $('#vue');

  var POUSSE_SVG =
    '<svg viewBox="0 0 64 64" aria-hidden="true">' +
    '<path d="M20 58.6C25 55.6 39 55.6 44 58.6" fill="none" stroke="#2F2418" stroke-width="1.5" stroke-linecap="round"/>' +
    '<path d="M32 58C32 50 31.2 43 32 33" fill="none" stroke="#3E6837" stroke-width="2.6" stroke-linecap="round"/>' +
    '<path d="M32 50.4C25 50.8 19.8 47 18.4 40.8C25.2 40.6 30.4 44.2 32 50.4Z" fill="#DFE8C8" stroke="#3E6837" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<path d="M32 45C32.6 38.6 37 34.4 44.4 34C44.4 40.6 39.6 44.8 32 45Z" fill="#DFE8C8" stroke="#3E6837" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<path d="M32 34.4C26.4 30.6 26.6 20.4 32 13.6C37.4 20.4 37.6 30.6 32 34.4Z" fill="#B95B33" stroke="#6F2F14" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<path d="M32 30.4C31 26 31.2 21.4 32.6 17.6" fill="none" stroke="#6F2F14" stroke-width="1" stroke-linecap="round" opacity=".55"/>' +
    '<path d="M32 34.6C29 33.6 27.4 31.2 27.2 28.2M32 34.6C35 33.6 36.6 31.2 36.8 28.2" fill="none" stroke="#3E6837" stroke-width="1.6" stroke-linecap="round"/>' +
    '</svg>';

  var FEUILLE_SVG =
    '<svg class="limbe" viewBox="0 0 200 66" preserveAspectRatio="none" aria-hidden="true">' +
    '<path class="forme" d="M2 35C22 10 84 1 198 27C128 60 50 69 2 35Z"/>' +
    '<path class="nerv" d="M2 35C60 33.6 122 31.4 194 27.6M48 34.2C58 24.6 70 18 86 13.6M92 32.6C102 24 116 18.6 132 16.6M134 30.8C142 26 152 23.4 166 22.6M50 34.6C62 44 76 50.6 90 54M94 33.2C106 41.6 120 47 134 48.6"/>' +
    '</svg>';

  var FLEUR_SVG = (function () {
    var p = [0, 72, 144, 216, 288].map(function (r) {
      return '<path class="petale" style="--r:' + r + 'deg" d="M46 46C38.6 37.2 38.6 18.4 46 8.6C53.4 18.4 53.4 37.2 46 46Z"/>';
    }).join('');
    return '<svg class="fleur-svg" viewBox="0 0 92 92" aria-hidden="true">' +
      '<path class="sepale" d="M46 52C40 56 33 56 28 52.6C33 48.6 40 48.4 46 52Z"/><path class="sepale" d="M46 52C52 56 59 56 64 52.6C59 48.6 52 48.4 46 52Z"/>' + p +
      '<circle class="coeur" cx="46" cy="46" r="8"/><g class="coeur"><circle class="etamine" cx="43" cy="44" r="1.2"/><circle class="etamine" cx="49" cy="45" r="1.2"/><circle class="etamine" cx="45.6" cy="49" r="1.2"/></g></svg>';
  })();

  var FEUILLES = [
    { cle: 'accueil', href: '#/accueil', txt: 'Accueil', ico: 'i-accueil', cote: 'g', noeud: 1 },
    { cle: 'series', href: '#/series', txt: 'Mes séries', ico: 'i-series', cote: 'd', noeud: 1 },
    { cle: 'classeurs', href: '#/classeurs', txt: 'Mes classeurs', ico: 'i-classeur', cote: 'g', noeud: 2 },
    { cle: 'cartes', href: '#/cartes', txt: 'Mes cartes', ico: 'i-cartes', cote: 'd', noeud: 2 }
  ];
  // Doublons et favoris sont des filtres de « Mes cartes » ; échanges et historique vivent sur la fiche et dans « Mes cartes ».
  var RACINES = [
    { cle: 'catalogue', txt: 'Catalogue des séries', ico: 'i-catalogue' },
    { cle: 'reglages', txt: 'Réglages', ico: 'i-reglages' }
  ];
  // hauteurs au-dessus du sol (px) : 1re paire de feuilles, 2e paire, cœur de la fleur
  var NOEUDS = { 1: 86, 2: 172, f: 264 };

  app.insertAdjacentHTML('beforeend',
    '<div id="flottants"></div>' +
    '<nav class="sol" aria-label="Le sol : où vous êtes">' +
    '  <p class="sol-lieu"><svg class="piquet" viewBox="0 0 7 22" aria-hidden="true"><path d="M1 1H6V15L3.5 21L1 15Z" fill="#FBF8EE" stroke="#5C4835" stroke-width="1.2"/></svg><span id="sol-lieu">Accueil</span></p>' +
    '  <button class="bourgeon" id="bourgeon" type="button" aria-label="Ouvrir la tige : le menu" aria-expanded="false" aria-controls="tige">' + POUSSE_SVG + '<span class="lbl">Menu</span></button>' +
    '  <p class="sol-compte"><b id="sol-compte">0 / 0</b><small>cartes</small></p>' +
    '</nav>' +
    '<div class="tige" id="tige" role="dialog" aria-modal="true" aria-label="La tige : naviguer dans l’herbier">' +
    '  <div class="tige-voile" data-act="fermer-tige"></div>' +
    '  <div class="tige-plante" id="plante">' +
    '    <svg class="tige-svg" id="tige-svg" aria-hidden="true"><path class="tronc" id="tronc" d=""/></svg>' +
    '    <p class="tige-aide">Une <b>feuille</b> mène à une page, la <b>fleur</b> ajoute des cartes. Pressez le bourgeon et glissez vers le haut : la tige suit le pouce.</p>' +
    '    <a class="fleur" href="#/ajout" data-cible="ajout">' + FLEUR_SVG + '<span class="fleur-txt"><b>Ajouter</b><small>des cartes</small></span></a>' +
    FEUILLES.map(function (f) {
      return '<a class="feuille ' + f.cote + '" href="' + f.href + '" data-cible="' + f.cle + '" data-noeud="' + f.noeud + '">' + FEUILLE_SVG +
        '<span class="feuille-txt">' + ico(f.ico) + '<span>' + f.txt + '</span></span></a>';
    }).join('') +
    '    <button class="graine-fermer" type="button" data-act="fermer-tige" aria-label="Refermer la tige">' + ico('i-fermer') + '</button>' +
    '  </div>' +
    '  <div class="racines" id="racines">' +
    '    <svg class="racines-svg" id="racines-svg" aria-hidden="true"></svg>' +
    '    <p class="racines-titre">Dans les racines</p>' +
    '    <ul class="racines-liste">' + RACINES.map(function (r, i) {
      return '<li><button class="racine" type="button" data-racine="' + r.cle + '" style="--i:' + i + '">' + ico(r.ico, 'petit') + '<span>' + r.txt + '</span></button></li>';
    }).join('') + '</ul>' +
    '  </div>' +
    '</div>' +
    '<div id="volets"></div>' +
    '<div id="notes" aria-live="polite"></div>');

  var tige = $('#tige'), plante = $('#plante'), tronc = $('#tronc'), bourgeon = $('#bourgeon');
  var longueurTronc = 0, fermeture = null;

  function disposerTige() {
    var W = plante.clientWidth, H = plante.clientHeight;
    var cx = W / 2;
    var y1 = H - NOEUDS[1], y2 = H - NOEUDS[2], yf = H - NOEUDS.f;
    $('#tige-svg').setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var d = 'M' + cx + ' ' + H +
      'C' + (cx + 9) + ' ' + (H - 34) + ' ' + (cx - 10) + ' ' + (y1 + 26) + ' ' + cx + ' ' + y1 +
      'S' + (cx + 11) + ' ' + (y2 + 30) + ' ' + cx + ' ' + y2 +
      'S' + (cx - 9) + ' ' + (yf + 44) + ' ' + cx + ' ' + (yf + 8);
    tronc.setAttribute('d', d);
    $$('.petiole', plante).forEach(function (p) { p.remove(); });
    var svg = $('#tige-svg');
    [[y1, -1], [y1, 1], [y2, -1], [y2, 1]].forEach(function (n, i) {
      var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('class', 'petiole');
      p.setAttribute('data-n', i < 2 ? 1 : 2);
      p.setAttribute('d', 'M' + cx + ' ' + n[0] + 'Q' + (cx + n[1] * 6) + ' ' + (n[0] - 6) + ' ' + (cx + n[1] * 14) + ' ' + (n[0] - 3));
      svg.appendChild(p);
    });
    longueurTronc = tronc.getTotalLength();
    tronc.style.strokeDasharray = longueurTronc;
    $$('.feuille', plante).forEach(function (f) {
      var n = NOEUDS[f.dataset.noeud];
      f.style.bottom = (n - 33) + 'px';
      f.style.setProperty('--d', (0.08 + n / NOEUDS.f * 0.42).toFixed(2) + 's');
    });
    var fleur = $('.fleur', plante);
    fleur.style.bottom = (NOEUDS.f - 46) + 'px';
    fleur.style.setProperty('--trajet', (NOEUDS.f - 20) + 'px');
    // racines : un pivot, puis une radicelle vers chaque étiquette
    var rac = $('#racines'), rs = $('#racines-svg');
    var R = rac.getBoundingClientRect();
    var rcx = R.width / 2;
    var chemins = '<path class="pivot" d="M' + rcx + ' 0C' + (rcx + 4) + ' 40 ' + (rcx - 5) + ' 90 ' + rcx + ' ' + (R.height - 20) + '"/>';
    $$('.racine', rac).forEach(function (b, i) {
      var r = b.getBoundingClientRect();
      var y = r.top - R.top + r.height / 2;
      var gauche = i % 2 === 0;
      var x = gauche ? r.right - R.left + 2 : r.left - R.left - 2;
      var xm = (x + rcx) / 2;
      chemins += '<path d="M' + rcx + ' ' + (y - 16) + 'C' + xm + ' ' + (y - 14) + ' ' + xm + ' ' + (y + 2) + ' ' + x + ' ' + y + '"/>';
    });
    rs.setAttribute('viewBox', '0 0 ' + R.width + ' ' + R.height);
    rs.innerHTML = chemins;
  }

  function tigeOuverte() { return tige.classList.contains('ouverte'); }

  function ouvrirTige(depuisAdresse) {
    clearTimeout(fermeture);
    tige.classList.remove('ferme-vite', 'suivi');
    tige.classList.add('visible');
    app.classList.add('tige-ouverte');
    document.body.classList.add('fige');
    bourgeon.setAttribute('aria-expanded', 'true');
    marquerCourante();
    disposerTige();
    var fleur = $('.fleur', plante);
    fleur.style.transform = '';
    tronc.style.strokeDashoffset = longueurTronc;
    void tronc.getBoundingClientRect();
    requestAnimationFrame(function () {
      tige.classList.add('ouverte');
      tronc.style.strokeDashoffset = 0;
      $$('.feuille, .petiole', plante).forEach(function (f) { f.classList.add(f.classList.contains('petiole') ? 'vu' : 'deplie'); });
    });
    if (!depuisAdresse) majParam('menu', true);
    if (!depuisAdresse) setTimeout(function () { var c = $('.feuille[aria-current="page"]', plante) || $('.fleur', plante); if (tigeOuverte()) c.focus({ preventScroll: true }); }, 380);
  }

  function fermerTige(instantane) {
    if (!tige.classList.contains('visible')) return;
    tige.classList.add('ferme-vite');
    tige.classList.remove('ouverte', 'eclose', 'suivi');
    tronc.style.strokeDashoffset = longueurTronc;
    var fleur = $('.fleur', plante); fleur.style.transform = '';
    $$('.feuille', plante).forEach(function (f) { f.classList.remove('deplie', 'visee'); });
    $$('.petiole', plante).forEach(function (f) { f.classList.remove('vu'); });
    $('.fleur', plante).classList.remove('visee');
    app.classList.remove('tige-ouverte');
    bourgeon.setAttribute('aria-expanded', 'false');
    if (!$('.volet')) document.body.classList.remove('fige');
    majParam('menu', false);
    clearTimeout(fermeture);
    if (instantane) tige.classList.remove('visible');
    else fermeture = setTimeout(function () { tige.classList.remove('visible'); }, 260);
  }

  function marquerCourante() {
    $$('.feuille', plante).forEach(function (f) {
      // Le classeur ouvert appartient à la feuille « Mes classeurs ».
      var ici = etat.route === 'classeur' ? 'classeurs' : etat.route;
      if (f.dataset.cible === ici) f.setAttribute('aria-current', 'page'); else f.removeAttribute('aria-current');
    });
  }

  /* Le geste signature : presser le bourgeon et glisser vers le haut. La tige suit le pouce,
     les feuilles se déploient à son passage ; relâcher sur une feuille y mène. */
  var geste = null, gesteVientDeFinir = false;
  bourgeon.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    geste = { id: e.pointerId, y0: e.clientY, suivi: false, cible: null, g: 0 };
    try { bourgeon.setPointerCapture(e.pointerId); } catch (err) { /* rien */ }
  });
  bourgeon.addEventListener('pointermove', function (e) {
    if (!geste || e.pointerId !== geste.id) return;
    var dy = geste.y0 - e.clientY;
    if (!geste.suivi) {
      if (dy < 14) return;
      geste.suivi = true;
      clearTimeout(fermeture);
      tige.classList.remove('ferme-vite', 'ouverte');
      tige.classList.add('visible', 'suivi');
      app.classList.add('tige-ouverte');
      document.body.classList.add('fige');
      marquerCourante();
      disposerTige();
      tronc.style.strokeDashoffset = longueurTronc;
    }
    suivre(e.clientX, e.clientY, dy);
  });
  function suivre(x, y, dy) {
    var g = Math.max(0, Math.min(1, dy / (NOEUDS.f - 30)));
    geste.g = g;
    tronc.style.strokeDashoffset = longueurTronc * (1 - g);
    var fleur = $('.fleur', plante);
    fleur.style.transform = 'translateY(' + ((1 - g) * (NOEUDS.f - 20)).toFixed(1) + 'px) scale(' + (0.62 + 0.38 * g).toFixed(3) + ')';
    tige.classList.toggle('eclose', g > 0.96);
    $$('.feuille', plante).forEach(function (f) { f.classList.toggle('deplie', dy >= NOEUDS[f.dataset.noeud] - 26); });
    $$('.petiole', plante).forEach(function (p) { p.classList.toggle('vu', dy >= NOEUDS[p.dataset.n] - 26); });
    var meilleur = null, dmin = 64;
    $$('.feuille.deplie', plante).concat(g > 0.96 ? [$('.fleur', plante)] : []).forEach(function (el) {
      var r = el.getBoundingClientRect();
      var dx = Math.max(r.left - x, 0, x - r.right), dyy = Math.max(r.top - y, 0, y - r.bottom);
      var d = Math.hypot(dx, dyy);
      if (d < dmin) { dmin = d; meilleur = el; }
    });
    $$('.visee', plante).forEach(function (el) { if (el !== meilleur) el.classList.remove('visee'); });
    if (meilleur) meilleur.classList.add('visee');
    geste.cible = meilleur;
  }
  function finirGeste(annule) {
    var g = geste; geste = null;
    if (!g || !g.suivi) return;
    gesteVientDeFinir = true;
    setTimeout(function () { gesteVientDeFinir = false; }, 400);
    tige.classList.remove('suivi');
    if (!annule && g.cible) {
      var href = g.cible.getAttribute('href');
      g.cible.classList.remove('visee');
      fermerTige();
      naviguer(href);
    } else if (!annule && g.g > 0.5) {
      ouvrirTige();
    } else {
      fermerTige();
    }
  }
  bourgeon.addEventListener('pointerup', function () { finirGeste(false); });
  bourgeon.addEventListener('pointercancel', function () { finirGeste(true); });
  bourgeon.addEventListener('click', function () {
    if (gesteVientDeFinir) return;
    if (tigeOuverte()) fermerTige(); else ouvrirTige();
  });

  plante.addEventListener('click', function (e) {
    var a = e.target.closest('a.feuille, a.fleur');
    if (!a) return;
    e.preventDefault();
    fermerTige();
    naviguer(a.getAttribute('href'));
  });
  $('#racines').addEventListener('click', function (e) {
    var b = e.target.closest('[data-racine]');
    if (!b) return;
    var cle = b.dataset.racine;
    fermerTige();
    if (cle === 'catalogue') KB.reglages('catalogue');
    else KB.reglages();
  });

  window.addEventListener('resize', function () { if (tige.classList.contains('visible')) disposerTige(); });

  /* ------------------------------------------------------------------ adresses */
  var ROUTES = { accueil: 'Accueil', series: 'Mes séries', classeurs: 'Mes classeurs', classeur: 'Classeur', cartes: 'Mes cartes', carte: 'Fiche', ajout: 'Récolte' };

  function lireAdresse() {
    var h = location.hash.replace(/^#\/?/, '');
    var i = h.indexOf('?');
    var chemin = i < 0 ? h : h.slice(0, i), qs = i < 0 ? '' : h.slice(i + 1);
    var parts = chemin.split('/').filter(Boolean);
    return { nom: parts[0] || '', arg: parts[1], q: new URLSearchParams(qs) };
  }
  function majParam(cle, on) {
    var a = lireAdresse();
    if (!ROUTES[a.nom]) return;
    if (on) a.q.set(cle, '1'); else a.q.delete(cle);
    var base = '#/' + a.nom + (a.nom === 'classeur' ? '/' + etat.page : a.arg ? '/' + a.arg : '');
    var qs = a.q.toString();
    var cible = base + (qs ? '?' + qs : '');
    if (cible !== location.hash) history.replaceState(null, '', cible);
  }
  function naviguer(href) {
    if (href === location.hash) router(); else location.hash = href;
  }

  function router() {
    var a = lireAdresse();
    if (!ROUTES[a.nom]) { location.replace('#/accueil'); return; }
    if (a.nom === 'classeur') {
      var n = parseInt(a.arg, 10);
      if (!(n >= 1 && n <= NB_PAGES)) { location.replace('#/classeur/' + Math.min(NB_PAGES, Math.max(1, n || 1)) + (a.q.toString() ? '?' + a.q : '')); return; }
      etat.page = n;
    }
    if (a.nom === 'carte' && !parIndex.has(parseInt(a.arg, 10))) { location.replace('#/cartes'); return; }
    if (a.nom !== 'ajout') etat.precedente = '#/' + a.nom + (a.nom === 'classeur' ? '/' + etat.page : a.arg ? '/' + a.arg : '');
    rendre(a);
  }

  function toutFermer() {
    fermerTige(true);
    couper();
    $('#volets').innerHTML = '';
    $('#flottants').innerHTML = '';
    document.body.classList.remove('fige');
  }

  function rendre(a, sansEntree) {
    toutFermer();
    etat.route = a.nom;
    vue.innerHTML = VUES[a.nom](a);
    if (!sansEntree) window.scrollTo(0, 0);
    if (!sansEntree && !reduit()) { vue.classList.remove('entre'); void vue.offsetWidth; vue.classList.add('entre'); }
    if (MONTER[a.nom]) MONTER[a.nom](a);
    majSol();
    document.title = (a.nom === 'carte' ? 'Fiche n° ' + p3(a.arg) : ROUTES[a.nom]) + ' · Kibôtos, l’herbier';
    if (a.q.get('menu') === '1') ouvrirTige(true);
    if (!sansEntree) vue.focus({ preventScroll: true });
  }

  function majSol() {
    var t = totaux();
    $('#sol-compte').textContent = t.distinct + ' / ' + t.catalogue;
    var a = lireAdresse();
    $('#sol-lieu').textContent = a.nom === 'carte' ? 'Fiche n° ' + p3(a.arg) : a.nom === 'classeur' ? 'Classeur · p. ' + etat.page : (ROUTES[a.nom] || 'Accueil');
  }

  /* ------------------------------------------------------------------ notes */
  function noter(html) {
    var zone = $('#notes');
    var n = creer('<div class="note">' + html + '</div>');
    zone.innerHTML = '';
    zone.appendChild(n);
    clearTimeout(noter.t);
    noter.t = setTimeout(function () { n.classList.add('sort'); setTimeout(function () { n.remove(); }, 320); }, 3200);
  }

  /* ================================================================== VUES */
  var VUES = {}, MONTER = {};

  /* ------------------------------------------------------------ accueil */
  function motSymbole() {
    return '<a class="mot" href="#/accueil" aria-label="Kibôtos, accueil"><span aria-hidden="true">Kib<span class="o">o' +
      '<svg viewBox="0 0 20 16"><path d="M10 15.4C10 12.6 10 10.8 10.2 8.6" fill="none" stroke="#3E6837" stroke-width="1.7" stroke-linecap="round"/>' +
      '<path d="M10.1 10.4C6.6 10.6 3.4 8.6 2.4 4.6C6.2 4.4 9.2 6.6 10.1 10.4Z" fill="#DFE8C8" stroke="#3E6837" stroke-width="1.4" stroke-linejoin="round"/>' +
      '<path d="M10.2 9C10.6 5 13.4 2 17.8 1.6C17.8 5.6 15 8.6 10.2 9Z" fill="#DFE8C8" stroke="#3E6837" stroke-width="1.4" stroke-linejoin="round"/></svg>' +
      '</span>tos</span></a>';
  }

  function svgSemis() {
    var cols = 18, cell = 18, rows = Math.ceil(cartes.length / cols);
    var W = cols * cell, H = rows * cell + 2;
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">';
    for (var r = 0; r < rows; r++) s += '<line class="rang" x1="2" x2="' + (W - 2) + '" y1="' + ((r + 1) * cell - 1.5) + '" y2="' + ((r + 1) * cell - 1.5) + '"/>';
    cartes.forEach(function (c, k) {
      var x = (k % cols) * cell + cell / 2, y = Math.floor(k / cols) * cell + cell - 1.5;
      if (!c.qty) { s += '<ellipse class="graine-v" cx="' + x + '" cy="' + (y - 2.1) + '" rx="2.4" ry="1.7"/>'; return; }
      var h = 2.4 + Math.min(c.qty, 7) * 1.5;
      s += '<path class="pousse" d="M' + x + ' ' + y + 'V' + (y - h).toFixed(1) + '"/>' +
        '<path class="pousse-f" d="M' + x + ' ' + (y - h + 1.2).toFixed(1) + 'c-1.6-.1-3.5-1.3-3.9-3.3c2-.1 3.6 1.2 3.9 3.3zM' + x + ' ' + (y - h + .5).toFixed(1) + 'c1.5-.3 3.2-1.7 3.4-3.7c-2 .2-3.3 1.7-3.4 3.7z"/>';
    });
    return s + '</svg>';
  }

  function ligne(lbl, val, cls) {
    return '<div class="ligne ' + (cls || '') + '"><dt>' + lbl + '</dt><span class="pointilles" aria-hidden="true"></span><dd>' + val + '</dd></div>';
  }

  /** Le classeur que montre l'accueil, et le moyen d'en changer (noyau : data-kb="choisir-classeur"). */
  function choixClasseur() {
    var ici = K.mesClasseurs.find(function (x) { return x.courant; }) || K.mesClasseurs[0];
    return '<button class="classeur-affiche" type="button" data-kb="choisir-classeur" aria-haspopup="dialog">' +
      '<span class="ca-dos" aria-hidden="true" style="background:' + ici.fond + ';color:' + ici.couverture.ink + '">' + esc(serie.code) + '</span>' +
      '<span class="ca-txt"><small>Classeur affiché' + (serie.accueil === K.niveau ? ' · celui de l’accueil' : '') + '</small><b>' + esc(K.niveauTitre) + '</b></span>' +
      '<span class="ca-go">Changer' + ico('i-suiv') + '</span></button>';
  }

  VUES.accueil = function () {
    var t = totaux();
    var possedees = cartes.filter(function (c) { return c.qty > 0; });
    var chere = possedees.slice().sort(function (a, b) { return b.price - a.price || a.index - b.index; })[0];
    var repetee = possedees.slice().sort(function (a, b) { return b.qty - a.qty || a.index - b.index; })[0];
    var derniere = possedees.slice().sort(function (a, b) { return (b.lastAt || '').localeCompare(a.lastAt || '') || b.seq - a.seq || b.index - a.index; })[0];
    // Groupé par tranches au-delà de 8 exemplaires (KB.repartition) : une ligne par quantité ne tient plus.
    var qs = KB.repartition(possedees);
    var max = Math.max.apply(null, [1].concat(qs.map(function (q) { return q.n; })));
    var pm = prochaineManquante(0);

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
      '    <p class="progres-pct" aria-label="Progression : ' + Math.round(t.pct) + ' %">' + Math.round(t.pct) + '<small> %</small></p>' +
      '    <div class="progres-txt"><p class="surtitre">Progression</p><p><b>' + t.distinct + ' / ' + t.catalogue + '</b> cartes différentes</p></div>' +
      '  </div>' +
      '  <a class="semis" href="#/classeur/1" aria-label="Le semis : une pousse par carte détenue, ' + t.distinct + ' sur ' + t.catalogue + '. Ouvrir le classeur.">' + svgSemis() + '</a>' +
      '  <p class="semis-legende"><span><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M7 13V6" stroke="#3E6837" stroke-width="1.3" stroke-linecap="round"/><path d="M7 7C5 7 3.4 5.6 3 3.6C5 3.6 6.6 5 7 7ZM7 6.4C7.6 4.6 9 3.2 11 3C10.8 5 9.4 6.2 7 6.4Z" fill="#3E6837"/></svg>pousse = carte détenue</span><span>hauteur = exemplaires</span><span><svg viewBox="0 0 14 14" aria-hidden="true"><ellipse cx="7" cy="9" rx="3" ry="2.2" fill="none" stroke="#857A6B" stroke-width="1.1"/></svg>graine = manquante</span></p>' +
      '</section>' +
      '<section class="registre" aria-labelledby="t-reg"><h2 id="t-reg">Registre de l’herbier</h2><dl>' +
      ligne('Cartes différentes', t.distinct + ' <small>/ ' + t.catalogue + '</small>') +
      ligne('dont en un seul exemplaire', t.singles, 'sous') +
      ligne('Exemplaires', ent(t.qty)) +
      ligne('Cartes en double', t.dupCards) +
      ligne('leurs exemplaires en double', ent(t.dupCopies), 'sous') +
      ligne('Exemplaires en trop', ent(t.trop)) +
      ligne('Manquantes', t.manquantes) +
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
        var v = q.n;
        return '<div class="barre" style="--i:' + i + '"><span class="barre-lbl">' + q.court + ' <small>' + (q.max > 1 ? 'exemplaires' : 'exemplaire') + '</small></span>' +
          '<span class="barre-pied"><span class="barre-tige" style="width:calc((100% - 34px) * ' + (v / max).toFixed(4) + ');--i:' + i + '"></span><span class="barre-val">' + v + '</span></span></div>';
      }).join('') +
      '<figcaption>Cartes détenues 1 fois, 2 fois… groupées au-delà de 8. Une seule teinte : la longueur dit tout.</figcaption></figure>' +
      (pm ? '<a class="raccourci" href="#/classeur/' + pm.page + '">' + ico('i-manquante', 'grand') + '<div><b>Prochaine à récolter</b><small>n° ' + p3(pm.carte.index) + ' · ' + esc(pm.carte.name) + ' — page ' + pm.page + '</small></div>' + ico('i-suiv') + '</a>' : '');
  };

  /* ------------------------------------------------- mes séries, mes classeurs */
  // « Mes séries » : une boîte par série ; « Mes classeurs » : une par fois, chacune à sa couverture.
  function etagere(series, classeurs) {
    var completes = series.filter(function (s) { return s.owned >= s.total; }).length;
    var rayons = [];
    for (var i = 0; i < series.length; i += 2) rayons.push(series.slice(i, i + 2));
    function boite(s) {
      var th = THEMES.get(s.theme) || THEMES.get('classique');
      var pct = Math.round(s.owned / s.total * 100), v = s.voir;
      return '<a class="boite" href="#/classeur/1"' + (s.kb ? ' data-kb="' + s.kb + '"' : '') + ' style="--de:' + th.from + ';--a:' + th.to + ';--encre:' + th.ink + ';--kb-matiere:' + s.matiere + '" aria-label="' + esc(KB.libelleClasseur(s)) + '">' +
        '<span class="boite-sangle" aria-hidden="true"></span>' +
        '<svg class="boite-noeud" viewBox="0 0 34 18" aria-hidden="true"><path d="M17 9C12 2 4 2 4 6.4C4 10.6 12 10.4 17 9ZM17 9C22 2 30 2 30 6.4C30 10.6 22 10.4 17 9ZM17 9L11 17M17 9L23 17" fill="#EDE3CB" stroke="rgba(0,0,0,.35)" stroke-width=".9"/></svg>' +
        '<span class="boite-etiq">' +
        (v.code ? '<span class="be-code">' + esc(s.code) + '</span>' : '') +
        '<span class="be-nom">' + esc(s.titre) + '</span>' +
        (s.sous ? '<span class="be-surnom">' + esc(s.sous) + '</span>' : '') +
        '<span class="be-prog" aria-hidden="true"><i style="width:' + pct + '%"></i></span>' +
        '<span class="be-chiffres">' + [v.cartes ? s.owned + ' / ' + s.total : '', s.owned >= s.total ? '<span class="ok">complète</span>' : v.pourcentage ? pct + ' %' : '', v.valeur ? KB.eur(s.valueEur || 0) : ''].filter(Boolean).join(' · ') + '</span>' +
        '</span>' +
        (s.fois ? '<span class="boite-fois">' + s.fois + '</span>' : '') +
                '</a>';
    }
    return '' +
      '<header class="tete"><div><p class="surtitre">L’étagère</p><h1 class="titre">Mes <em>' + (classeurs ? 'classeurs' : 'séries') + '</em></h1></div>' +
      '<p class="tete-date"><b>' + pluriel(series.length, 'boîte', 'boîtes') + '</b>' + pluriel(completes, 'complète', 'complètes') + '</p></header>' +
      '<p class="etagere-note">' + (classeurs
        ? 'Une série faite deux fois, ce sont deux boîtes.' + (KB.texteClasseurs() ? ' ' + esc(KB.texteClasseurs()) + '.' : '') + ' <a href="#/classeurs" data-kb="couvertures">Choisir leurs couvertures</a>.'
        : 'Chaque série est une boîte d’herbier, toilée à sa couleur. Touchez-en une pour l’ouvrir.') + '</p>' +
      '<div class="etagere">' + rayons.map(function (r, i) {
        return '<div class="rayon"><div class="rayon-boites">' + r.map(boite).join('') + '</div><div class="planche-bois" aria-hidden="true"><span>Rayon ' + 'ABCDEF'[i] + '</span></div></div>';
      }).join('') + '</div>';
  }
  VUES.series = function () { return etagere(K.mesSeries, false); };
  VUES.classeurs = function () { return etagere(K.mesClasseurs, true); };

  /* ------------------------------------------------------------ classeur */
  function poche(c) {
    if (c.qty) {
      return '<a class="poche pleine" href="#/carte/' + c.index + '" data-i="' + c.index + '" aria-label="' + esc(c.name) + ', n° ' + p3(c.index) + (c.qty > 1 ? ', ' + c.qty + ' exemplaires' : '') + '">' +
        '<img src="' + src(c) + '" alt="" width="444" height="620" draggable="false">' + BANDES +
        (c.qty > 1 ? '<span class="qte">×' + c.qty + '</span>' : '') + '</a>';
    }
    return '<a class="poche vide" href="#/carte/' + c.index + '" data-i="' + c.index + '" data-kb-poche="' + c.index + '" aria-label="n° ' + p3(c.index) + ', ' + esc(c.name) + ' : manquante">' + contour(c.index) +
      '<span class="vide-num">' + p3(c.index) + '</span><span class="vide-etiq"><small>à récolter</small><span>' + esc(c.name) + '</span></span></a>';
  }

  function planche(p) {
    var cs = cartesPage(p), st = statutPage(p);
    var complete = st.statut === 'complete';
    var marque = complete && etat.marquer;
    var html = cs.map(poche).join('');
    for (var k = cs.length; k < PAR_PAGE; k++) {
      html += '<div class="poche fin" aria-hidden="true">' + (k === cs.length + 1 ? '<p class="fin-note">Fin de la série</p>' : '') + '</div>';
    }
    var premier = cs[0].index, dernier = cs[cs.length - 1].index;
    return '<article class="planche courante' + (marque ? ' liseree' : '') + '" data-page="' + p + '" aria-label="Page ' + p + ' sur ' + NB_PAGES + ' : ' + st.owned + ' cartes sur ' + st.slots + (complete ? ', page complète' : '') + '">' +
      '<div class="poches" style="--cols:' + serie.binder.cols + '" data-cols="' + serie.binder.cols + '">' + html + '</div>' +
      '<footer class="planche-pied">' + (marque ? cachet(p) : '') +
      '<p class="etiq-herbier"><b>Herbier Kibôtos</b><i>' + esc(serie.name) + '</i> · p.\u00a0' + p + '<br>n° ' + p3(premier) + '–' + p3(dernier) + ' · ' +
      (complete ? '<span class="ok">complète</span>' : st.owned + ' sur ' + st.slots) + '</p></footer>' +
      '<span class="reflet" aria-hidden="true"></span></article>';
  }

  function resumePage(p) {
    var st = statutPage(p), manque = st.slots - st.owned;
    return st.statut === 'complete' ? 'complète · ' + st.owned + '/' + st.slots : st.owned + '/' + st.slots + ' · ' + pluriel(manque, 'manquante', 'manquantes');
  }

  VUES.classeur = function () {
    var p = etat.page;
    return '' +
      '<header class="cl-tete"><div><p class="surtitre">Herbier · ' + serie.code + ' · ' + serie.total + ' cartes</p><h1 class="titre">' + esc(serie.name) + '</h1></div>' +
      '<span class="cl-actions"><button class="btn-reglages carre" type="button" data-kb="reglages-classeur" aria-haspopup="dialog" aria-label="Ce classeur : couverture, format, pochettes vides">' + ico('i-palette') + '</button>' +
      '<button class="btn-reglages" type="button" data-act="reglages" aria-haspopup="dialog">' + ico('i-reglages') + '<span>Pages</span></button></span></header>' +
      '<div class="pile" id="pile" style="--ratio:' + (serie.binder.cols * 63 / (serie.binder.rows * 88)).toFixed(3) + '" data-reste="' + Math.min(2, NB_PAGES - p) + '">' + planche(p) + '</div>' +
      '<nav class="cl-nav" aria-label="Tourner les pages">' +
      '<button class="cl-fleche" type="button" id="prec" data-act="tourner" data-sens="-1" aria-label="Page précédente">' + ico('i-prec') + '</button>' +
      '<button class="cl-page" type="button" data-act="reglages" aria-haspopup="dialog" id="cl-page"></button>' +
      '<button class="cl-fleche" type="button" id="suiv" data-act="tourner" data-sens="1" aria-label="Page suivante">' + ico('i-suiv') + '</button>' +
      '</nav>';
  };

  function majNav() {
    var p = etat.page, b = $('#cl-page');
    if (!b) return;
    b.innerHTML = '<b>Page ' + p + ' sur ' + NB_PAGES + '</b><small>' + resumePage(p) + '</small>';
    b.setAttribute('aria-label', 'Page ' + p + ' sur ' + NB_PAGES + ', ' + resumePage(p) + ' : ouvrir la carte des pages');
    $('#prec').disabled = p <= 1;
    $('#suiv').disabled = p >= NB_PAGES;
    var pile = $('#pile'); if (pile) pile.dataset.reste = Math.min(2, NB_PAGES - p);
    majSol();
  }

  function arrivee(pl) {
    var c = $('.cachet', pl);
    if (c && !reduit()) { c.classList.remove('eclot'); void c.offsetWidth; c.classList.add('eclot'); }
  }

  MONTER.classeur = function (a) {
    majNav();
    var pile = $('#pile');
    arrivee($('.planche', pile));
    brancherGlisse(pile);
    if (a.q.get('reglages') === '1') ouvrirReglages(true);
  };

  /* Tourner la page : la feuille du dessus se soulève par son coin et part sur la gauche ;
     revenir en arrière la repose par-dessus. */
  var LEVE = 'translate(-3%, -2.6%) rotate(-2.6deg) scale(1.025)';
  var HORS = 'translate(-128%, 4%) rotate(-11deg) scale(1.02)';
  var ADOUCI = 'cubic-bezier(.45,.05,.25,1)';
  var enCours = null;

  function couper() {
    if (!enCours) return;
    var e = enCours; enCours = null;
    e.anims.forEach(function (x) { x.cancel(); });
    e.nettoyer();
  }

  function preparer(cible) {
    var pile = $('#pile');
    var ancienne = $('.planche.courante', pile);
    var sens = cible > etat.page ? 1 : -1;
    var nouvelle = creer(planche(cible));
    nouvelle.classList.remove('courante');
    if (sens > 0) { nouvelle.classList.add('dessous'); pile.insertBefore(nouvelle, ancienne); }
    else { nouvelle.classList.add('dessus'); nouvelle.style.transform = HORS; pile.appendChild(nouvelle); }
    return { pile: pile, ancienne: ancienne, nouvelle: nouvelle, sens: sens, cible: cible };
  }

  function jouer(t, depart) {
    etat.page = t.cible;
    history.replaceState(null, '', '#/classeur/' + t.cible);
    KB.effet('page');
    etat.precedente = '#/classeur/' + t.cible;
    majNav();
    function fin() {
      t.ancienne.remove();
      t.nouvelle.getAnimations().forEach(function (x) { x.cancel(); });
      t.nouvelle.classList.remove('dessous', 'dessus', 'levee');
      t.nouvelle.style.transform = '';
      t.nouvelle.classList.add('courante');
      var cc = $('.cachet', t.nouvelle);
      if (!cc || !cc.classList.contains('eclot')) arrivee(t.nouvelle);
    }
    if (reduit()) { fin(); return; }
    var mobile = t.sens > 0 ? t.ancienne : t.nouvelle;
    var autre = t.sens > 0 ? t.nouvelle : t.ancienne;
    mobile.classList.add('levee');
    mobile.style.transform = '';
    var frames = t.sens > 0
      ? (depart ? [{ transform: depart }, { transform: HORS }] : [{ transform: 'none' }, { transform: LEVE, offset: 0.28 }, { transform: HORS }])
      : (depart ? [{ transform: depart }, { transform: 'none' }] : [{ transform: HORS }, { transform: LEVE, offset: 0.72 }, { transform: 'none' }]);
    var duree = depart ? 380 : 660;
    var a = mobile.animate(frames, { duration: duree, easing: ADOUCI, fill: 'forwards' });
    var b = autre.animate(t.sens > 0
      ? [{ transform: 'scale(.975) translateY(5px)', filter: 'brightness(.93)' }, { transform: 'none', filter: 'none' }]
      : [{ filter: 'none' }, { filter: 'brightness(.93)' }], { duration: duree, easing: 'ease-out', fill: 'forwards' });
    var c = $('.reflet', mobile).animate([{ opacity: 0 }, { opacity: 0.95, offset: 0.3 }, { opacity: 0.25 }], { duration: duree, easing: 'ease-out' });
    var eclosion = setTimeout(function () { if (t.sens > 0) arrivee(t.nouvelle); }, duree * 0.4);
    var moi = { anims: [a, b, c], nettoyer: function () { clearTimeout(eclosion); fin(); } };
    enCours = moi;
    a.onfinish = function () { if (enCours === moi) { enCours = null; clearTimeout(eclosion); fin(); } };
  }

  function allerA(cible) {
    if (!$('#pile') || cible === etat.page) return;
    if (cible < 1 || cible > NB_PAGES) { buter(cible < etat.page ? -1 : 1); return; }
    couper();
    jouer(preparer(cible));
  }
  function tourner(sens) { allerA(etat.page + sens); }

  function buter(sens) {
    var pl = $('#pile .planche.courante');
    if (!pl || reduit()) return;
    pl.animate([{ transform: 'none' }, { transform: 'translateX(' + (-sens * 14) + 'px) rotate(' + (-sens * .8) + 'deg)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
  }

  function brancherGlisse(pile) {
    var d = null, bloquerClic = false;
    pile.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      d = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), actif: false, t: null, dx: 0 };
    });
    pile.addEventListener('pointermove', function (e) {
      if (!d || e.pointerId !== d.id) return;
      var dx = e.clientX - d.x0, dy = e.clientY - d.y0;
      if (!d.actif) {
        if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.3) {
          d.actif = true;
          try { pile.setPointerCapture(e.pointerId); } catch (err) { /* rien */ }
          couper();
          d.sens = dx < 0 ? 1 : -1;
          var cible = etat.page + d.sens;
          d.t = (cible >= 1 && cible <= NB_PAGES) ? preparer(cible) : null;
        } else if (Math.abs(dy) > 14) { d = null; return; } else return;
      }
      var W = pile.offsetWidth;
      dx = d.sens > 0 ? Math.min(dx, 0) : Math.max(dx, 0);
      d.dx = dx; d.t1 = performance.now();
      var cur = $('.planche.courante', pile);
      if (!d.t) { cur.style.transform = 'translateX(' + (dx * 0.18) + 'px)'; return; }
      var k = Math.abs(dx) / W;
      if (d.sens > 0) {
        d.t.ancienne.classList.add('levee');
        d.t.ancienne.style.transform = 'translate(' + dx + 'px, ' + (-k * 22).toFixed(1) + 'px) rotate(' + (-k * 9).toFixed(2) + 'deg) scale(' + (1 + Math.min(k, .3) * 0.08).toFixed(3) + ')';
      } else {
        var x = -1.28 * W + dx * 1.15;
        d.t.nouvelle.classList.add('levee');
        d.t.nouvelle.style.transform = 'translate(' + Math.min(0, x).toFixed(1) + 'px, ' + ((1 - k) * 16).toFixed(1) + 'px) rotate(' + (-(1 - k) * 11).toFixed(2) + 'deg)';
      }
    });
    function fin(e, annule) {
      if (!d || (e && e.pointerId !== d.id)) return;
      var g = d; d = null;
      if (!g.actif) return;
      bloquerClic = true; setTimeout(function () { bloquerClic = false; }, 350);
      var cur = $('.planche.courante', pile);
      if (!g.t) { cur.animate([{ transform: cur.style.transform || 'none' }, { transform: 'none' }], { duration: 240, easing: 'ease-out' }); cur.style.transform = ''; return; }
      var W = pile.offsetWidth;
      var v = Math.abs(g.dx) / Math.max(1, (g.t1 || performance.now()) - g.t0);
      var mobile = g.sens > 0 ? g.t.ancienne : g.t.nouvelle;
      var depart = mobile.style.transform || 'none';
      if (!annule && (Math.abs(g.dx) > W * 0.24 || (v > 0.55 && Math.abs(g.dx) > 30))) {
        jouer(g.t, depart);
      } else {
        mobile.style.transform = '';
        var retour = mobile.animate([{ transform: depart }, { transform: g.sens > 0 ? 'none' : HORS }], { duration: 260, easing: 'ease-out' });
        retour.onfinish = function () { g.t.nouvelle.remove(); g.t.ancienne.classList.remove('levee'); };
      }
    }
    pile.addEventListener('pointerup', function (e) { fin(e, false); });
    pile.addEventListener('pointercancel', function (e) { fin(e, true); });
    pile.addEventListener('click', function (e) { if (bloquerClic) { e.preventDefault(); e.stopPropagation(); } }, true);
  }

  /* ------------------------------------------------------------ réglages du classeur */
  function bilanPages() {
    var c = 0, i = 0, v = 0;
    for (var p = 1; p <= NB_PAGES; p++) { var s = statutPage(p).statut; if (s === 'complete') c++; else if (s === 'vide') v++; else i++; }
    return { c: c, i: i, v: v };
  }

  function ouvrirReglages(depuisAdresse) {
    var b = bilanPages();
    var pm = prochaineManquante(etat.page);
    var cases = '';
    for (var p = 1; p <= NB_PAGES; p++) {
      var st = statutPage(p), cs = cartesPage(p), mat = '';
      for (var k = 0; k < PAR_PAGE; k++) mat += '<i class="' + (cs[k] ? (cs[k].qty ? 'p' : '') : 'x') + '"></i>';
      var lib = st.statut === 'complete' ? 'complète' : st.statut === 'vide' ? 'vide' : 'incomplète';
      cases += '<button type="button" class="cp ' + st.statut + '" data-act="aller" data-page="' + p + '"' + (p === etat.page ? ' aria-current="page"' : '') +
        ' aria-label="Page ' + p + ' : ' + lib + ', ' + st.owned + ' sur ' + st.slots + '">' +
        '<span class="cp-mat" aria-hidden="true">' + mat + '</span><span class="cp-num">' + p + '</span><span class="cp-ct">' + st.owned + '/' + st.slots + '</span>' +
        '<span class="cp-jauge" aria-hidden="true"><i style="width:' + Math.round(st.owned / st.slots * 100) + '%"></i></span>' +
        (st.statut === 'complete' ? MINI_FLEUR : '') + '</button>';
    }
    var html = '<div class="volet-fond" data-act="fermer-volet"></div>' +
      '<section class="volet" role="dialog" aria-modal="true" aria-labelledby="reg-titre">' +
      '<header class="volet-tete"><div><h2 id="reg-titre">Les pages du classeur</h2><p>' + esc(serie.name) + ' · ' + serie.binder.rows + ' × ' + serie.binder.cols + ' pochettes</p></div>' +
      '<button class="btn-rond" type="button" data-act="fermer-volet" aria-label="Fermer les réglages">' + ico('i-fermer') + '</button></header>' +
      '<section><button type="button" class="coche" role="checkbox" aria-checked="' + etat.marquer + '" data-act="marquer"><span class="coche-boite">' + ico('i-coche') + '</span>' +
      '<span><b>Marquer les pages complètes</b><small>Une fleur pressée, en cachet, sur chaque planche garnie.</small></span></button></section>' +
      '<section><h3>Carte des pages</h3><p class="carte-pages-bilan"><b>' + pluriel(b.c, 'complète', 'complètes') + '</b> · ' + pluriel(b.i, 'incomplète', 'incomplètes') + ' · ' + pluriel(b.v, 'vide', 'vides') + '</p>' +
      '<div class="carte-pages">' + cases + '</div></section>' +
      (pm ? '<section><button type="button" class="btn mousse btn-manquante" data-act="manquante">' + ico('i-manquante', 'grand') + '<span><b>Aller à la prochaine manquante</b><small>n° ' + p3(pm.carte.index) + ' · ' + esc(pm.carte.name) + ' — page ' + pm.page + '</small></span></button></section>' : '') +
      '</section>';
    $('#volets').innerHTML = html;
    document.body.classList.add('fige');
    if (!depuisAdresse) majParam('reglages', true);
    if (!depuisAdresse) setTimeout(function () { var x = $('.volet .btn-rond'); if (x) x.focus({ preventScroll: true }); }, 50);
  }

  function fermerVolet(puis) {
    var v = $('.volet'), f = $('.volet-fond');
    if (!v) { if (puis) puis(); return; }
    majParam('reglages', false);
    document.body.classList.remove('fige');
    if (reduit()) { $('#volets').innerHTML = ''; if (puis) puis(); return; }
    v.classList.add('sort'); if (f) f.style.opacity = '0';
    setTimeout(function () { $('#volets').innerHTML = ''; if (puis) puis(); }, 230);
  }

  /* ------------------------------------------------------------ mes cartes */
  var FILTRES = [
    { v: 'toutes', lbl: 'Toutes', test: function () { return true; } },
    { v: 'possedees', lbl: 'Possédées', test: function (c) { return c.qty > 0; } },
    { v: 'manquantes', lbl: 'Manquantes', test: function (c) { return !c.qty; } },
    { v: 'double', lbl: 'En double', test: function (c) { return c.qty > 1; } }
  ];
  var TRIS = [
    { v: 'numero', lbl: 'Numéro', ico: 'i-numero' },
    { v: 'valeur', lbl: 'Valeur', ico: 'i-valeur' },
    { v: 'quantite', lbl: 'Quantité', ico: 'i-quantite' },
    { v: 'date', lbl: 'Date', ico: 'i-date' }
  ];

  function correspond(c, q) {
    if (!q) return true;
    var m = q.trim().match(/^0*(\d+)\s*(\/\s*[A-Za-z0-9]*)?$/);
    if (m) {
      var n = m[1];
      return m[2] ? c.index === Number(n) : (String(c.index).indexOf(n) === 0);
    }
    return plat(c.name).indexOf(plat(q.trim())) >= 0;
  }

  function listeCartes() {
    var f = FILTRES.find(function (x) { return x.v === etat.filtre; });
    var s = etat.sens[etat.tri];
    var l = cartes.filter(function (c) {
      return f.test(c) && (etat.fav === 'toutes' || c.favorites.indexOf(etat.fav) >= 0) && correspond(c, etat.q);
    });
    var cmp = {
      numero: function (a, b) { return (a.index - b.index) * s; },
      valeur: function (a, b) { return (a.price - b.price) * s || a.index - b.index; },
      quantite: function (a, b) { return (a.qty - b.qty) * s || a.index - b.index; },
      date: function (a, b) {
        if (!a.lastAt && !b.lastAt) return a.index - b.index;
        if (!a.lastAt) return 1; if (!b.lastAt) return -1;
        return (a.lastAt.localeCompare(b.lastAt) || a.seq - b.seq) * s || a.index - b.index;
      }
    }[etat.tri];
    return l.sort(cmp);
  }

  function vignette(c) {
    var leg = '<span class="v-leg"><b>' + p3(c.index) + '</b><span>' + esc(c.name) + '</span></span>';
    if (c.qty) {
      return '<a class="vignette" href="#/carte/' + c.index + '" aria-label="' + esc(c.name) + ', n° ' + p3(c.index) + (c.qty > 1 ? ', ' + c.qty + ' exemplaires' : '') + '">' +
        '<span class="v-img"><img src="' + src(c) + '" alt="" width="444" height="620" loading="lazy"><span class="bande b1"></span>' + (c.qty > 1 ? '<span class="qte">×' + c.qty + '</span>' : '') + '</span>' + leg + '</a>';
    }
    return '<a class="vignette manque" href="#/carte/' + c.index + '" aria-label="' + esc(c.name) + ', n° ' + p3(c.index) + ' : manquante">' +
      '<span class="v-img">' + contour(c.index) + '<span class="vide-num">' + p3(c.index) + '</span><span class="vide-etiq"><small>à récolter</small></span></span>' + leg + '</a>';
  }

  function libelleFiltres() {
    var f = FILTRES.find(function (x) { return x.v === etat.filtre; }).lbl;
    var t = TRIS.find(function (x) { return x.v === etat.tri; }).lbl.toLowerCase();
    var fav = etat.fav === 'toutes' ? '' : ' · ' + K.favorites.find(function (x) { return x.id === etat.fav; }).name;
    return f + ' · par ' + t + (etat.sens[etat.tri] > 0 ? ' ↑' : ' ↓') + fav + (etat.q ? ' · « ' + etat.q + ' »' : '');
  }

  VUES.cartes = function () {
    var t = totaux();
    return '' +
      '<header class="tete"><div><p class="surtitre">' + esc(serie.name) + ' · ' + serie.code + '</p><h1 class="titre">Mes <em>cartes</em></h1></div>' +
      '<p class="tete-date"><b>' + t.distinct + ' possédées</b>sur ' + t.catalogue + '</p></header>' +
      '<div class="recherche" role="search">' + ico('i-loupe') +
      '<label class="vh" for="champ-cartes">Chercher une carte par nom ou numéro</label>' +
      '<input id="champ-cartes" class="champ" type="search" inputmode="search" autocomplete="off" placeholder="Chercher : nom ou numéro" value="' + esc(etat.q) + '">' +
      '<button type="button" class="effacer" data-act="effacer" aria-label="Effacer la recherche"' + (etat.q ? '' : ' hidden') + '>' + ico('i-fermer') + '</button>' +
      '</div>' +
      '<p class="resume" id="resume" aria-live="polite"></p>' +
      '<button class="lien-histo" type="button" data-kb="historique" aria-haspopup="dialog">' + ico('i-historique') + 'Historique : ajouts, échanges, ventes</button>' +
      '<div class="grille" id="grille"></div>';
  };

  function majGrille() {
    var l = listeCartes();
    var g = $('#grille');
    if (!g) return;
    g.innerHTML = l.length ? l.map(vignette).join('') : '<p class="rien">' + ico('i-graine') + 'Rien n’a germé ici.<br>Essayez un autre filtre.</p>';
    $('#resume').innerHTML = '<b>' + l.length + '</b> ' + (l.length > 1 ? 'cartes' : 'carte') + ' · ' + esc(libelleFiltres());
    var bn = $('#b-n'); if (bn) bn.textContent = l.length;
    var bs = $('#b-s'); if (bs) bs.textContent = libelleFiltres();
    var jn = $('#j-n'); if (jn) jn.textContent = pluriel(l.length, 'carte affichée', 'cartes affichées');
  }

  MONTER.cartes = function (a) {
    $('#flottants').innerHTML = '<button type="button" class="bordure" id="bordure" data-act="filtres" aria-expanded="false" aria-controls="jardiniere">' + ico('i-sachet', 'grand') +
      '<span class="b-txt"><b>Filtres et tri</b><small id="b-s"></small></span><span class="b-n" id="b-n" aria-label="cartes affichées"></span></button>';
    majGrille();
    var champ = $('#champ-cartes');
    champ.addEventListener('input', function () { etat.q = champ.value; $('.effacer').hidden = !etat.q; majGrille(); });
    if (a.q.get('filtres') === '1') ouvrirJardiniere(true);
  };

  function piquetSVG() {
    return '<svg class="forme-p" viewBox="0 0 80 88" preserveAspectRatio="none" aria-hidden="true"><path d="M7 2H73Q78 2 78 7V64L40 86L2 64V7Q2 2 7 2Z"/><circle cx="40" cy="8.5" r="3"/></svg>';
  }
  function sachetSVG() {
    return '<svg class="forme-s" viewBox="0 0 80 72" preserveAspectRatio="none" aria-hidden="true"><path class="corps" d="M4 15H76L74 70H6Z"/>' +
      '<path class="rabat" d="M4 15L6 4L11 9L16 4L21 9L26 4L31 9L36 4L41 9L46 4L51 9L56 4L61 9L66 4L71 9L74 4L76 15Z"/></svg>';
  }

  function jardiniereHTML() {
    var comptes = {};
    FILTRES.forEach(function (f) { comptes[f.v] = cartes.filter(function (c) { return f.test(c) && (etat.fav === 'toutes' || c.favorites.indexOf(etat.fav) >= 0); }).length; });
    var favs = [{ id: 'toutes', name: 'Toutes les listes', color: null, count: null }].concat(K.favorites.map(function (f) {
      return { id: f.id, name: f.name, color: f.color, count: cartes.filter(function (c) { return c.favorites.indexOf(f.id) >= 0; }).length };
    }));
    var s = etat.sens[etat.tri];
    return '<header class="volet-tete"><div><h2>La jardinière</h2><p id="j-n"></p></div>' +
      '<button class="btn-rond" type="button" data-act="fermer-filtres" aria-label="Fermer les filtres">' + ico('i-fermer') + '</button></header>' +
      '<section><h3 id="j-montrer">Montrer</h3><div class="plate-bande" role="radiogroup" aria-labelledby="j-montrer">' +
      FILTRES.map(function (f) {
        return '<button type="button" class="piquet-btn" role="radio" aria-checked="' + (etat.filtre === f.v) + '" data-act="filtre" data-v="' + f.v + '">' + piquetSVG() + '<span><b>' + f.lbl + '</b><em>' + comptes[f.v] + '</em></span></button>';
      }).join('') + '</div></section>' +
      '<section><h3><span id="j-tri">Trier par</span><button type="button" class="sens" data-act="sens" aria-label="Ordre : ' + (s > 0 ? 'croissant' : 'décroissant') + ', inverser">' + ico(s > 0 ? 'i-haut' : 'i-bas') + (s > 0 ? 'croissant' : 'décroissant') + '</button></h3>' +
      '<div class="sachets" role="radiogroup" aria-labelledby="j-tri">' +
      TRIS.map(function (t) {
        return '<button type="button" class="sachet-btn" role="radio" aria-checked="' + (etat.tri === t.v) + '" data-act="tri" data-v="' + t.v + '">' + sachetSVG() + ico(t.ico) + '<b>' + t.lbl + '</b></button>';
      }).join('') + '</div></section>' +
      '<section><h3 id="j-fav">Liste de favoris</h3><div class="etiquettes" role="radiogroup" aria-labelledby="j-fav">' +
      favs.map(function (f) {
        return '<button type="button" class="etiq-btn" role="radio" aria-checked="' + (etat.fav === f.id) + '" data-act="fav" data-v="' + f.id + '"' + (f.color ? ' style="--oeil:' + f.color + '"' : '') + '>' + esc(f.name) + (f.count !== null ? ' <small>' + f.count + '</small>' : '') + '</button>';
      }).join('') + '</div></section>';
  }

  function ouvrirJardiniere(depuisAdresse) {
    var j = $('#jardiniere');
    if (!j) {
      j = creer('<section class="jardiniere" id="jardiniere" role="region" aria-label="Filtres : la jardinière"></section>');
      $('#flottants').appendChild(j);
    }
    j.innerHTML = jardiniereHTML();
    var b = $('#bordure'); if (b) { b.hidden = true; b.setAttribute('aria-expanded', 'true'); }
    majGrille();
    // la jardinière monte du sol : on amène les résultats juste au-dessus d'elle
    var res = $('#resume');
    if (res) window.scrollTo({ top: Math.max(0, res.getBoundingClientRect().top + window.scrollY - 12), behavior: depuisAdresse || reduit() ? 'auto' : 'smooth' });
    if (!depuisAdresse) { majParam('filtres', true); setTimeout(function () { var c = $('.piquet-btn[aria-checked="true"]', j); if (c) c.focus({ preventScroll: true }); }, 60); }
  }
  function rafraichirJardiniere() {
    var j = $('#jardiniere'); if (!j) return;
    var sc = j.scrollTop;
    j.innerHTML = jardiniereHTML(); j.scrollTop = sc;
    majGrille();
  }
  function fermerJardiniere() {
    var j = $('#jardiniere'); if (!j) return;
    majParam('filtres', false);
    var b = $('#bordure');
    function fin() { j.remove(); if (b) { b.hidden = false; b.setAttribute('aria-expanded', 'false'); b.focus({ preventScroll: true }); } }
    if (reduit()) fin(); else { j.classList.add('sort'); setTimeout(fin, 210); }
  }

  /* ------------------------------------------------------------ fiche */
  VUES.carte = function (a) {
    var c = parIndex.get(parseInt(a.arg, 10));
    var prev = parIndex.get(c.index - 1), next = parIndex.get(c.index + 1);
    var estFav = c.favorites.indexOf(FAV1) >= 0;
    var listes = K.favorites.filter(function (f) { return c.favorites.indexOf(f.id) >= 0; });
    return '' +
      '<nav class="fiche-nav" aria-label="Parcourir les fiches">' +
      '<a class="retour" href="' + KB.retourFiche().hash + '" data-kb="retour">' + ico('i-prec') + esc(KB.retourFiche().libelle) + '</a>' +
      '<div class="duo">' +
      (prev ? '<a class="btn-rond" href="#/carte/' + prev.index + '" data-kb-carte="precedente" aria-label="Fiche précédente : n° ' + p3(prev.index) + '">' + ico('i-prec') + '</a>' : '') +
      (next ? '<a class="btn-rond" href="#/carte/' + next.index + '" data-kb-carte="suivante" aria-label="Fiche suivante : n° ' + p3(next.index) + '">' + ico('i-suiv') + '</a>' : '') +
      '</div></nav>' +
      '<div class="fiche-scene' + (c.qty ? '' : ' absente') + '"><span class="monture"><img src="' + src(c) + '" alt="' + esc(c.name) + ', carte n° ' + c.number + '" width="444" height="620">' + BANDES + '</span>' +
      (c.qty > 1 ? '<span class="qte" aria-hidden="true">×' + c.qty + '</span>' : '') +
      (c.qty ? '' : '<span class="tampon-absente">À récolter</span>') + '</div>' +
      '<div class="fiche-id"><p class="surtitre">Spécimen n° ' + p3(c.index) + ' · ' + esc(serie.name) + '</p><h1 class="titre">' + esc(c.name) + '</h1>' +
      '<p>' + c.number + ' · ' + esc(c.rarity) + ' · ' + (c.qty ? pluriel(c.qty, 'exemplaire', 'exemplaires') : 'manquante') + '</p></div>' +
      '<div class="fiche-actions">' +
      '<button type="button" class="btn fleuri" data-act="un-de-plus" data-i="' + c.index + '">' + ico('i-plus') + 'Ajouter un exemplaire</button>' +
      '<button type="button" class="btn" data-act="favori" data-i="' + c.index + '" aria-pressed="' + estFav + '">' + ico('i-favori') + 'Favori</button>' +
      '</div>' +
      ((c.qtyTotale || c.qty) ? '<div class="fiche-actions"><button type="button" class="btn ceder" data-kb="ceder:' + c.index + '" aria-haspopup="dialog">' + ico('i-echanges') + 'Échanger, donner, vendre…</button></div>' : '') +
      '<section class="etiq-specimen" aria-labelledby="t-etiq"><h2 id="t-etiq">Herbier Kibôtos · étiquette</h2><dl>' +
      ligne('Nom', '<span class="serif-i">' + esc(c.name) + '</span>') +
      ligne('Numéro', c.number) +
      ligne('Rareté', esc(c.rarity)) +
      ligne('Illustrateur', esc(c.illustrator)) +
      ligne('Valeur', eur(c.price), 'valeur') +
      ligne('Exemplaires', c.qty ? '×' + c.qty : 'aucun') +
      ligne('Récoltée le', dateFr(c.firstAt)) +
      ligne('Dernier ajout', dateFr(c.lastAt)) +
      ligne('Favoris', listes.length ? '<span class="fav-liste">' + listes.map(function (f) { return '<span><i style="--c:' + f.color + '"></i>' + esc(f.name) + '</span>'; }).join('') + '</span>' : 'aucune liste') +
      '</dl></section>' +
      '<a class="btn voir-classeur" href="#/classeur/' + pageDe(c.index) + '">' + ico('i-classeur') + 'Voir dans le classeur · page ' + pageDe(c.index) + '</a>';
  };

  /* ------------------------------------------------------------ ajout */
  var MAX_LOT = KB.booster.max();
  VUES.ajout = function () {
    var freq = cartes.filter(function (c) { return c.qty > 0; }).sort(function (a, b) { return b.qty - a.qty || a.index - b.index; }).slice(0, 6);
    return '' +
      '<header class="ajout-tete"><div><p class="surtitre">Ajouter des cartes</p><h1 class="titre">Carnet de <em>récolte</em></h1>' +
      '<p>Tapez « ' + esc(K.exemple) + ' », « ' + esc(K.exempleIndex) + ' » ou un nom. ' + MAX_LOT + ' ' + KB.booster.unite(MAX_LOT) + ' au plus par lot.</p></div>' +
      '<a class="btn-rond" href="' + etat.precedente + '" aria-label="Fermer le carnet">' + ico('i-fermer') + '</a></header>' +
      '<div class="saisie"><label for="champ-ajout">Numéro ou nom de la carte</label>' +
      '<div class="recherche" style="margin-top:0" data-kb-champ>' + ico('i-loupe') +
      '<input id="champ-ajout" class="champ" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(K.exemple + ', ' + K.exempleIndex) + ' ou un nom" role="combobox" aria-expanded="false" aria-controls="sugg" aria-autocomplete="list">' +
      '<button type="button" class="loupe-camera" data-kb="camera" aria-label="Lire une carte avec la caméra">' + ico('i-camera') + '</button></div>' +
      '<ul class="suggestions" id="sugg" role="listbox" aria-label="Suggestions" hidden></ul></div>' +
      '<p class="alerte" id="alerte" role="alert" hidden></p>' +
      '<section class="frequentes"><h3>Souvent ajoutées · un toucher = +1</h3><div>' +
      freq.map(function (c) { return '<button type="button" class="pastille" data-act="ajouter" data-i="' + c.index + '"><img src="' + src(c) + '" alt="" width="444" height="620"><b>' + p3(c.index) + '</b>' + esc(c.name) + '</button>'; }).join('') +
      '</div></section>' +
      '<div class="lot-info"><span><b>Le lot</b></span><span id="lot-n"></span></div>' +
      '<div class="lot-jauge" id="lot-jauge" aria-hidden="true"></div>' +
      '<ul class="carnet" id="carnet" aria-label="Le lot en cours"></ul>' +
      '<div class="ajout-pied"><button type="button" class="btn" data-act="lot-vider">Vider</button>' +
      '<button type="button" class="btn fleuri" data-act="lot-valider" id="valider">' + ico('i-fleur') + 'Valider le lot</button></div>';
  };

  function majLot(neuve) {
    var lot = etat.lot;
    var ex = lot.reduce(function (s, l) { return s + l.n; }, 0);
    var charge = KB.booster.charge(lot, 'n');
    $('#lot-n').textContent = charge + ' ' + KB.booster.unite(charge) + ' sur ' + MAX_LOT + ' · ' + pluriel(ex, 'exemplaire', 'exemplaires');
    // Dix feuilles au plus sur la jauge : au-delà, chacune vaut une part du booster.
    var nj = Math.min(10, MAX_LOT), pj = charge ? Math.max(1, Math.round(charge / MAX_LOT * nj)) : 0;
    var jg = ''; for (var i = 0; i < nj; i++) jg += '<i class="' + (i < pj ? 'p' : '') + '"></i>';
    $('#lot-jauge').innerHTML = jg;
    $('#carnet').innerHTML = lot.length ? lot.map(function (l, k) {
      var c = parIndex.get(l.index);
      return '<li class="lot-ligne' + (k === 0 && neuve ? ' neuve' : '') + '"><img src="' + src(c) + '" alt="" width="444" height="620">' +
        '<span class="l-txt"><b>' + esc(c.name) + '</b><small>' + c.number + ' · ' + (c.qty ? 'déjà ×' + c.qty : 'nouvelle') + '</small></span>' +
        '<span class="compteur"><button type="button" data-act="moins" data-i="' + c.index + '" aria-label="' + (l.n > 1 ? 'Un de moins' : 'Retirer') + ' : ' + esc(c.name) + '">' + ico(l.n > 1 ? 'i-moins' : 'i-fane') + '</button>' +
        '<output aria-live="polite">' + l.n + '</output>' +
        '<button type="button" data-act="plus" data-i="' + c.index + '" aria-label="Un de plus : ' + esc(c.name) + '">' + ico('i-plus') + '</button></span></li>';
    }).join('') : '<li class="carnet-vide">' + ico('i-pousse') + 'Le carnet est vierge. Chaque carte saisie s’y inscrit en tête ; la même carte saisie deux fois remonte et compte un exemplaire de plus.</li>';
    $('#valider').disabled = !lot.length;
  }

  function ajouterAuLot(index) {
    var c = parIndex.get(index); if (!c) return false;
    var al = $('#alerte');
    var k = etat.lot.findIndex(function (l) { return l.index === index; });
    if (!KB.booster.accepte(etat.lot, 'n', k < 0)) {
      al.hidden = false; al.textContent = KB.booster.refus();
      return false;
    }
    al.hidden = true;
    var l = k >= 0 ? etat.lot.splice(k, 1)[0] : { index: index, n: 0 };
    l.n++;
    etat.lot.unshift(l);
    KB.effet('ajout');
    majLot(true);
    return true;
  }
  function retirerDuLot(index) {
    var kk = etat.lot.findIndex(function (l) { return l.index === index; });
    if (kk >= 0) { etat.lot[kk].n--; if (!etat.lot[kk].n) etat.lot.splice(kk, 1); }
    $('#alerte').hidden = true;
    majLot(false);
  }
  function validerLot() {
    if (!etat.lot.length) return;
    KB.ajouterLot(etat.lot.map(function (l) { return { index: l.index, qty: l.n }; }));
    var n = 0;
    etat.lot.slice().reverse().forEach(function (l) {
      var cv = parIndex.get(l.index);
      cv.qty += l.n; n += l.n; cv.lastAt = AUJOURDHUI; if (!cv.firstAt) cv.firstAt = AUJOURDHUI; cv.seq = ++etat.seq;
    });
    var lignes = etat.lot.length;
    etat.lot = [];
    rendre(lireAdresse(), true);
    noter('Lot validé : <b>' + pluriel(n, 'exemplaire', 'exemplaires') + '</b> sur ' + pluriel(lignes, 'ligne', 'lignes') + ', pressés dans l’herbier.');
  }

  function suggestions(q) {
    if (!q.trim()) return [];
    var m = q.trim().match(/^0*(\d+)\s*(\/\s*[A-Za-z0-9]*)?$/);
    var l = cartes.filter(function (c) { return correspond(c, q); });
    if (m) l.sort(function (a, b) { return (b.index === Number(m[1])) - (a.index === Number(m[1])) || a.index - b.index; });
    return l.slice(0, 6);
  }

  MONTER.ajout = function () {
    majLot(false);
    // La caméra récolte dans le même lot que la saisie.
    KB.lecteur.brancher({
      ajouter: function (c) { return ajouterAuLot(c.index) ? undefined : 'plein'; },
      retirer: function (c) { retirerDuLot(c.index); },
      valider: validerLot
    });
    var champ = $('#champ-ajout'), ul = $('#sugg'), actif = 0, liste = [];
    function dessiner() {
      liste = suggestions(champ.value);
      if (!liste.length) { ul.hidden = true; champ.setAttribute('aria-expanded', 'false'); return; }
      actif = Math.min(actif, liste.length - 1);
      ul.innerHTML = liste.map(function (c, i) {
        return '<li role="presentation"><button type="button" class="sugg" role="option" id="sg-' + i + '" aria-selected="' + (i === actif) + '" data-act="ajouter-sugg" data-i="' + c.index + '">' +
          '<img src="' + src(c) + '" alt="" width="444" height="620"><span><b>' + esc(c.name) + '</b><small>' + c.number + ' · ' + esc(c.rarity) + '</small></span><em>' + (c.qty ? '×' + c.qty : 'nouvelle') + '</em></button></li>';
      }).join('');
      ul.hidden = false; champ.setAttribute('aria-expanded', 'true');
      champ.setAttribute('aria-activedescendant', 'sg-' + actif);
    }
    champ.addEventListener('input', function () { actif = 0; dessiner(); });
    champ.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' && liste.length) { e.preventDefault(); actif = (actif + 1) % liste.length; dessiner(); }
      else if (e.key === 'ArrowUp' && liste.length) { e.preventDefault(); actif = (actif - 1 + liste.length) % liste.length; dessiner(); }
      else if (e.key === 'Enter') { e.preventDefault(); if (liste[actif]) { ajouterAuLot(liste[actif].index); champ.value = ''; dessiner(); } }
      else if (e.key === 'Escape') { champ.value = ''; dessiner(); }
    });
  };

  /* ================================================================== actions */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.dataset.act;
    switch (act) {
      case 'fermer-tige': fermerTige(); break;
      case 'tourner': tourner(Number(el.dataset.sens)); break;
      case 'reglages': ouvrirReglages(); break;
      case 'fermer-volet': fermerVolet(); break;
      case 'marquer': {
        etat.marquer = !etat.marquer; ecrire('plante.marquer', etat.marquer);
        el.setAttribute('aria-checked', String(etat.marquer));
        var pile = $('#pile');
        if (pile) { couper(); var neuve = creer(planche(etat.page)); $('.planche.courante', pile).replaceWith(neuve); arrivee(neuve); }
        break;
      }
      case 'aller': { var p = Number(el.dataset.page); fermerVolet(function () { allerA(p); }); break; }
      case 'manquante': {
        var pm = prochaineManquante(etat.page);
        if (!pm) break;
        fermerVolet(function () {
          allerA(pm.page);
          setTimeout(function () {
            var cible = $('#pile .planche.courante .poche[data-i="' + pm.carte.index + '"]');
            if (cible && !reduit()) cible.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }, { transform: 'scale(1)' }, { transform: 'scale(1.07)' }, { transform: 'scale(1)' }], { duration: 900, easing: 'ease-in-out' });
          }, reduit() ? 0 : 700);
        });
        break;
      }
      case 'effacer': { etat.q = ''; var cq = $('#champ-cartes'); cq.value = ''; el.hidden = true; majGrille(); cq.focus(); break; }
      case 'filtres': ouvrirJardiniere(); break;
      case 'fermer-filtres': fermerJardiniere(); break;
      case 'filtre': etat.filtre = el.dataset.v; rafraichirJardiniere(); break;
      case 'tri': if (etat.tri === el.dataset.v) etat.sens[etat.tri] *= -1; etat.tri = el.dataset.v; rafraichirJardiniere(); break;
      case 'sens': etat.sens[etat.tri] *= -1; rafraichirJardiniere(); break;
      case 'fav': etat.fav = el.dataset.v; rafraichirJardiniere(); break;
      case 'un-de-plus': {
        var c = parIndex.get(Number(el.dataset.i));
        KB.ajouterExemplaire(c);
        c.qty++; c.lastAt = AUJOURDHUI; if (!c.firstAt) c.firstAt = AUJOURDHUI; c.seq = ++etat.seq;
        rendre(lireAdresse(), true);
        noter('Un exemplaire de plus : <b>' + esc(c.name) + '</b> ×' + c.qty + '.');
        break;
      }
      case 'favori': {
        var cf = parIndex.get(Number(el.dataset.i));
        if (!FAV1) { noter('Créez d’abord une liste de favoris dans la version complète.'); break; }
        if (!KB.peutFavori(cf)) break;
        var k = cf.favorites.indexOf(FAV1);
        KB.favori(cf, FAV1, k < 0);
        if (k >= 0) cf.favorites.splice(k, 1); else cf.favorites.push(FAV1);
        rendre(lireAdresse(), true);
        noter('<b>' + esc(cf.name) + '</b> ' + (k >= 0 ? 'quitte' : 'rejoint') + ' « ' + esc(FAV1_NOM) + ' ».');
        break;
      }
      case 'ajouter': ajouterAuLot(Number(el.dataset.i)); break;
      case 'ajouter-sugg': {
        ajouterAuLot(Number(el.dataset.i));
        var ch = $('#champ-ajout'); ch.value = ''; ch.dispatchEvent(new Event('input')); ch.focus();
        break;
      }
      case 'plus': ajouterAuLot(Number(el.dataset.i)); break;
      case 'moins': retirerDuLot(Number(el.dataset.i)); break;
      case 'lot-vider': etat.lot = []; $('#alerte').hidden = true; majLot(false); break;
      case 'lot-valider': validerLot(); break;
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (tige.classList.contains('visible')) { fermerTige(); bourgeon.focus(); return; }
      if ($('.volet')) { fermerVolet(); return; }
      if ($('#jardiniere')) { fermerJardiniere(); return; }
    }
    if (etat.route !== 'classeur' || tige.classList.contains('visible') || $('.volet')) return;
    var cible = e.target;
    if (cible && (cible.tagName === 'INPUT' || cible.tagName === 'TEXTAREA' || cible.isContentEditable)) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); tourner(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); tourner(-1); }
  });

  window.addEventListener('hashchange', router);
  router();
})();
