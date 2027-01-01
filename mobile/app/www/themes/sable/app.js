/* Kibôtos · Sable — thème de l'application mobile. Script classique (pas de module).
   L'écran répond tout de suite ; ajouts, favoris et lots partent au serveur par window.KB. */
(function () {
  'use strict';

  var K = window.KIBOTOS;
  if (!K) { document.getElementById('scene').textContent = 'Données introuvables.'; return; }

  // ————— Outils —————
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var eur = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
  var ent = new Intl.NumberFormat('fr-FR');
  var reduit = window.matchMedia('(prefers-reduced-motion: reduce)');
  var ROMAINS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  var MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ic(id, cls) { return '<svg class="ic ' + (cls || '') + '" aria-hidden="true" focusable="false"><use href="#i-' + id + '"/></svg>'; }
  function src(c) { return K.imageBase + c.image; }
  function n3(c) { return String(c.index).padStart(3, '0'); }
  function norm(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function mod(a, n) { return ((a % n) + n) % n; }
  function dateCourte(iso) { if (!iso) return '—'; var p = iso.split('-').map(Number); return p[2] + ' ' + MOIS[p[1] - 1] + ' ' + p[0]; }
  function aujourdhui() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function pluriel(n, un, plusieurs) { return ent.format(n) + ' ' + (n > 1 ? plusieurs : un); }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOut(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  var cartes = K.cards;
  var parIndex = new Map(cartes.map(function (c) { return [c.index, c]; }));
  var SERIE = K.series.find(function (s) { return s.id === K.currentSeriesId; }) || K.series[0];
  var FAV1 = K.favorites[0] || null;
  var BUT = KB.objectifs;

  // ————— Les chiffres, toujours recalculés depuis les cartes —————
  function bilan() {
    var b = { catalogue: cartes.length, distinct: 0, qty: 0, singles: 0, dupCards: 0, dupCopies: 0, valeur: 0 };
    cartes.forEach(function (c) {
      if (c.qty > 0) {
        b.distinct++; b.qty += c.qty; b.valeur += c.qty * c.price;
        if (c.qty === 1) b.singles++; else { b.dupCards++; b.dupCopies += c.qty; }
      }
    });
    b.extra = b.qty - b.distinct;
    b.valeur = Math.round(b.valeur * 100) / 100;
    return b;
  }
  // Le classeur ne tient que les cartes de l'objectif poursuivi, rangées comme sur l'étagère (KB.classeur).
  function nbPages() { return KB.classeur.pages(); }
  function cartesDePage(p) { return KB.classeur.cartes(p); }
  // Garnie ne veut pas dire complète : il peut rester une reverse à trouver.
  function statutPage(p) {
    var e = KB.classeur.etat(p);
    return { page: p, owned: e.garnies, slots: e.cartes.length, statut: e.statut };
  }
  function compteFavori(id) { return cartes.filter(function (c) { return c.favorites.indexOf(id) >= 0; }).length; }

  // ————— État —————
  var etat = {
    vue: null, page: 1, marquer: true, revers: false,
    f: { voir: 'toutes', tri: 'numero', sens: 1, liste: '', q: '' },
    lot: [], lotValide: null, retour: '#/accueil'
  };

  /* ————— Les heures du cadran : une destination chacune —————
     Doublons et favoris sont des filtres de « Mes cartes » ; échanges et historique
     vivent sur la fiche et dans « Mes cartes ». Le cadran se partage entre ce qui reste. */
  var HEURES = [
    { id: 'accueil', court: 'Accueil', nom: 'Accueil', desc: 'Le tableau de bord : la course du soleil sur la collection.', ic: 'foyer', href: '#/accueil' },
    { id: 'series', court: 'Séries', nom: 'Mes séries', desc: 'Le champ de stèles : un classeur par série.', ic: 'steles', href: '#/series' },
    { id: 'classeurs', court: 'Classeurs', nom: 'Mes classeurs', desc: 'Une stèle par classeur : une série faite deux fois en dresse deux.', ic: 'tablette', href: '#/classeurs' },
    { id: 'cartes', court: 'Cartes', nom: 'Mes cartes', desc: 'La grille, la recherche et les strates de filtres.', ic: 'cartes', href: '#/cartes' },
    { id: 'verifier', court: 'Vérifier', nom: 'Vérifier une carte', desc: 'La caméra dit si vous l’avez, et combien de fois.', ic: 'verifier', kb: 'verifier' },
    { id: 'carnet', court: 'Échanges', nom: 'Carnet d’échange', desc: 'Ce que vous cherchez, ce que vous échangez.', ic: 'echanges', kb: 'carnet' },
    { id: 'catalogue', court: 'Catalogue', nom: 'Catalogue des séries', desc: 'Toutes les séries qui existent : en suivre une autre.', ic: 'carriere', kb: 'catalogue' },
    { id: 'reglages', court: 'Réglages', nom: 'Réglages', desc: 'Le thème, la série affichée, le compte.', ic: 'rose', kb: 'reglages' }
  ];

  var N_H = HEURES.length, PAS = 360 / N_H;

  // ————— Pigments : les couleurs de classeur, broyées comme des terres du désert —————
  var PIGMENTS = {
    classique: { from: '#6B4E2E', to: '#2F2213', ink: '#F8EEDC', accent: '#F2CF8C' },
    ecarlate: { from: '#B23B28', to: '#661812', ink: '#FFF4EC', accent: '#FFE6B8' },
    ocean: { from: '#2C55A4', to: '#16285E', ink: '#F7F5FF', accent: '#BCD5FF' },
    foret: { from: '#2B7254', to: '#123A2A', ink: '#F1FBF4', accent: '#CDF5D8' },
    soleil: { from: '#EDC05A', to: '#CC8F30', ink: '#241400', accent: '#4A2800' },
    amethyste: { from: '#73428F', to: '#34184C', ink: '#FCF4FF', accent: '#EBD2FF' },
    corail: { from: '#AC4D34', to: '#7C2B20', ink: '#FFF6EF', accent: '#FFF0DA' },
    glace: { from: '#D5ECE8', to: '#93C3C4', ink: '#0B2D33', accent: '#0D4650' },
    nuit: { from: '#2B3366', to: '#0E1230', ink: '#EFF1FF', accent: '#BAC4FF' },
    rose: { from: '#B4445F', to: '#771A40', ink: '#FFF2F6', accent: '#FFEDF4' },
    ardoise: { from: '#5F6771', to: '#2C3137', ink: '#F6F8FA', accent: '#EEF2F6' },
    cuivre: { from: '#9A5630', to: '#5A2C14', ink: '#FFF5EB', accent: '#FFF0DC' }
  };

  // ————— Le sceau solaire (argile frappée), construit une fois —————
  (function sceau() {
    var pts = [];
    for (var i = 0; i < 40; i++) {
      var a = i / 40 * Math.PI * 2, r = 44 + Math.sin(i * 2.7) * 1.6 + Math.cos(i * 1.3) * 1.1;
      pts.push((Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1));
    }
    var rayons = '';
    for (var j = 0; j < 12; j++) {
      var b = j / 12 * Math.PI * 2;
      rayons += 'M' + (Math.cos(b) * 13).toFixed(1) + ' ' + (Math.sin(b) * 13).toFixed(1) + 'L' + (Math.cos(b) * 19.5).toFixed(1) + ' ' + (Math.sin(b) * 19.5).toFixed(1);
    }
    var svg = '<symbol id="sceau" viewBox="-50 -50 100 100">' +
      '<defs><radialGradient id="argile" cx="-12" cy="-14" r="64" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#C05A2C"/><stop offset=".7" stop-color="#A2401B"/><stop offset="1" stop-color="#86300F"/></radialGradient>' +
      '<path id="sceau-arc" d="M0 -30a30 30 0 1 1 0 60a30 30 0 1 1 0-60"/></defs>' +
      '<path d="M' + pts.join('L') + 'Z" fill="url(#argile)"/>' +
      '<circle r="38.5" fill="none" stroke="#FBE6C8" stroke-width="1.6" stroke-dasharray="1.2 2.6" stroke-linecap="round"/>' +
      '<text style="font-family:Syne,sans-serif;font-weight:800;font-size:11px;letter-spacing:1.4px" fill="#FBE6C8"><textPath href="#sceau-arc" textLength="186" lengthAdjust="spacing">COMPLÈTE · PLEIN SOLEIL ·</textPath></text>' +
      '<circle r="8.5" fill="#FBE6C8"/><path d="' + rayons + '" stroke="#FBE6C8" stroke-width="2.4" stroke-linecap="round"/>' +
      '</symbol>';
    var sp = document.querySelector('svg.sprite');
    sp.insertAdjacentHTML('beforeend', svg);
  })();
  function sceauHTML(cls) { return '<svg class="' + (cls || 'sceau') + '" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><use href="#sceau"/></svg>'; }

  // ————— Adresses —————
  function lireAdresse() {
    var h = location.hash.replace(/^#/, '');
    try { h = decodeURIComponent(h); } catch (e) { /* adresse mal formée : on garde telle quelle */ }
    var i = h.indexOf('?');
    var chemin = i >= 0 ? h.slice(0, i) : h, qs = i >= 0 ? h.slice(i + 1) : '';
    return { parts: chemin.split('/').filter(Boolean), q: new URLSearchParams(qs) };
  }
  function remplacer(hash) { history.replaceState(null, '', hash); }
  function poserQuery(cle, val) {
    var a = lireAdresse();
    if (val) a.q.set(cle, '1'); else a.q.delete(cle);
    var s = a.q.toString();
    remplacer('#/' + a.parts.join('/') + (s ? '?' + s : ''));
  }
  function heureDeVue(v, q) {
    if (v === 'accueil') return 0;
    if (v === 'series') return 1;
    if (v === 'classeurs' || v === 'classeur') return 2;
    if (v === 'cartes' || v === 'carte') {
      if (q && q.get('voir') === 'double') return 4;
      if (q && q.get('liste')) return 5;
      return 3;
    }
    return 0;
  }

  var scene = $('#scene'), couche = $('#couche');

  function route() {
    var a = lireAdresse(), v = a.parts[0], q = a.q, r = null;
    if (v === 'accueil') r = { vue: 'accueil' };
    else if (v === 'series') r = { vue: 'series' };
    else if (v === 'classeurs') r = { vue: 'classeurs' };
    else if (v === 'classeur') {
      var n = clamp(parseInt(a.parts[1], 10) || 1, 1, nbPages());
      if (String(n) !== a.parts[1]) remplacer('#/classeur/' + n);
      r = { vue: 'classeur', page: n };
    } else if (v === 'cartes') r = { vue: 'cartes' };
    else if (v === 'carte') { var k = parseInt(a.parts[1], 10); if (parIndex.has(k)) r = { vue: 'carte', index: k }; }
    else if (v === 'ajout') r = { vue: 'ajout' };
    if (!r) { remplacer('#/accueil'); r = { vue: 'accueil' }; q = new URLSearchParams(); }

    // Même classeur, autre page : le vent tourne la page au lieu de tout redessiner.
    if (r.vue === 'classeur' && etat.vue === 'classeur' && $('#niches')) {
      if (r.page !== etat.page) tourner(r.page, { sansAdresse: true });
      if (q.get('reglages') === '1' && !etat.revers) retourner(true);
      if (q.get('menu') === '1') ouvrirCadran(); else if (cad.ouvert) fermerCadran(true);
      return;
    }
    if (etat.vue && etat.vue !== 'ajout' && r.vue === 'ajout') etat.retour = '#/' + lireAdresseAvant;
    etat.vue = r.vue;
    document.documentElement.setAttribute('data-vue', r.vue);
    document.documentElement.classList.remove('strates-ouvertes', 'fige');
    couche.innerHTML = '';
    if (r.vue === 'accueil') vueAccueil();
    else if (r.vue === 'series' || r.vue === 'classeurs') vueFouille(r.vue);
    else if (r.vue === 'classeur') vueClasseur(r.page, q.get('reglages') === '1');
    else if (r.vue === 'cartes') vueCartes(q);
    else if (r.vue === 'carte') vueCarte(r.index);
    else if (r.vue === 'ajout') vueAjout();
    window.scrollTo(0, 0);
    allerHeureCadran(heureDeVue(r.vue, q));
    if (q.get('menu') === '1') ouvrirCadran(true); else if (cad.ouvert) fermerCadran(true);
    document.title = titreDe(r) + ' · Kibôtos';
  }
  var lireAdresseAvant = 'accueil';
  window.addEventListener('hashchange', function (e) {
    var avant = (e.oldURL || '').split('#/')[1];
    if (avant && avant.indexOf('ajout') !== 0) lireAdresseAvant = avant.split('?')[0];
    route();
  });
  function titreDe(r) {
    return { accueil: 'Accueil', series: 'Mes séries', classeurs: 'Mes classeurs', classeur: 'Classeur, page ' + r.page, cartes: 'Mes cartes', carte: 'Carte ' + r.index, ajout: 'Ajouter des cartes' }[r.vue];
  }
  // ————— I · Accueil —————
  /** Le classeur que montre l'accueil, et le moyen d'en changer (noyau : data-kb="choisir-classeur"). */
  function choixClasseur() {
    var ici = K.mesClasseurs.find(function (x) { return x.courant; }) || K.mesClasseurs[0];
    return '<button class="classeur-affiche" type="button" data-kb="choisir-classeur" aria-haspopup="dialog">' +
      '<span class="ca-dos" aria-hidden="true" style="background:' + ici.fond + ';color:' + ici.couverture.ink + '">' + esc(SERIE.code) + '</span>' +
      '<span class="ca-txt"><small>Classeur affiché' + (SERIE.accueil === K.niveau ? ' · celui de l’accueil' : '') + '</small><b>' + esc(K.niveauTitre) + '</b></span>' +
      '<span class="ca-go">Changer' + ic('suiv') + '</span></button>';
  }

  /** L'objectif poursuivi : son nom, et la course du soleil en petit. Rien si la série n'en a pas. */
  function choixObjectif() {
    if (!BUT.liste().length) return '';
    var o = BUT.actif(), a = Math.PI * (1 - o.pct / 100), pct = Math.floor(o.pct);
    return '<button class="objectif" type="button" data-kb="objectifs" aria-haspopup="dialog" aria-label="Objectif : ' + esc(o.nom) + ', ' + pct + ' %. Changer">' +
      '<svg viewBox="0 0 26 16" aria-hidden="true"><path d="M3 13a10 10 0 0 1 20 0"/><path d="M1 13.6h24"/><circle cx="' + (13 + 10 * Math.cos(a)).toFixed(1) + '" cy="' + (13 - 10 * Math.sin(a)).toFixed(1) + '" r="3"/></svg>' +
      '<span class="objectif-nom">' + esc(o.nom.length > 14 ? o.court : o.nom) + '</span><span class="objectif-pct">· ' + pct + ' %</span></button>';
  }

  function vueAccueil() {
    var b = bilan(), but = BUT.actif();
    var poss = cartes.filter(function (c) { return c.qty > 0; });
    var chere = poss.slice().sort(function (a, c) { return c.price - a.price || a.index - c.index; })[0];
    var repetee = poss.slice().sort(function (a, c) { return c.qty - a.qty || c.price - a.price || a.index - c.index; })[0];
    var derniere = poss.slice().sort(function (a, c) { return (c.lastAt || '').localeCompare(a.lastAt || '') || c.index - a.index; })[0];
    var d = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

    // Groupé par tranches au-delà de 8 exemplaires (KB.repartition) : une colonne par quantité ne tient plus.
    var cols = KB.repartition(poss);
    var max = Math.max.apply(null, [1].concat(cols.map(function (x) { return x.n; })));
    var grille = ' style="--n:' + Math.max(7, cols.length) + '"', dense = cols.length > 7 ? ' rep--dense' : '';

    var h = '<section class="vue vue-accueil">' +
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
    var t = but.pct / 100, pct = Math.floor(but.pct), cx = 170, cy = 186, r = 150;
    function pt(u, rr) { var a = Math.PI * (1 - u); return [cx + (rr || r) * Math.cos(a), cy - (rr || r) * Math.sin(a)]; }
    var s = pt(t), fait = '', ticks = '';
    for (var i = 0; i <= 10; i++) {
      var p1 = pt(i / 10, r + 6), p2 = pt(i / 10, r + (i % 5 === 0 ? 16 : 11));
      ticks += '<path d="M' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + 'L' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1) + '"/>';
    }
    fait = 'M' + (cx - r) + ' ' + cy + 'A' + r + ' ' + r + ' 0 0 1 ' + s[0].toFixed(1) + ' ' + s[1].toFixed(1);
    var reste = 'M' + s[0].toFixed(1) + ' ' + s[1].toFixed(1) + 'A' + r + ' ' + r + ' 0 0 1 ' + (cx + r) + ' ' + cy;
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

  /* ————— II · Mes séries, III · Mes classeurs : le champ de fouilles —————
     Des stèles dressées dans le sable, vues par la tranche ; celle du milieu s'en dégage, pivote et
     montre sa face. Chacune sort du sable d'autant que son classeur est rempli (--p) : la ligne des
     sommets se lit comme un avancement. « Mes séries » en dresse une par série, « Mes classeurs » une par fois. */
  var champ = null; // l'étagère affichée : { quoi, rayon, liste }
  // La crête du premier plan : un creux au pied de la stèle du milieu, le déblai rejeté de part et d'autre.
  var CRETE = 'M0 24C90 14 190 36 262 27 296 25 312 15 330 15c20 0 28 15 74 16 30 1 62 1 92 0 44-1 52-13 72-13 24 0 34 8 76 9 90 3 166-16 256-5';
  var LOINTAIN = '<svg class="lointain" viewBox="0 0 900 120" aria-hidden="true"><path d="M0 62C120 20 210 30 330 58s190 30 300-2 180-34 270-8v72H0Z"/><path d="M0 92c90-24 190-28 300-6s210 16 330-10 190-14 270 2v42H0Z"/></svg>';
  var DUNE = '<svg class="dune" viewBox="0 0 900 380" aria-hidden="true"><defs>' +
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
  var CARRE = '<svg class="carre" viewBox="0 0 168 74" aria-hidden="true"><path class="carre-corde" d="M34 22h100l20 38H14Z"/><path d="M34 12v14M134 12v14M14 48v18M154 48v18"/><path class="carre-rides" d="M44 34c14-4 26 4 40 0s26-4 40 0M36 46c16-4 30 4 48 0s30-4 48 0"/></svg>';

  function vueFouille(quoi) {
    var series = quoi === 'series', total = (series ? K.mesSeries : K.mesClasseurs).length;
    var note = series ? pluriel(total, 'série suivie', 'séries suivies') : KB.texteClasseurs();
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
    var q = $('#q-stele');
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
    var p = PIGMENTS[c.theme] || c.couverture || PIGMENTS.classique, v = c.voir;
    var compte = [v.cartes ? c.owned + ' / ' + c.total + (c.objectif ? '' : ' cartes') : '', v.valeur ? KB.eur(c.valueEur || 0) : ''].filter(Boolean).join(' · ');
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
  function dresser(force) {
    var el = $('#rayon'), liste = KB.bibliotheque.liste(champ.quoi), avant = {};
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
      var ici = x.getBoundingClientRect().left, de = avant[x.parentNode.dataset.kbLivre], loin = Math.abs(ici - innerWidth / 2);
      if (loin > innerWidth) return;
      var reste = de !== undefined && Math.abs(de - ici) < innerWidth;
      x.animate([{ transform: reste ? 'translateX(' + (de - ici) + 'px)' : 'translateY(62%)' }, { transform: 'none' }],
        { duration: reste ? 380 : 520, delay: reste ? 0 : loin * .55, easing: 'cubic-bezier(.16, .84, .24, 1)', fill: 'backwards' });
    });
  }

  /** Une stèle arrive au milieu : son pied la suit, et le sable coule le long d'elle une fois le geste fini. */
  var coulee = 0;
  function degager(cle) {
    var c = entree(cle);
    $('#pied').innerHTML = '<button type="button" class="rond pied-coeur" data-kb="favori:' + c.cle + '" aria-pressed="' + c.favori + '" aria-label="Favori : ' + esc(c.titre) + '">' + ic('coeur') + '</button>' +
      '<button type="button" class="pierre pierre-ombre" data-kb="' + codeOuvrir(c) + '">Ouvrir</button>' +
      '<button type="button" class="pierre" data-kb="couverture:' + c.id + ':' + (c.niveau || 1) + '" aria-haspopup="dialog">' + ic('palette') + 'Couverture</button>';
    clearTimeout(coulee);
    coulee = setTimeout(function () {
      var face = $('.stele.est-centre .stele-face');
      if (!face) return;
      var r = face.getBoundingClientRect();
      ruisseler(r.left, r.right, $('#pied').getBoundingClientRect().top - 14);
    }, 180);
  }

  function majOutils() {
    var tamis = $('#tamis');
    if (!tamis) return;
    var x = tamis.scrollLeft, tri = KB.bibliotheque.tris().find(function (t) { return t.actif; });
    tamis.innerHTML = KB.bibliotheque.filtres(champ.quoi).map(function (f) {
      return '<button type="button" data-action="tamis" data-biblio-filtre="' + f.cle + '" aria-pressed="' + f.actif + '"><span>' + f.nom + '</span> <em>' + f.n + '</em></button>';
    }).join('');
    tamis.scrollLeft = x;
    $('#tri').innerHTML = ic('trier') + '<span>' + tri.nom + '</span>';
    $('#tri').setAttribute('aria-label', 'Ordre des classeurs : ' + tri.nom + '. Changer');
  }
  function tamiser(choix) {
    KB.bibliotheque.regler(choix);
    majOutils();
    dresser();
  }
  function chercherStele(on) {
    var q = $('#q-stele'), loupe = $('[data-biblio-chercher]');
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
    var l = $('.stele[data-kb-livre="' + cle + '"]');
    if (!l) return;
    l.classList.toggle('favori', favori);
    l.setAttribute('aria-label', KB.libelleClasseur(entree(cle)));
  });

  // ————— III · Classeur —————
  function vueClasseur(page, reglages) {
    etat.page = page; etat.revers = false;
    var h = '<section class="vue vue-classeur">' +
      '<header class="tete-classeur"><div>' +
      (choixObjectif() || '<p class="heure-k"><span class="num">III</span>Classeur</p>') +
      '<h1 class="titre">' + esc(SERIE.name) + '</h1><ol class="folio-points" id="points" aria-hidden="true"></ol></div>' +
      '<span class="tete-actions"><button class="rond" type="button" data-kb="livre" aria-label="Grand classeur : deux pages, téléphone couché">' + ic('couche') + '</button><button class="rond" type="button" data-kb="reglages-classeur" aria-haspopup="dialog" aria-label="Ce classeur : couverture, format, pochettes vides">' + ic('palette') + '</button>' +
      '<button class="rond rond--texte" type="button" data-action="revers" aria-expanded="false" aria-label="Les pages : retourner la tablette">' + ic('revers') + '<span aria-hidden="true">Pages</span></button></span></header>' +
      '<div class="scene-tablette"><div class="tablette" id="tablette" style="--ratio:' + (SERIE.binder.cols * 63 / (SERIE.binder.rows * 88)).toFixed(3) + '">' +
      '<div class="face face-avant" id="avant"><div class="linteau"><p class="folio-txt" id="folio" aria-live="polite"></p><span id="plage"></span><span class="sceau-place" id="sceau-place"></span></div>' +
      '<div class="niches" id="niches" style="--cols:' + SERIE.binder.cols + '" data-cols="' + KB.classeur.colonnes() + '">' + htmlNiches(page) + '</div></div>' +
      '<div class="face face-revers" id="revers-face" aria-hidden="true"></div>' +
      '</div></div>' +
      '<div class="socle" id="socle" aria-live="polite"></div>' +
      '<p class="vh">Balayez la tablette pour tourner la page ; les flèches du clavier aussi.</p></section>';
    scene.innerHTML = h;
    couche.innerHTML =
      '<button class="tourne tourne-prec" type="button" data-action="prec" id="btn-prec"></button>' +
      '<button class="tourne tourne-suiv" type="button" data-action="suiv" id="btn-suiv"></button>';
    majFolio();
    majSceau(false);
    brancherBalayage($('#tablette'));
    if (reglages) retourner(true, true);
  }
  /** Une carte qu'on a, mais pas dans tous les tirages que l'objectif demande : une empreinte en creux, au coin. */
  function marqueManque(c) {
    var m = BUT.manque(c);
    return m.length ? '<span class="empreinte" data-kb-manque="' + c.index + '" title="À trouver : ' + esc(m.join(', ')) + '">' + ic('empreinte') + '</span>' : '';
  }
  function ditManque(c) { var m = BUT.manque(c); return m.length ? ', à trouver en ' + esc(m.join(', ')) : ''; }
  function htmlNiches(p) {
    var h = '', cs = KB.classeur.pochettes(p);
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i];
      if (!c) { h += '<span class="niche niche-muree" aria-hidden="true"' + KB.classeur.poche(p, i) + '><span class="creux"></span></span>'; continue; }
      if (c.qty > 0) {
        h += '<a class="niche" href="#/carte/' + c.index + '" data-i="' + c.index + '" aria-label="' + n3(c) + ', ' + esc(c.name) + (c.qty > 1 ? ', ' + c.qty + ' exemplaires' : '') + ditManque(c) + '">' +
          '<img src="' + src(c) + '" alt="" width="63" height="88" draggable="false">' + (c.qty > 1 ? '<span class="qte">×' + c.qty + '</span>' : '') + marqueManque(c) + KB.classeur.marque(c) + '</a>';
      } else {
        h += '<a class="niche niche-vide" href="#/carte/' + c.index + '" data-i="' + c.index + '"' + KB.classeur.poche(p, i) + ' aria-label="' + n3(c) + ', ' + esc(c.name) + ', manquante">' +
          '<span class="creux"><span class="grave">' + n3(c) + '</span><span class="creux-nom">' + esc(c.name) + '</span></span>' + KB.classeur.marque(c) + '</a>';
      }
    }
    return h;
  }
  function majFolio() {
    var p = etat.page, pages = nbPages(), f = $('#folio');
    if (!f) return;
    f.innerHTML = KB.classeur.repere(p);
    var plage = KB.classeur.plage(p);
    $('#plage').textContent = plage ? 'cartes ' + plage.de + ' à ' + plage.a : 'page vide';
    $('#points').innerHTML = Array.from({ length: pages }, function (_, i) {
      var s = statutPage(i + 1).statut;
      return '<li class="' + (s === 'complete' ? 'c' : s === 'partielle' ? 'p' : '') + (i + 1 === p ? ' ici' : '') + '"></li>';
    }).join('');
    var bp = $('#btn-prec'), bs = $('#btn-suiv');
    bp.disabled = p <= 1; bs.disabled = p >= pages;
    bp.innerHTML = ic('prec') + '<span><b>' + (p > 1 ? p - 1 : '·') + '</b><small>' + (p > 1 ? 'préc.' : 'début') + '</small></span>';
    bs.innerHTML = '<span><b>' + (p < pages ? p + 1 : '·') + '</b><small>' + (p < pages ? 'suiv.' : 'fin') + '</small></span>' + ic('suiv');
    majSocle();
    bp.setAttribute('aria-label', 'Page précédente' + (p > 1 ? ' : ' + (p - 1) : ''));
    bs.setAttribute('aria-label', 'Page suivante' + (p < pages ? ' : ' + (p + 1) : ''));
  }
  function majSocle() {
    var el = $('#socle'), s = statutPage(etat.page), cs = cartesDePage(etat.page);
    if (!el) return;
    // Un tirage qui manque se lit déjà sur sa pochette : le socle ne nomme que les cartes qu'on n'a pas.
    var manque = cs.filter(function (c) { return !c.qty; }), reste = cs.filter(BUT.aTrouver).length;
    var bilanPage = !cs.length ? 'rien n’y est rangé' : !reste ? 'page complète' : BUT.actif().cle ? ent.format(reste) + ' à trouver' : pluriel(reste, 'manquante', 'manquantes');
    el.innerHTML = '<p class="socle-compte"><b>' + s.owned + '<i>/</i>' + s.slots + '</b><span>pochettes garnies<br><em>' + bilanPage + '</em></span></p>' +
      (manque.length ? '<div class="socle-manques">' + manque.slice(0, 6).map(function (c) {
        return '<a class="grain-manque" href="#/carte/' + c.index + '" aria-label="Manquante : ' + n3(c) + ', ' + esc(c.name) + '">' + n3(c) + '</a>';
      }).join('') + (manque.length > 6 ? '<span class="grain-plus">+' + (manque.length - 6) + '</span>' : '') + '</div>'
        : '<p class="socle-plein">' + (reste ? 'restent des tirages' : !cs.length ? '' : etat.marquer ? 'le sceau est frappé' : 'tout est garni') + '</p>');
  }
  function majSceau(anime) {
    var t = $('#tablette'), place = $('#sceau-place');
    if (!t || !place) return;
    var complete = statutPage(etat.page).statut === 'complete';
    var on = etat.marquer && complete;
    t.classList.toggle('complete', on);
    if (!on) { place.innerHTML = ''; return; }
    place.innerHTML = '<span class="vh">Page complète</span>' + sceauHTML('sceau' + (anime && !reduit.matches ? ' frappe' : ''));
    if (anime && !reduit.matches) {
      setTimeout(function () {
        var r = place.getBoundingClientRect();
        poussiere(r.left + r.width / 2, r.top + r.height / 2, 46);
      }, 260);
    }
  }

  var tour = null;
  function tourner(n, opts) {
    opts = opts || {};
    n = clamp(n, 1, nbPages());
    var ancien = etat.page;
    if (n === ancien || !$('#niches')) return;
    var dir = n > ancien ? 1 : -1;
    if (etat.revers) retourner(false);
    etat.page = n;
    if (!opts.sansAdresse) remplacer('#/classeur/' + n);
    KB.effet('page');
    document.title = 'Classeur, page ' + n + ' · Kibôtos';
    var niches = $('#niches');
    if (tour) { tour.fin(); }
    majFolio();
    if (reduit.matches) { niches.innerHTML = htmlNiches(n); majSceau(false); apres(); return; }
    var vieux = niches.cloneNode(true);
    vieux.removeAttribute('id'); vieux.classList.add('niches-vent'); vieux.setAttribute('aria-hidden', 'true');
    $$('a', vieux).forEach(function (a) { a.removeAttribute('href'); a.setAttribute('tabindex', '-1'); });
    vieux.style.left = niches.offsetLeft + 'px'; vieux.style.top = niches.offsetTop + 'px'; vieux.style.width = niches.offsetWidth + 'px';
    niches.parentNode.appendChild(vieux);
    niches.innerHTML = htmlNiches(n);
    $('#sceau-place').innerHTML = ''; $('#tablette').classList.remove('complete');
    souffle(niches.getBoundingClientRect(), dir);
    var dA = $('#vent-a feDisplacementMap'), dB = $('#vent-b feDisplacementMap');
    vieux.style.filter = 'url(#vent-a)'; niches.style.filter = 'url(#vent-b)';
    var t0 = performance.now(), DUREE = 760, fini = false;
    function masque(el, front, vers, garder) {
      // front : 0 → 1, l'érosion avance depuis le côté d'où vient le vent.
      var a = (front * 140 - 30).toFixed(1), b2 = (front * 140 + 10).toFixed(1);
      var g = garder
        ? 'linear-gradient(' + vers + ', #000 ' + a + '%, transparent ' + b2 + '%)'
        : 'linear-gradient(' + vers + ', transparent ' + a + '%, #000 ' + b2 + '%)';
      el.style.webkitMaskImage = g; el.style.maskImage = g;
    }
    var vers = dir > 0 ? 'to left' : 'to right';
    function pas(now) {
      if (fini) return;
      var t = clamp((now - t0) / DUREE, 0, 1);
      var po = clamp(t / .62, 0, 1), pi = clamp((t - .3) / .7, 0, 1);
      var eo = easeInOut(po), ei = easeOut(pi);
      dA.setAttribute('scale', (eo * 70).toFixed(1));
      vieux.style.transform = 'translateX(' + (-dir * 70 * eo * eo).toFixed(1) + 'px)';
      vieux.style.opacity = (1 - eo).toFixed(3);
      masque(vieux, eo, vers, false);
      dB.setAttribute('scale', ((1 - ei) * 60).toFixed(1));
      niches.style.transform = 'translateX(' + (dir * 46 * (1 - ei)).toFixed(1) + 'px)';
      niches.style.opacity = ei.toFixed(3);
      masque(niches, ei, vers, true);
      if (t < 1) requestAnimationFrame(pas); else tour.fin();
    }
    tour = {
      fin: function () {
        if (fini) return; fini = true;
        vieux.remove();
        ['filter', 'transform', 'opacity', 'maskImage', 'webkitMaskImage'].forEach(function (k) { niches.style[k] = ''; });
        dA.setAttribute('scale', '0'); dB.setAttribute('scale', '0');
        tour = null; majSceau(true); apres();
      }
    };
    requestAnimationFrame(pas);
    function apres() {
      if (opts.reperer) {
        var el = $('#niches [data-i="' + opts.reperer + '"]');
        if (el) { el.classList.add('reperee'); setTimeout(function () { el.classList.remove('reperee'); }, 3600); }
      }
    }
  }
  function brancherBalayage(el) {
    var x0 = 0, y0 = 0, actif = false, glisse = false;
    el.addEventListener('pointerdown', function (e) { if (etat.revers) return; actif = true; glisse = false; x0 = e.clientX; y0 = e.clientY; });
    el.addEventListener('pointermove', function (e) { if (actif && Math.abs(e.clientX - x0) > 12) glisse = true; });
    el.addEventListener('pointerup', function (e) {
      if (!actif) return; actif = false;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) tourner(etat.page + (dx < 0 ? 1 : -1));
    });
    el.addEventListener('pointercancel', function () { actif = false; });
    el.addEventListener('click', function (e) { if (glisse) { e.preventDefault(); e.stopPropagation(); glisse = false; } }, true);
  }
  function retourner(ouvrir, instant) {
    var t = $('#tablette');
    if (!t) return;
    etat.revers = ouvrir;
    if (ouvrir) $('#revers-face').innerHTML = htmlRevers();
    if (instant) { t.style.transition = 'none'; requestAnimationFrame(function () { requestAnimationFrame(function () { t.style.transition = ''; }); }); }
    t.classList.toggle('retournee', ouvrir);
    $('#avant').setAttribute('aria-hidden', ouvrir ? 'true' : 'false');
    $('#revers-face').setAttribute('aria-hidden', ouvrir ? 'false' : 'true');
    $$('#avant a').forEach(function (a) { a.tabIndex = ouvrir ? -1 : 0; });
    var b = $('[data-action="revers"]');
    if (b) { b.setAttribute('aria-expanded', String(ouvrir)); b.setAttribute('aria-label', ouvrir ? 'Fermer les réglages : remettre la tablette à l’endroit' : 'Réglages : retourner la tablette'); }
    poserQuery('reglages', ouvrir);
    if (ouvrir && !instant) setTimeout(function () { var c = $('#marquer'); if (c) c.focus({ preventScroll: true }); }, 400);
  }
  function htmlRevers() {
    var st = []; var n = { complete: 0, partielle: 0, vide: 0 };
    for (var p = 1; p <= nbPages(); p++) { var s = statutPage(p); st.push(s); n[s.statut]++; }
    return '<div class="revers-titre"><h2>Le revers</h2><p>réglages du classeur</p></div>' +
      '<label class="interrupteur"><input type="checkbox" id="marquer" data-action="marquer"' + (etat.marquer ? ' checked' : '') + '>' +
      '<span class="glissiere" aria-hidden="true"></span><span class="interrupteur-txt">Marquer les pages complètes<small>un sceau solaire frappé sur la page</small></span></label>' +
      '<div class="revers-titre" style="margin-top:14px"><h2>Carte des pages</h2></div>' +
      '<p class="legende-pages">' + n.complete + ' complètes · ' + n.partielle + ' incomplètes · ' + n.vide + ' ' + (n.vide > 1 ? 'vides' : 'vide') + '</p>' +
      '<div class="carte-pages">' + st.map(function (s) {
        var lib = { complete: 'complète', partielle: 'incomplète', vide: 'vide' }[s.statut];
        return '<button type="button" class="case ' + s.statut + (s.page === etat.page ? ' ici' : '') + '" data-action="page" data-page="' + s.page + '" aria-label="Page ' + s.page + ' : ' + s.owned + ' sur ' + s.slots + ', ' + lib + '"' + (s.page === etat.page ? ' aria-current="page"' : '') + '>' +
          '<span class="case-jauge" style="height:' + (s.owned / (s.slots || 1) * 100).toFixed(0) + '%"></span>' +
          (s.statut === 'complete' && etat.marquer ? sceauHTML('case-sceau') : '') +
          '<b>' + s.page + '</b><small>' + s.owned + '/' + s.slots + '</small></button>';
      }).join('') + '</div>' +
      '<div class="revers-actions"><button type="button" class="pierre pierre-ombre" data-action="manquante">' + ic('niche') + 'Aller à la prochaine manquante</button></div>';
  }
  function prochaineManquante() {
    for (var k = 1, pages = nbPages(); k <= pages; k++) {
      var p = mod(etat.page - 1 + k, pages) + 1;
      var m = cartesDePage(p).filter(BUT.aTrouver)[0];
      if (m) return { page: p, carte: m };
    }
    return null;
  }

  // ————— IV · Mes cartes —————
  // « Manquantes » devient « À trouver » dès qu'on poursuit un objectif : une carte qu'on a peut l'être encore en reverse.
  function voirNom(v) {
    if (v === 'manquantes' && BUT.actif().cle) return 'À trouver';
    return { toutes: 'Toutes', possedees: 'Possédées', manquantes: 'Manquantes', double: 'En double' }[v];
  }
  var VOIR = ['toutes', 'possedees', 'manquantes', 'double'];
  var TRIS = [['numero', 'Numéro', 1], ['valeur', 'Valeur', -1], ['quantite', 'Quantité', -1], ['date', 'Date', -1]];
  function vueCartes(q) {
    var f = etat.f;
    if (VOIR.indexOf(q.get('voir')) >= 0) f.voir = q.get('voir');
    if (q.has('liste')) f.liste = K.favorites.some(function (l) { return l.id === q.get('liste'); }) ? q.get('liste') : '';
    var h = '<section class="vue vue-cartes">' +
      '<header><p class="heure-k"><span class="num">IV</span>Mes cartes</p><h1 class="titre">Mes cartes</h1></header>' +
      '<div class="fouille"><label class="champ">' + ic('loupe') + '<span class="vh">Rechercher une carte</span>' +
      '<input type="search" id="q" inputmode="search" autocomplete="off" placeholder="Nom ou numéro" value="' + esc(f.q) + '">' +
      '<button type="button" class="champ-vider" data-action="vider-q" aria-label="Effacer la recherche"' + (f.q ? '' : ' hidden') + '>' + ic('fermer') + '</button></label>' +
      '<button type="button" class="btn-strates" data-action="strates" aria-expanded="false" aria-controls="strates" aria-label="Filtres et tri : ouvrir les strates">' + ic('strates') + '<span class="btn-strates__t" aria-hidden="true">Filtres</span><span class="pastille" id="pastille" hidden></span></button></div>' +
      '<div class="resume"><p><b id="compte"></b> <span id="resume"></span></p><button type="button" data-action="reinit" id="reinit" hidden>Tout effacer</button></div>' +
      '<button type="button" class="lien-histo" data-kb="historique" aria-haspopup="dialog">' + ic('sablier') + 'Historique : ajouts, échanges, ventes</button>' +
      '<div class="grille" id="grille"></div></section>';
    scene.innerHTML = h;
    couche.innerHTML = '<section class="strates" id="strates" aria-label="Filtres : les strates" aria-hidden="true"></section>';
    $('#q').addEventListener('input', function (e) { f.q = e.target.value; $('[data-action="vider-q"]').hidden = !f.q; majGrille(); });
    majStrates(); majGrille();
    if (q.get('filtres') === '1') ouvrirStrates(true, true);
  }
  function majStrates() {
    var f = etat.f, el = $('#strates');
    if (!el) return;
    function galet(groupe, val, lib, actif, compte) {
      return '<button type="button" class="galet" role="radio" aria-checked="' + actif + '" data-action="' + groupe + '" data-v="' + val + '">' +
        '<span>' + lib + '</span>' + (compte != null ? '<em>' + compte + '</em>' : '') + '</button>';
    }
    var b = bilan();
    var comptes = { toutes: b.catalogue, possedees: b.distinct, manquantes: cartes.filter(BUT.aTrouver).length, double: b.dupCards };
    var sensLib = f.sens > 0 ? 'croissant' : 'décroissant';
    el.innerHTML =
      '<div class="strate strate-1"><div class="strate-nom"><h3 id="sn-voir">Montrer</h3><p class="strates-compte" id="strates-compte"></p>' +
      '<button type="button" class="rond rond-petit" data-action="strates" aria-label="Refermer les strates">' + ic('fermer') + '</button></div><div class="galets" role="radiogroup" aria-labelledby="sn-voir">' +
      VOIR.map(function (v) { return galet('voir', v, voirNom(v), f.voir === v, comptes[v]); }).join('') + '</div></div>' +
      '<div class="strate strate-2"><div class="strate-nom"><h3 id="sn-tri">Trier par</h3><button type="button" class="sens" data-action="sens" aria-label="Ordre : ' + sensLib + ', inverser">' + ic('trier') + sensLib + '</button></div>' +
      '<div class="galets galets-4" role="radiogroup" aria-labelledby="sn-tri">' +
      TRIS.map(function (t) { return galet('tri', t[0], t[1], f.tri === t[0]); }).join('') + '</div></div>' +
      '<div class="strate strate-3"><div class="strate-nom"><h3 id="sn-fav">Liste de favoris</h3></div><div class="galets" role="radiogroup" aria-labelledby="sn-fav">' +
      galet('liste', '', 'Toutes les cartes', !f.liste, null) +
      K.favorites.map(function (l) { return galet('liste', l.id, esc(l.name), f.liste === l.id, compteFavori(l.id)); }).join('') + '</div></div>';
  }
  function filtrer() {
    var f = etat.f, l = cartes.filter(function (c) {
      if (f.voir === 'possedees' && !c.qty) return false;
      if (f.voir === 'manquantes' && !BUT.aTrouver(c)) return false;
      if (f.voir === 'double' && c.qty < 2) return false;
      if (f.liste && c.favorites.indexOf(f.liste) < 0) return false;
      return true;
    });
    var q = norm(f.q).trim();
    if (q) {
      var m = q.match(/^0*(\d+)(?:\s*\/\s*[A-Za-z0-9]*)?$/);
      l = l.filter(function (c) { return m ? (String(c.index).indexOf(m[1]) === 0) : norm(c.name).indexOf(q) >= 0; });
      if (m) l.sort(function (a, b) { return (b.index === +m[1]) - (a.index === +m[1]); });
    }
    var s = f.sens;
    var cle = {
      numero: function (c) { return c.index; }, valeur: function (c) { return c.price; },
      quantite: function (c) { return c.qty; }, date: function (c) { return c.lastAt || ''; }
    }[f.tri];
    if (!(q && /^\d/.test(q) && f.tri === 'numero')) {
      l.sort(function (a, b) {
        var x = cle(a), y = cle(b);
        var d = typeof x === 'string' ? x.localeCompare(y) : x - y;
        return d * s || a.index - b.index;
      });
    }
    return l;
  }
  function majGrille() {
    var l = filtrer(), f = etat.f, g = $('#grille');
    if (!g) return;
    g.innerHTML = l.length ? l.map(tuile).join('') :
      '<div class="desert">' + ic('vent') + '<p>Rien sous ce sable.<br>Essayez un autre nom ou numéro.</p></div>';
    $('#compte').textContent = pluriel(l.length, 'carte', 'cartes');
    var sc = $('#strates-compte'); if (sc) sc.textContent = pluriel(l.length, 'carte', 'cartes');
    var voirLib = f.voir === 'toutes' ? 'Toutes les cartes' : voirNom(f.voir);
    var triLib = { numero: 'par numéro', valeur: 'par valeur', quantite: 'par quantité', date: 'par date' }[f.tri];
    var liste = f.liste ? K.favorites.filter(function (x) { return x.id === f.liste; })[0] : null;
    $('#resume').textContent = '· ' + voirLib.toLowerCase() + ' · ' + triLib + (f.sens > 0 ? ', croissant' : ', décroissant') + (liste ? ' · ' + liste.name : '') + (f.q ? ' · « ' + f.q + ' »' : '');
    var actifs = (f.voir !== 'toutes') + (f.tri !== 'numero' || f.sens !== 1) + !!f.liste;
    var p = $('#pastille'); p.hidden = !actifs; p.textContent = actifs;
    $('#reinit').hidden = !(actifs || f.q);
  }
  function tuile(c) {
    if (!c.qty) {
      return '<a class="tuile manque" href="#/carte/' + c.index + '" aria-label="' + n3(c) + ', ' + esc(c.name) + ', manquante">' +
        '<span class="tuile-img"><span class="creux"><span class="grave">' + n3(c) + '</span></span></span>' +
        '<span class="tuile-nom">' + esc(c.name) + '</span><span class="tuile-meta">' + eur.format(c.price) + '</span></a>';
    }
    return '<a class="tuile" href="#/carte/' + c.index + '" aria-label="' + n3(c) + ', ' + esc(c.name) + ', ' + pluriel(c.qty, 'exemplaire', 'exemplaires') + ditManque(c) + '">' +
      '<span class="tuile-img"><img src="' + src(c) + '" alt="" loading="lazy" width="63" height="88">' + (c.qty > 1 ? '<span class="qte">×' + c.qty + '</span>' : '') + marqueManque(c) + '</span>' +
      '<span class="tuile-nom">' + esc(c.name) + '</span><span class="tuile-meta">' + n3(c) + ' · ' + eur.format(c.price) + '</span></a>';
  }
  function ouvrirStrates(on, instant) {
    var el = $('#strates'), b = $('.btn-strates');
    if (!el) return;
    if (instant) { el.style.transition = 'none'; requestAnimationFrame(function () { requestAnimationFrame(function () { el.style.transition = ''; }); }); }
    el.classList.toggle('ouverte', on);
    el.setAttribute('aria-hidden', String(!on));
    document.documentElement.classList.toggle('strates-ouvertes', on);
    if (b) b.setAttribute('aria-expanded', String(on));
    poserQuery('filtres', on);
    var hauteur = on ? el.offsetHeight : 0;
    $('.vue-cartes').style.paddingBottom = on ? (hauteur + 24) + 'px' : '';
    if (on && !instant) setTimeout(function () { var x = $('#strates .galet[aria-checked="true"]'); if (x) x.focus({ preventScroll: true }); }, 350);
  }

  // ————— Fiche d'une carte —————
  function vueCarte(i) {
    var c = parIndex.get(i), prec = BUT.voisine(c, -1), suiv = BUT.voisine(c, 1);
    var tirages = BUT.tirages(c), page = BUT.page(i);
    var tailles = '';
    if (c.qty) {
      var w = 0, traits = '';
      for (var k = 0; k < Math.min(c.qty, 15); k++) {
        var grp = Math.floor(k / 5), pos = k % 5, x0 = grp * 26;
        if (pos < 4) traits += '<path d="M' + (x0 + 3 + pos * 5) + ' 3v16"/>';
        else traits += '<path d="M' + (x0 + 0) + ' 15 ' + (x0 + 22) + ' 6"/>';
        w = x0 + 24;
      }
      tailles = '<svg class="entailles" width="' + w + '" height="22" viewBox="0 0 ' + w + ' 22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">' + traits + '</svg>';
    }
    var fav = K.favorites[0];
    var dansCoeur = !!fav && c.favorites.indexOf(fav.id) >= 0;
    var h = '<section class="vue vue-carte">' +
      '<div class="barre-fiche"><a class="retour" href="' + KB.retourFiche().hash + '" data-kb="retour">' + ic('retour') + esc(KB.retourFiche().libelle) + '</a>' +
      '<div class="fleches">' +
      (prec ? '<a class="rond" href="#/carte/' + prec.index + '" data-kb-carte="precedente" aria-label="Carte précédente : ' + n3(prec) + '">' + ic('prec') + '</a>' : '') +
      (suiv ? '<a class="rond" href="#/carte/' + suiv.index + '" data-kb-carte="suivante" aria-label="Carte suivante : ' + n3(suiv) + '">' + ic('suiv') + '</a>' : '') +
      '</div></div>' +
      '<div class="scene-carte"><div class="carte-debout' + (c.qty ? '' : ' manque') + '"><span class="ombre-longue" aria-hidden="true"></span>' +
      '<img src="' + src(c) + '" alt="' + esc(c.name) + ', carte ' + c.number + '" width="630" height="880">' +
      (c.qty ? '' : '<span class="etiquette-manque">Manquante</span>') + '</div></div>' +
      '<p class="fiche-num">' + esc(c.number) + '</p><h1 class="fiche-nom">' + esc(c.name) + '</h1><p class="fiche-rarete">' + esc(c.rarity) + '</p>' +
      '<div class="fiche-actions"><button type="button" class="pierre pierre-soleil" data-action="ajouter-ex">' + ic('plus') + 'Ajouter un exemplaire</button>' +
      '<button type="button" class="pierre" data-action="favori" aria-pressed="' + dansCoeur + '">' + ic('coeur') + 'Favori</button></div>' +
      ((c.qtyTotale || c.qty) ? '<div class="fiche-actions"><button type="button" class="pierre ceder" data-kb="ceder:' + c.index + '" aria-haspopup="dialog">' + ic('echanges') + 'Échanger, donner, vendre…</button></div>' : '') +
      '<dl class="registre">' +
      ligneReg('Exemplaires', tailles + '<span>' + c.qty + '</span>') +
      (tirages.length ? '<div class="reg-tirages"><dt>Tirages</dt><dd><button type="button" data-kb="tirages:' + c.index + '" aria-haspopup="dialog" aria-label="Tirages : ' +
        tirages.map(function (t) { return esc(t.nom) + ', ' + (t.n ? t.n : t.manque ? 'à trouver' : 'aucun'); }).join(' ; ') + '. Modifier">' +
        '<span class="tirages">' + tirages.map(function (t) { return '<span class="tirage' + (t.n ? ' tirage--la' : '') + '">' + esc(t.nom) + ' <b>' + (t.n ? '×' + t.n : t.manque ? 'à trouver' : '–') + '</b></span>'; }).join('') + '</span>' + ic('suiv') + '</button></dd></div>' : '') +
      ligneReg('Valeur', eur.format(c.price)) +
      ligneReg('Rareté', esc(c.rarity), true) +
      ligneReg('Illustrateur', esc(c.illustrator), true) +
      ligneReg('Première arrivée', dateCourte(c.firstAt)) +
      ligneReg('Dernière arrivée', dateCourte(c.lastAt)) +
      (page ? ligneReg('Page du classeur', '<a class="lien-page" href="#/classeur/' + page + '">page ' + page + '</a>') : '') +
      '</dl>' +
      '<div class="bloc-titre" style="margin-top:28px"><h2>Favoris</h2><p>listes de cette carte</p></div>' +
      '<div class="listes">' + K.favorites.map(function (l) {
        var on = c.favorites.indexOf(l.id) >= 0;
        return '<button type="button" class="galet" aria-pressed="' + on + '" aria-checked="' + on + '" data-action="liste-carte" data-v="' + l.id + '">' + ic(on ? 'coche' : 'plus') + esc(l.name) + '</button>';
      }).join('') + '</div>' +
      '</section>';
    scene.innerHTML = h;
  }
  function ligneReg(dt, dd, serif) { return '<div><dt>' + dt + '</dt><span class="pointilles" aria-hidden="true"></span><dd' + (serif ? ' class="serif"' : '') + '>' + dd + '</dd></div>'; }

  // ————— Ajout de cartes —————
  function vueAjout() {
    var h = '<section class="vue vue-ajout">' +
      '<div class="ajout-tete"><span class="ajout-soleil" aria-hidden="true"></span><div>' +
      '<p class="heure-k">' + ic('soleil', 'k-soleil') + 'Le soleil</p><h1 class="titre">Ajouter des cartes</h1>' +
      '<p class="ajout-serie">dans ' + esc(SERIE.name) + ' · ' + esc(SERIE.code) + '</p></div>' +
      '<button type="button" class="rond" data-action="fermer-ajout" aria-label="Fermer la fenêtre d’ajout">' + ic('fermer') + '</button></div>' +
      '<div class="saisie" data-kb-champ><div class="saisie-ligne"><label class="champ">' + ic('loupe') + '<span class="vh">Numéro ou nom de la carte</span>' +
      '<input id="saisie" type="text" inputmode="text" autocomplete="off" enterkeyhint="done" placeholder="' + esc(K.exemple + ', ' + K.exempleIndex) + ' ou un nom" role="combobox" aria-expanded="false" aria-controls="suggestions" aria-autocomplete="list">' +
      '<button type="button" class="champ-vider" data-action="vider-saisie" aria-label="Effacer la saisie" hidden>' + ic('fermer') + '</button></label>' +
      '<button type="button" class="rond saisie-camera" data-kb="camera" aria-label="Lire une carte avec la caméra">' + ic('camera') + '</button></div>' +
      '<div class="suggestions" id="suggestions" role="listbox" hidden></div>' +
      '<p class="aide">Entrée ajoute la première suggestion. La dernière carte saisie remonte en tête.</p></div>' +
      '<div class="lot-tete"><h2>Le lot</h2><p id="lot-compte"></p></div><div class="lot-jauge" id="lot-jauge" aria-hidden="true"></div>' +
      '<div class="lot" id="lot" aria-live="polite"></div></section>';
    scene.innerHTML = h;
    couche.innerHTML = '<div class="barre-valider"><button type="button" class="pierre" data-action="lot-vider" id="lot-vider">Vider</button>' +
      '<button type="button" class="pierre pierre-soleil" data-action="lot-valider" id="lot-valider">' + ic('soleil') + 'Valider le lot</button></div>';
    var inp = $('#saisie');
    inp.addEventListener('input', majSuggestions);
    inp.addEventListener('keydown', function (e) {
      var items = $$('#suggestions .sugg'), i = items.findIndex(function (x) { return x.classList.contains('actif'); });
      if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); marquerSugg(items, Math.min(items.length - 1, i + 1)); }
      else if (e.key === 'ArrowUp' && items.length) { e.preventDefault(); marquerSugg(items, Math.max(0, i - 1)); }
      else if (e.key === 'Enter') { e.preventDefault(); var s = items[Math.max(0, i)]; if (s) ajouterAuLot(+s.dataset.i); }
      else if (e.key === 'Escape') { inp.value = ''; majSuggestions(); }
    });
    majLot();
    // La caméra dépose dans le même lot que la saisie.
    KB.lecteur.brancher({
      ajouter: function (c) { return ajouterAuLot(c.index) ? undefined : 'plein'; },
      retirer: function (c) {
        var l = etat.lot, j = l.findIndex(function (x) { return x.index === c.index; });
        if (j < 0) return;
        l[j].n--; if (!l[j].n) l.splice(j, 1);
        majLot();
      },
      ligne: function (c) { return etat.lot.find(function (x) { return x.index === c.index; }); },
      valider: validerLot
    });
  }
  function marquerSugg(items, i) { items.forEach(function (x, k) { x.classList.toggle('actif', k === i); x.setAttribute('aria-selected', String(k === i)); }); }
  function chercher(txt) {
    var q = norm(txt).trim();
    if (!q) return [];
    var m = q.match(/^0*(\d+)\s*(?:\/\s*(\d*))?$/);
    if (m) {
      var n = +m[1], exact = parIndex.get(n);
      var autres = cartes.filter(function (c) { return c.index !== n && String(c.index).indexOf(m[1]) === 0; });
      return (exact ? [exact] : []).concat(autres).slice(0, 5);
    }
    var deb = [], dedans = [];
    cartes.forEach(function (c) { var nn = norm(c.name); if (nn.indexOf(q) === 0) deb.push(c); else if (nn.indexOf(q) > 0) dedans.push(c); });
    return deb.concat(dedans).slice(0, 5);
  }
  function majSuggestions() {
    var inp = $('#saisie'), box = $('#suggestions'), l = chercher(inp.value);
    $('[data-action="vider-saisie"]').hidden = !inp.value;
    var aide = $('.aide');
    if (!inp.value.trim()) { box.hidden = true; inp.setAttribute('aria-expanded', 'false'); aide.style.visibility = ''; return; }
    box.hidden = false; inp.setAttribute('aria-expanded', 'true'); aide.style.visibility = 'hidden';
    box.innerHTML = l.length ? l.map(function (c, k) {
      return '<button type="button" class="sugg' + (k === 0 ? ' actif' : '') + '" role="option" aria-selected="' + (k === 0) + '" data-action="sugg" data-i="' + c.index + '">' +
        '<img src="' + src(c) + '" alt="" width="63" height="88"><span class="sugg-txt"><b>' + esc(c.name) + '</b><span>' + c.number + ' · ' + (c.qty ? 'déjà ×' + c.qty : 'manquante') + '</span></span>' +
        '<span class="sugg-plus" aria-hidden="true">' + ic('plus') + '</span></button>';
    }).join('') : '<p class="sugg" style="font-family:var(--f-serif);font-style:italic;font-size:18px;color:var(--encre-2)">Aucune carte sous ce nom.</p>';
  }
  function ajouterAuLot(i) {
    var l = etat.lot, k = l.findIndex(function (x) { return x.index === i; });
    if (!KB.booster.accepte(l, 'n', k < 0)) { annonce(KB.booster.refus()); return false; }
    var ligne;
    if (k >= 0) { ligne = l.splice(k, 1)[0]; ligne.n++; } else ligne = { index: i, n: 1 };
    l.unshift(ligne);
    etat.lotValide = null;
    KB.effet('ajout');
    var inp = $('#saisie'); inp.value = ''; majSuggestions();
    if (!KB.lecteur.actif()) inp.focus({ preventScroll: true });
    majLot(true);
    return true;
  }
  function validerLot() {
    if (!etat.lot.length) return;
    var tot = 0, auj = aujourdhui();
    KB.ajouterLot(etat.lot.map(function (x) { return { index: x.index, qty: x.n, tirages: x.tirages }; }));
    etat.lot.forEach(function (x) { var c2 = parIndex.get(x.index); c2.qty += x.n; c2.lastAt = auj; if (!c2.firstAt) c2.firstAt = auj; tot += x.n; });
    etat.lot = []; etat.lotValide = tot; majLot();
    var rv = $('.valide svg'); if (rv) { rv.classList.add('sceau', 'frappe'); var rr = rv.getBoundingClientRect(); setTimeout(function () { poussiere(rr.left + rr.width / 2, rr.top + rr.height / 2, 50); }, 250); }
    annonce('Lot validé : ' + pluriel(tot, 'exemplaire ajouté', 'exemplaires ajoutés') + '.');
  }
  function majLot(neuve) {
    var l = etat.lot, box = $('#lot');
    if (!box) return;
    var total = l.reduce(function (s, x) { return s + x.n; }, 0);
    var charge = KB.booster.charge(l, 'n'), max = KB.booster.max();
    var nj = Math.min(10, max), pj = charge ? Math.max(1, Math.round(charge / max * nj)) : 0;
    $('#lot-compte').textContent = charge + ' / ' + max + ' ' + KB.booster.unite(max) + ' · ' + pluriel(total, 'exemplaire', 'exemplaires');
    $('#lot-jauge').innerHTML = Array.from({ length: nj }, function (_, k) { return '<i class="' + (k < pj ? 'plein' : '') + '"></i>'; }).join('');
    $('#lot-valider').disabled = !l.length; $('#lot-vider').disabled = !l.length;
    if (!l.length) {
      box.innerHTML = etat.lotValide ? '<div class="valide">' + sceauHTML('') + '<p>Lot validé : ' + pluriel(etat.lotValide, 'exemplaire ajouté', 'exemplaires ajoutés') + '.</p></div>' :
        '<div class="vide-lot"><svg viewBox="0 0 168 92" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">' +
        '<circle cx="118" cy="40" r="15"/><path d="M118 14v-6M118 72v-6M92 40h-6M150 40h-6M100 22l-4-4M140 62l-4-4M100 58l-4 4M140 18l-4 4"/>' +
        '<path d="M4 78c22-14 44-14 66 0s44 14 66 0 22-8 28-6"/><path d="M20 88c18-8 36-8 54 0s36 8 54 0"/>' +
        '<circle cx="40" cy="44" r="3.2"/><path d="M40 47.5v13M33 52l7 4 7-4M40 60.5l-5 10M40 60.5l5 10"/></svg>' +
        '<p>Le lot est vide.<br>Tapez un numéro ou un nom.</p>' +
        '<div class="essais">' + [K.exemple, K.exempleIndex, K.exempleNom].filter(Boolean).map(function (x) { return '<button type="button" class="galet" data-action="essai" data-v="' + esc(x) + '">« ' + esc(x) + ' »</button>'; }).join('') + '</div></div>';
      return;
    }
    box.innerHTML = l.map(function (x, k) {
      var c = parIndex.get(x.index);
      return '<div class="ligne' + (k === 0 && neuve ? ' neuve' : '') + '"><img src="' + src(c) + '" alt="" width="63" height="88">' +
        '<div class="ligne-txt"><b>' + esc(c.name) + '</b><span>' + c.number + '</span>' + (k === 0 ? '<em class="tete-lot">dernière saisie</em>' : '') + KB.lot.puce(x) + '</div>' +
        '<div class="compteur"><button type="button" data-action="lot-moins" data-i="' + c.index + '" aria-label="Un de moins : ' + esc(c.name) + '">' + ic('moins') + '</button>' +
        '<output aria-label="Quantité">' + x.n + '</output>' +
        '<button type="button" data-action="lot-plus" data-i="' + c.index + '" aria-label="Un de plus : ' + esc(c.name) + '">' + ic('plus') + '</button></div></div>';
    }).join('');
  }

  // ————— Le cadran —————
  var cad = { ouvert: false, p: 0, rot: 0, raf: 0, rotRaf: 0, drag: null, heure: 0 };
  var elCadran = $('#cadran'), elPlateau = $('#plateau'), elSvg = $('#cadran-svg'), elHeures = $('#heures'), elVoile = $('#voile'), elLecture = $('#lecture');
  function construireCadran() {
    var s = '<defs>' +
      '<radialGradient id="pl-fond" cx="0" cy="0" r="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FCF8F0"/><stop offset=".6" stop-color="#F5EBDA"/><stop offset=".9" stop-color="#EBDBC0"/><stop offset="1" stop-color="#E0CAA6"/></radialGradient>' +
      '<linearGradient id="ombre-style" x1="0" y1="0" x2="0" y2="-70" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1E2759" stop-opacity=".96"/><stop offset="1" stop-color="#1E2759" stop-opacity=".84"/></linearGradient>' +
      '<filter id="penombre" x="-60%" y="-30%" width="220%" height="160%"><feGaussianBlur stdDeviation=".45"/></filter></defs>' +
      '<circle class="disque" r="99.5" fill="#DCC49E"/>' +
      '<circle r="91.5" fill="url(#pl-fond)" pointer-events="none"/>' +
      '<g id="plateau-rot" pointer-events="none">';
    for (var t = 0; t < 72; t++) {
      var a = t * 5 * Math.PI / 180;
      s += '<line x1="' + (Math.cos(a) * 93.5).toFixed(2) + '" y1="' + (-Math.sin(a) * 93.5).toFixed(2) + '" x2="' + (Math.cos(a) * 98).toFixed(2) + '" y2="' + (-Math.sin(a) * 98).toFixed(2) + '" stroke="#B39470" stroke-width="1" vector-effect="non-scaling-stroke"/>';
    }
    for (var i = 0; i < N_H; i++) {
      var b = (90 - PAS * i - PAS / 2) * Math.PI / 180, c = (90 - PAS * i) * Math.PI / 180;
      s += '<line x1="' + (Math.cos(b) * 24).toFixed(2) + '" y1="' + (-Math.sin(b) * 24).toFixed(2) + '" x2="' + (Math.cos(b) * 91).toFixed(2) + '" y2="' + (-Math.sin(b) * 91).toFixed(2) + '" stroke="#CDB38C" stroke-width="1" vector-effect="non-scaling-stroke"/>';
      s += '<g class="cad-detail" transform="translate(' + (Math.cos(c) * 47).toFixed(2) + ' ' + (-Math.sin(c) * 47).toFixed(2) + ') rotate(' + (PAS * i) + ')"><text text-anchor="middle" dominant-baseline="central" font-family="Instrument Serif, serif" font-size="8.5" fill="#7A5F48">' + ROMAINS[i] + '</text></g>';
    }
    s += '</g>' +
      '<circle r="91.5" fill="none" stroke="#B39470" stroke-width="1.2" vector-effect="non-scaling-stroke" pointer-events="none"/>' +
      '<circle r="36" fill="none" stroke="#D3BC98" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none" class="cad-detail"/>' +
      '<g id="ombre" filter="url(#penombre)" pointer-events="none"><path d="M-6.5 -10 L6.5 -10 L2 -60 L-2 -60 Z" fill="url(#ombre-style)"/><circle cx="0" cy="-78" r="19.5" fill="#1E2759" fill-opacity=".93"/></g>';
    elSvg.innerHTML = s;
    elHeures.innerHTML = HEURES.map(function (h, i) {
      return '<span class="heure" data-h="' + i + '" aria-hidden="true">' + ic(h.ic) + '<span class="heure-nom">' + esc(h.court) + '</span></span>';
    }).join('');
    // Le cadran ne montre que la moitié de ses heures : les bornes les nomment toutes.
    var bornes = $('#bornes');
    bornes.innerHTML = HEURES.map(function (h, i) {
      return '<button type="button" class="borne" data-h="' + i + '">' + ic(h.ic) + '<span>' + esc(h.nom) + '</span></button>';
    }).join('');
    bornes.addEventListener('click', function (e) {
      var b = e.target.closest('.borne');
      if (b) choisirHeure(+b.dataset.h);
    });
  }
  function geo() {
    var e = easeOut(cad.p), vw = window.innerWidth, vh = window.innerHeight;
    var Ro = Math.min(vw / 2 - 10, 205, (vh - 300) * .6);
    return { R: 84 + (Ro - 84) * e, cy: 30 + 16 * e, sun: 58 + 16 * e };
  }
  function heureMidi() { return mod(Math.round(cad.rot / PAS), N_H); }
  function placer() {
    var g = geo();
    elCadran.style.setProperty('--R', g.R.toFixed(2));
    elCadran.style.setProperty('--cy', g.cy.toFixed(1) + 'px');
    elCadran.style.setProperty('--sun', g.sun.toFixed(1) + 'px');
    elLecture.style.setProperty('--lecture-bas', (g.cy + g.R + 26).toFixed(0) + 'px');
    $('#plateau-rot').setAttribute('transform', 'rotate(' + (-cad.rot).toFixed(2) + ')');
    var det = clamp((cad.p - .45) / .45, 0, 1);
    $$('.cad-detail', elSvg).forEach(function (x) { x.style.opacity = det; });
    var rl = .78 * g.R, midi = heureMidi(), nomOp = clamp((cad.p - .55) / .4, 0, 1);
    $$('.heure', elHeures).forEach(function (el, i) {
      var th = (90 - PAS * i + cad.rot) * Math.PI / 180, sn = Math.sin(th);
      var x = g.R + rl * Math.cos(th), y = g.R - rl * sn;
      var op = clamp((sn - .14) / .24, 0, 1);
      el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      el.style.opacity = op.toFixed(3);
      el.style.visibility = op < .05 ? 'hidden' : 'visible';
      el.classList.toggle('midi', i === midi);
      var n = el.lastChild; n.style.opacity = nomOp;
      var actif = cad.ouvert && op > .5;
      if (actif) { el.setAttribute('role', 'button'); el.tabIndex = 0; el.setAttribute('aria-label', HEURES[i].nom + (i === midi ? ' (sous l’ombre)' : '')); el.removeAttribute('aria-hidden'); }
      else { el.removeAttribute('role'); el.removeAttribute('tabindex'); el.removeAttribute('aria-label'); el.setAttribute('aria-hidden', 'true'); }
    });
    if (cad.ouvert) majLecture();
  }
  function majLecture() {
    var h = HEURES[heureMidi()];
    $('#lecture-num').textContent = ROMAINS[heureMidi()];
    $$('.borne', elLecture).forEach(function (b, i) { b.setAttribute('aria-current', String(i === heureMidi())); });
    $('#lecture-nom').textContent = h.nom;
    $('#lecture-desc').textContent = h.desc;
  }
  function animerP(cible, duree, fin) {
    cancelAnimationFrame(cad.raf);
    var de = cad.p, t0 = performance.now();
    if (reduit.matches || !duree) { cad.p = cible; placer(); if (fin) fin(); return; }
    (function pas(now) {
      var t = clamp((now - t0) / duree, 0, 1);
      cad.p = de + (cible - de) * t;
      placer();
      if (t < 1) cad.raf = requestAnimationFrame(pas); else if (fin) fin();
    })(t0);
  }
  function animerRot(cible, duree, fin) {
    cancelAnimationFrame(cad.rotRaf);
    var de = cad.rot, t0 = performance.now();
    if (reduit.matches || !duree || Math.abs(cible - de) < .01) { cad.rot = cible; placer(); if (fin) fin(); return; }
    (function pas(now) {
      var t = clamp((now - t0) / duree, 0, 1);
      cad.rot = de + (cible - de) * easeOut(t);
      placer();
      if (t < 1) cad.rotRaf = requestAnimationFrame(pas); else if (fin) fin();
    })(t0);
  }
  function rotVers(i) {
    // le chemin le plus court pour amener l'heure i sous l'ombre
    var k = Math.round(cad.rot / PAS), d = mod(i - k, N_H);
    if (d > N_H / 2) d -= N_H;
    return (k + d) * PAS;
  }
  function allerHeureCadran(i) {
    cad.heure = i;
    if (cad.drag) return;
    animerRot(rotVers(i), elCadran.dataset.pret ? 650 : 0);
    elCadran.dataset.pret = '1';
  }
  function ouvrirCadran(instant, auClavier) {
    if (cad.ouvert) return;
    cad.ouvert = true;
    elCadran.classList.add('ouvert'); elVoile.classList.add('ouvert'); elLecture.classList.add('ouvert');
    document.documentElement.classList.add('cadran-ouvert');
    elLecture.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('fige');
    elPlateau.setAttribute('aria-expanded', 'true');
    elPlateau.setAttribute('aria-label', 'Cadran : tournez pour choisir une heure, Entrée pour y aller');
    poserQuery('menu', true);
    animerP(1, instant ? 0 : 560);
    if (auClavier) setTimeout(function () { elPlateau.focus({ preventScroll: true }); }, 60);
  }
  function fermerCadran(silencieux) {
    if (!cad.ouvert) return;
    cad.ouvert = false;
    elCadran.classList.remove('ouvert'); elVoile.classList.remove('ouvert'); elLecture.classList.remove('ouvert');
    document.documentElement.classList.remove('cadran-ouvert');
    elLecture.setAttribute('aria-hidden', 'true');
    if (!$('.strates.ouverte')) document.documentElement.classList.remove('fige');
    elPlateau.setAttribute('aria-expanded', 'false');
    elPlateau.setAttribute('aria-label', 'Ouvrir le cadran (menu)');
    if (!silencieux) poserQuery('menu', false);
    animerP(0, 420);
    animerRot(rotVers(cad.heure), 500);
  }
  function choisirHeure(i) {
    var h = HEURES[i];
    animerRot(rotVers(i), 260, function () {
      if (h.kb) {
        fermerCadran(true);
        KB.aller(h.kb);
        return;
      }
      fermerCadran(true);
      if (h.id === 'cartes') { etat.f.voir = 'toutes'; etat.f.liste = ''; }
      var cible = h.href;
      if (location.hash === cible) route(); else location.hash = cible;
    });
  }
  // Le moyeu du cadran est le centre du soleil : on le lit sur la page, zone sûre comprise.
  function centre() { var r = $('#soleil').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  function angleDe(e, c) { return Math.atan2(c.y - e.clientY, e.clientX - c.x) * 180 / Math.PI; }
  elPlateau.addEventListener('pointerdown', function (e) {
    if (!e.target.closest('.disque, .heure')) return;
    var c = centre();
    cad.drag = { id: e.pointerId, a0: angleDe(e, c), rot0: cad.rot, x0: e.clientX, y0: e.clientY, bouge: false, cible: e.target.closest('.heure'), c: c };
    cancelAnimationFrame(cad.rotRaf);
    try { elPlateau.setPointerCapture(e.pointerId); } catch (err) { /* certains navigateurs refusent : sans gravité */ }
    e.preventDefault();
  });
  elPlateau.addEventListener('pointermove', function (e) {
    var d = cad.drag;
    if (!d || d.id !== e.pointerId) return;
    if (!d.bouge && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 9) {
      d.bouge = true; elCadran.classList.add('tourne-en-cours');
      if (!cad.ouvert) ouvrirCadran();
    }
    if (d.bouge) {
      var da = angleDe(e, d.c) - d.a0;
      if (da > 180) da -= 360; if (da < -180) da += 360;
      var avant = heureMidi();
      cad.rot = d.rot0 + da;
      placer();
      if (heureMidi() !== avant && navigator.vibrate) { try { navigator.vibrate(6); } catch (err) { /* rien */ } }
    }
  });
  function finDrag(e) {
    var d = cad.drag;
    if (!d || d.id !== e.pointerId) return;
    cad.drag = null; elCadran.classList.remove('tourne-en-cours');
    if (!d.bouge) {
      if (!cad.ouvert) ouvrirCadran();
      else if (d.cible) choisirHeure(+d.cible.dataset.h);
      return;
    }
    var k = Math.round(cad.rot / PAS);
    animerRot(k * PAS, 200, function () { choisirHeure(mod(k, N_H)); });
  }
  elPlateau.addEventListener('pointerup', finDrag);
  elPlateau.addEventListener('pointercancel', function (e) { if (cad.drag && cad.drag.id === e.pointerId) { cad.drag = null; animerRot(Math.round(cad.rot / PAS) * PAS, 200); } });
  elPlateau.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      var h = e.target.closest('.heure');
      if (!cad.ouvert) ouvrirCadran(false, true); else choisirHeure(h ? +h.dataset.h : heureMidi());
    }
  });
  elVoile.addEventListener('click', function () { fermerCadran(); });
  $('#soleil').addEventListener('click', function () { fermerCadran(true); location.hash = '#/ajout'; });

  // ————— Grains de sable : le vent, la poussière d'un sceau —————
  var cv = $('#grains'), cx = cv.getContext('2d'), grains = [], grainsRaf = 0;
  function dimCanvas() { var r = window.devicePixelRatio || 1; cv.width = innerWidth * r; cv.height = innerHeight * r; cx.setTransform(r, 0, 0, r, 0, 0); }
  dimCanvas();
  var COULEURS = ['#D9B98C', '#C9A06E', '#E8D2AE', '#B98A58', '#A8441D', '#EBDCC2'];
  function lancerGrains() {
    if (grainsRaf) return;
    (function pas() {
      cx.clearRect(0, 0, innerWidth, innerHeight);
      grains = grains.filter(function (g) { return g.v > 0; });
      grains.forEach(function (g) {
        if (g.d > 0) { g.d--; return; }
        g.x += g.vx; g.y += g.vy; g.vy += g.gr; g.vx *= .985; g.v--;
        cx.globalAlpha = Math.min(1, g.v / 22) * g.a;
        cx.fillStyle = g.c; cx.fillRect(g.x, g.y, g.s, g.s);
      });
      cx.globalAlpha = 1;
      if (grains.length) grainsRaf = requestAnimationFrame(pas); else { grainsRaf = 0; cx.clearRect(0, 0, innerWidth, innerHeight); }
    })();
  }
  function souffle(r, dir) {
    if (reduit.matches) return;
    for (var i = 0; i < 220; i++) {
      var u = Math.random();
      grains.push({
        x: dir > 0 ? r.right - u * r.width * .9 : r.left + u * r.width * .9, y: r.top + Math.random() * r.height,
        vx: -dir * (3 + Math.random() * 7), vy: (Math.random() - .6) * 1.2, gr: .02 + Math.random() * .03,
        s: Math.random() < .2 ? 2.4 : 1.5, c: COULEURS[i % COULEURS.length], a: .55 + Math.random() * .45,
        v: 26 + Math.random() * 30, d: Math.floor(u * 22)
      });
    }
    lancerGrains();
  }
  function poussiere(x, y, n) {
    if (reduit.matches) return;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, s = 1.2 + Math.random() * 3.2;
      grains.push({ x: x + Math.cos(a) * 30, y: y + Math.sin(a) * 30, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .7 - .4, gr: .06, s: Math.random() < .3 ? 2.4 : 1.6, c: COULEURS[i % COULEURS.length], a: .8, v: 22 + Math.random() * 18, d: 0 });
    }
    lancerGrains();
  }

  /** Le sable retenu par une stèle qui sort de terre : deux filets, le long de ses arêtes. */
  function ruisseler(gauche, droite, sol) {
    if (reduit.matches) return;
    for (var i = 0; i < 56; i++) {
      var v = 16 + Math.random() * 18;
      grains.push({
        x: (i % 2 ? droite + 1 : gauche - 3) + (Math.random() - .5) * 5, y: sol - 34 - Math.random() * 56,
        vx: (i % 2 ? .22 : -.22) + (Math.random() - .5) * .3, vy: .5 + Math.random() * .8, gr: .07,
        s: Math.random() < .25 ? 2.2 : 1.4, c: COULEURS[i % 4], a: .9, v: v, d: Math.floor(Math.random() * 20)
      });
    }
    lancerGrains();
  }

  // ————— Annonce —————
  var annonceT = 0;
  function annonce(txt) {
    var a = $('#annonce');
    a.textContent = txt; a.classList.add('vue-annonce');
    clearTimeout(annonceT); annonceT = setTimeout(function () { a.classList.remove('vue-annonce'); }, 2800);
  }

  // ————— Actions (une seule écoute pour tout) —————
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-action]');
    if (!t) return;
    var a = t.dataset.action, f = etat.f;
    switch (a) {
      case 'fermer-cadran': fermerCadran(); break;
      case 'prec': tourner(etat.page - 1); break;
      case 'suiv': tourner(etat.page + 1); break;
      case 'revers': retourner(!etat.revers); break;
      case 'page':
        var p = +t.dataset.page;
        retourner(false);
        setTimeout(function () { tourner(p); }, reduit.matches ? 0 : 420);
        break;
      case 'manquante':
        var m = prochaineManquante();
        retourner(false);
        if (!m) { annonce('Plus aucune manquante : la série est complète.'); break; }
        setTimeout(function () {
          if (m.page === etat.page) { var el = $('#niches [data-i="' + m.carte.index + '"]'); if (el) { el.classList.add('reperee'); setTimeout(function () { el.classList.remove('reperee'); }, 3600); } }
          else tourner(m.page, { reperer: m.carte.index });
          annonce('Prochaine manquante : ' + n3(m.carte) + ', ' + m.carte.name + ' (page ' + m.page + ').');
        }, reduit.matches ? 0 : 420);
        break;
      case 'chercher': chercherStele(true); break;
      case 'fermer-recherche': chercherStele(false); break;
      case 'tamis':
        tamiser({ filtre: t.dataset.biblioFiltre });
        var choisi = $('#tamis [aria-pressed="true"]'); choisi.focus({ preventScroll: true }); choisi.scrollIntoView({ block: 'nearest', inline: 'center' });
        break;
      case 'trier':
        var ordres = KB.bibliotheque.tris(), io = ordres.findIndex(function (x) { return x.actif; });
        tamiser({ tri: ordres[(io + 1) % ordres.length].cle });
        break;
      case 'strates': ouvrirStrates(!$('#strates').classList.contains('ouverte')); break;
      case 'voir': f.voir = t.dataset.v; majStrates(); majGrille(); refocus('voir', f.voir); break;
      case 'tri':
        f.tri = t.dataset.v; f.sens = TRIS.filter(function (x) { return x[0] === f.tri; })[0][2];
        majStrates(); majGrille(); refocus('tri', f.tri); break;
      case 'sens': f.sens = -f.sens; majStrates(); majGrille(); var s = $('#strates .sens'); if (s) s.focus(); break;
      case 'liste': f.liste = t.dataset.v; majStrates(); majGrille(); refocus('liste', f.liste); break;
      case 'reinit': etat.f = { voir: 'toutes', tri: 'numero', sens: 1, liste: '', q: '' }; $('#q').value = ''; $('[data-action="vider-q"]').hidden = true; majStrates(); majGrille(); break;
      case 'vider-q': f.q = ''; $('#q').value = ''; t.hidden = true; majGrille(); $('#q').focus(); break;
      case 'ajouter-ex':
        var c = parIndex.get(+lireAdresse().parts[1]);
        KB.ajouterExemplaire(c);
        c.qty++; c.lastAt = aujourdhui(); if (!c.firstAt) c.firstAt = c.lastAt;
        vueCarte(c.index); annonce('Un exemplaire de plus : ' + c.name + ' ×' + c.qty + '.');
        var btn = $('[data-action="ajouter-ex"]'); if (btn) { btn.focus(); var r = btn.getBoundingClientRect(); poussiere(r.left + 30, r.top + r.height / 2, 26); }
        break;
      case 'favori':
      case 'liste-carte':
        var cc = parIndex.get(+lireAdresse().parts[1]), id = a === 'favori' ? FAV1 && FAV1.id : t.dataset.v;
        if (!id) { annonce('Créez d’abord une liste de favoris dans la version complète.'); break; }
        if (!KB.peutFavori(cc)) break;
        var k = cc.favorites.indexOf(id);
        KB.favori(cc, id, k < 0);
        if (k >= 0) cc.favorites.splice(k, 1); else cc.favorites.push(id);
        var nomL = K.favorites.filter(function (l) { return l.id === id; })[0].name;
        vueCarte(cc.index);
        annonce(k >= 0 ? 'Retirée de « ' + nomL + ' ».' : 'Ajoutée à « ' + nomL + ' ».');
        var again = $('[data-action="' + a + '"]' + (a === 'liste-carte' ? '[data-v="' + id + '"]' : '')); if (again) again.focus();
        break;
      case 'fermer-ajout': location.hash = etat.retour || '#/accueil'; break;
      case 'essai': var inp = $('#saisie'); inp.value = t.dataset.v; majSuggestions(); inp.focus(); break;
      case 'vider-saisie': $('#saisie').value = ''; majSuggestions(); $('#saisie').focus(); break;
      case 'sugg': ajouterAuLot(+t.dataset.i); break;
      case 'lot-plus': case 'lot-moins':
        var l = etat.lot, j = l.findIndex(function (x) { return x.index === +t.dataset.i; });
        if (j < 0) break;
        if (a === 'lot-plus') { if (!KB.booster.accepte(l, 'n', false)) { annonce(KB.booster.refus()); return; } var lg = l.splice(j, 1)[0]; lg.n++; l.unshift(lg); }
        else { l[j].n--; if (!l[j].n) l.splice(j, 1); }
        majLot(a === 'lot-plus');
        var foc = $('#lot [data-action="' + a + '"][data-i="' + t.dataset.i + '"]'); if (foc) foc.focus({ preventScroll: true });
        break;
      case 'lot-vider': etat.lot = []; etat.lotValide = null; majLot(); break;
      case 'lot-valider': validerLot(); break;
    }
  });
  function refocus(groupe, v) { var x = $('#strates [data-action="' + groupe + '"][data-v="' + v + '"]'); if (x) x.focus({ preventScroll: true }); }
  document.addEventListener('change', function (e) {
    if (e.target.id === 'marquer') {
      etat.marquer = e.target.checked;
      $('#revers-face').innerHTML = htmlRevers();
      $('#marquer').focus();
      majSceau(false);
      annonce(etat.marquer ? 'Les pages complètes porteront le sceau solaire.' : 'Plus de sceau sur les pages complètes.');
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented) return;
    var champ = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName);
    if (cad.ouvert) {
      if (e.key === 'Escape') { fermerCadran(); elPlateau.focus(); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); animerRot(Math.round(cad.rot / PAS) * PAS + (e.key === 'ArrowRight' ? PAS : -PAS), 260); }
      return;
    }
    if (e.key === 'Escape') {
      if ($('.strates.ouverte')) { ouvrirStrates(false); $('.btn-strates').focus(); return; }
      if (etat.revers) { retourner(false); return; }
      if ($('.outils.cherche')) { chercherStele(false); return; }
    }
    if (champ) return;
    if (etat.vue === 'classeur' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault();
      tourner(etat.page + (e.key === 'ArrowRight' ? 1 : -1));
    }
  });
  window.addEventListener('resize', function () { dimCanvas(); placer(); });

  // Un autre objectif, un tirage de plus : l'écran courant se redessine sur place, sans nouvelle entrée d'historique.
  BUT.quandChange(function (x) {
    var y = window.scrollY;
    if (etat.vue === 'accueil') vueAccueil();
    else if (etat.vue === 'classeur') {
      var revers = etat.revers;
      if (x.page && x.page !== etat.page) remplacer('#/classeur/' + x.page + (revers ? '?reglages=1' : ''));
      vueClasseur(x.page || etat.page, revers);
    }
    else if (etat.vue === 'cartes') { majStrates(); majGrille(); }
    else if (etat.vue === 'carte') vueCarte(+lireAdresse().parts[1]);
    else if ($('#rayon')) dresser(true);
    window.scrollTo(0, y);
  });

  // ————— Départ —————
  construireCadran();
  placer();
  route();
})();
