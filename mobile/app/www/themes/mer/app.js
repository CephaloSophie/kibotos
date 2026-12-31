/* Kibôtos · « Le grand large » — logique de la maquette mer.
   Pas de module ni de framework : un seul script, qui lit window.KIBOTOS (rempli par kb/kb.js
   depuis le serveur). Les écritures passent par window.KB : lot, exemplaire, favori. */
(function () {
  'use strict';

  var K = window.KIBOTOS;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var mvtReduit = window.matchMedia('(prefers-reduced-motion: reduce)');
  var AUJOURDHUI = K.today;

  /* ───────── Données en mémoire ───────── */
  // Les cartes du noyau, pas une copie : KB.objectifs compte sur elles, un ajout s'y voit aussitôt.
  var cartes = K.cards;
  var parIndex = new Map(cartes.map(function (c) { return [c.index, c]; }));
  var serieReelle = K.series.find(function (s) { return s.id === K.currentSeriesId; }) || K.series[0];
  var ROWS = serieReelle.binder.rows, COLS = serieReelle.binder.cols;

  var etat = {
    route: null,
    marquer: lireBool('mer.marquer', true),
    filtre: 'toutes', tri: 'numero', sens: 'asc', banc: null, q: '',
    lot: []
  };
  function lireBool(cle, defaut) { try { var v = localStorage.getItem(cle); return v === null ? defaut : v === '1'; } catch (e) { return defaut; } }
  function ecrireBool(cle, v) { try { localStorage.setItem(cle, v ? '1' : '0'); } catch (e) { /* rien */ } }

  /* ───────── Formats à la française ───────── */
  var fmtNb = new Intl.NumberFormat('fr-FR');
  var fmtEur = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function eur(n) { return fmtEur.format(n) + ' €'; }
  function nb(n) { return fmtNb.format(n); }
  function pad3(i) { return String(i).padStart(3, '0'); }
  function src(c) { return K.imageBase + c.image; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }); }
  function dateFr(iso) { return iso ? new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : '—'; }
  function dateCourte(iso) { return iso ? new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '—'; }
  function pluriel(n, un, plusieurs) { return n + ' ' + (n > 1 ? plusieurs : un); }
  function sansAccent(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function ico(id, cls) { return '<svg class="ico' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#' + id + '"/></svg>'; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function totaux() {
    var t = { distinct: 0, qty: 0, valeur: 0, doubles: 0 };
    cartes.forEach(function (c) {
      if (!c.qty) return;
      t.distinct++; t.qty += c.qty; t.valeur += c.price * c.qty;
      if (c.qty > 1) t.doubles++;
    });
    t.valeur = Math.round(t.valeur * 100) / 100;
    t.trop = t.qty - t.distinct;
    return t;
  }

  /* ───────── L'objectif poursuivi : ses cartes font les pages du classeur ───────── */
  var objectifs = KB.objectifs;
  function nbPages() { return KB.classeur.pages(); }
  function cartesDePage(p) { return KB.classeur.cartes(p); }
  /** `vides` : pochettes sans carte ; `tirages` : ceux qui manquent à des cartes déjà là ; `faites` : plus rien à y trouver. */
  function statutPage(p) {
    var st = { page: p, slots: 0, vides: 0, faites: 0, tirages: [] };
    cartesDePage(p).forEach(function (c) {
      st.slots++;
      if (!c.qty) st.vides++;
      if (!objectifs.aTrouver(c)) st.faites++;
      st.tirages = st.tirages.concat(objectifs.manque(c));
    });
    st.status = KB.classeur.etat(p).statut;
    return st;
  }
  /** Le tirage qui manque à une carte déjà là : « + Reverse », « + 2 tirages » ; la première lettre ou le nombre seul sur une petite pochette. */
  function marqueTirage(c) {
    var manque = objectifs.manque(c), n = manque.length;
    if (!n) return '';
    var signe = n > 1 ? n + '<i> tirages</i>' : esc(manque[0].charAt(0).toUpperCase()) + '<i>' + esc(manque[0].slice(1)) + '</i>';
    return '<span class="tirage-manque" data-kb-manque="' + c.index + '" title="' + esc(manque.join(', ')) + ' à trouver">+ ' + signe + '</span>';
  }
  /** Ce qu'un lecteur d'écran dit d'une carte possédée. */
  function direCarte(c) {
    var manque = objectifs.manque(c);
    return esc(c.name) + ', n° ' + pad3(c.index) + ', ' + pluriel(c.qty, 'exemplaire', 'exemplaires') + (manque.length ? ', ' + esc(manque.join(', ')) + ' à trouver' : '');
  }
  /** La fiole : l'objectif et son niveau d'eau, qui ouvre le choix. Rien sur une série sans objectif. */
  function fiole() {
    if (!objectifs.liste().length) return '';
    var o = objectifs.actif(), pct = Math.floor(o.pct);
    return '<button type="button" class="fiole" data-kb="objectifs" aria-haspopup="dialog" aria-label="' + esc(o.nom) + ' · ' + pct + ' % : changer d’objectif">' +
      '<span class="fiole__verre"><span class="fiole__eau" style="--n:' + o.pct / 100 + '"></span><b>' + esc(o.nom) + '</b><span class="num">' + pct + ' %</span>' + ico('i-suiv') + '</span></button>';
  }

  /* ───────── La colonne d'eau : chaque écran a sa profondeur ───────── */
  var LIEUX = {
    accueil: { zone: 'surface', prof: 0, lieu: 'Surface' },
    ajout: { zone: 'surface', prof: 0, lieu: 'Surface' },
    series: { zone: 'recif', prof: 12, lieu: 'Le récif' },
    cartes: { zone: 'pleine', prof: 40, lieu: 'Pleine eau' },
    carte: { zone: 'pleine', prof: 40, lieu: 'Pleine eau' },
    // Les classeurs reposent au bord du tombant : de là, on plonge dans l'un d'eux.
    classeurs: { zone: 'pleine', prof: 120, lieu: 'Le tombant' },
    classeur: { zone: 'abysses', prof: 200, lieu: 'Les abysses' }
  };
  function fmtProf(p) { return p === 0 ? '0 m' : '−' + p + ' m'; }
  function lieuTexte(nom) { var l = LIEUX[nom]; return l.lieu + ' · ' + fmtProf(l.prof); }

  /* Coquille Saint-Jacques vue de face : un éventail de côtes rayonnantes, la perle posée à côté de la charnière. */
  function coquilleSVG(vide) {
    var cx = 32, cy = 48, r = 34, n = 9, a0 = 200, a1 = 340, pts = [];
    for (var i = 0; i < n; i++) { var a = (a0 + (a1 - a0) * i / (n - 1)) * Math.PI / 180; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a), a]); }
    var d = 'M' + cx + ' ' + cy + ' L' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (var k = 1; k < n; k++) {
      var am = (pts[k - 1][2] + pts[k][2]) / 2, rb = r + 5.5;
      d += ' Q' + (cx + rb * Math.cos(am)).toFixed(1) + ' ' + (cy + rb * Math.sin(am)).toFixed(1) + ' ' + pts[k][0].toFixed(1) + ' ' + pts[k][1].toFixed(1);
    }
    d += ' Z';
    var cotes = pts.slice(1, -1).map(function (p) { return 'M' + cx + ' ' + cy + ' L' + (cx + (p[0] - cx) * .93).toFixed(1) + ' ' + (cy + (p[1] - cy) * .93).toFixed(1); }).join(' ');
    return '<svg viewBox="0 0 64 60" aria-hidden="true"><g class="coq">' +
      '<path d="M32 48 L19 45 L17.5 53.5 L32 55 Z M32 48 L45 45 L46.5 53.5 L32 55 Z" fill="#E6D6DD" stroke="#7E6478" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<path d="' + d + '" fill="url(#g-nacre)" stroke="#7E6478" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<path d="' + d + '" fill="url(#g-nacre-eclat)" opacity=".7"/>' +
      '<path d="' + cotes + '" fill="none" stroke="#A98CA2" stroke-width="1.1" stroke-linecap="round"/></g>' + (vide ? '' :
      '<g class="perle"><circle cx="51" cy="51.5" r="6" fill="url(#g-perle)" stroke="#7F8EA6" stroke-width=".6"/><circle cx="49.2" cy="49.6" r="1.7" fill="#fff"/></g>') + '</svg>';
  }

  var MOT = 'Kib<span class="o">o<svg viewBox="0 0 14 9" aria-hidden="true"><path d="M1.4 7.6C3.6 7.6 4.6 2.1 8.2 1.6c2.4-.3 3.9 1.4 3.3 3.1-.5 1.3-2.2 1.4-2.6.4"/></svg></span>tos';

  function tete(nom, droite, sansSonde) {
    var p = LIEUX[nom].prof;
    return '<header class="tete"><a class="marque" href="#/accueil" aria-label="Kibôtos, remonter à l’accueil">' + MOT + '</a>' +
      '<div class="tete__droite">' + (droite || '') +
      (sansSonde ? '' : '<span class="sonde">' + ico('i-sonde') + '<span class="vh">Profondeur : </span><span class="sonde__m" data-prof="' + p + '">' + fmtProf(p) + '</span></span>') +
      '</div></header>';
  }

  /* ───────── Caustiques : une texture tuilable calculée une fois ───────── */
  function texturerCaustiques() {
    try {
      var N = 192, cv = document.createElement('canvas'); cv.width = cv.height = N;
      var ctx = cv.getContext('2d'), im = ctx.createImageData(N, N), T = Math.PI * 2 / N, d = im.data;
      for (var y = 0; y < N; y++) {
        for (var x = 0; x < N; x++) {
          var u = x * T, v = y * T;
          var f = Math.sin(2 * u + 1.7 * Math.sin(3 * v + 0.5)) + Math.sin(3 * v + 1.3 * Math.sin(2 * u + 1.1)) + 0.6 * Math.sin(u + 2 * v + Math.sin(3 * u - v));
          var g = Math.abs(Math.sin(f * 1.9));
          var a = Math.pow(1 - g, 6);
          var k = (y * N + x) * 4;
          d[k] = 235; d[k + 1] = 255; d[k + 2] = 252; d[k + 3] = Math.round(a * 255);
        }
      }
      ctx.putImageData(im, 0, 0);
      document.documentElement.style.setProperty('--caustiques', 'url(' + cv.toDataURL('image/png') + ')');
    } catch (e) { /* sans caustiques, la mer reste belle */ }
  }

  function peuplerMer() {
    var vie = $('.mer__vie'), h = '';
    for (var i = 0; i < 18; i++) {
      var s = 3 + Math.random() * 9;
      h += '<span style="left:' + (Math.random() * 100).toFixed(1) + '%;width:' + s.toFixed(1) + 'px;height:' + s.toFixed(1) + 'px;--dur:' + (11 + Math.random() * 14).toFixed(1) + 's;--del:-' + (Math.random() * 20).toFixed(1) + 's;--dx:' + (Math.random() * 40 - 20).toFixed(0) + 'px"></span>';
    }
    vie.innerHTML = h;
  }

  function bullesPlongee(descend) {
    if (mvtReduit.matches) return;
    var c = document.createElement('div');
    c.className = 'plongee' + (descend ? '' : ' plongee--remonte');
    var h = '';
    for (var i = 0; i < 22; i++) {
      var s = 5 + Math.random() * 16;
      h += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;width:' + s.toFixed(0) + 'px;height:' + s.toFixed(0) + 'px;--d:' + (700 + Math.random() * 500).toFixed(0) + 'ms;--w:' + (Math.random() * 260).toFixed(0) + 'ms;--x:' + (Math.random() * 60 - 30).toFixed(0) + 'px"></i>';
    }
    c.innerHTML = h;
    document.body.appendChild(c);
    setTimeout(function () { c.remove(); }, 1500);
  }

  function animerSonde(el, de, a) {
    var m = $('.sonde__m', el);
    if (!m || de === a || mvtReduit.matches) return;
    var t0 = performance.now(), dur = 760;
    (function pas(t) {
      var k = clamp((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 3);
      m.textContent = fmtProf(Math.round(de + (a - de) * e));
      if (k < 1) requestAnimationFrame(pas);
    })(t0);
  }

  /* ───────── Vagues SVG ───────── */
  function vague(w, base, amp, lambda, ferme, h) {
    var pts = [];
    for (var x = 0; x <= w + lambda; x += 8) {
      var th = 2 * Math.PI * x / lambda;
      var c = Math.pow((1 + Math.cos(th)) / 2, 1.5) * 2 - 1;
      pts.push(x + ' ' + (base - amp * c).toFixed(2));
    }
    var d = 'M' + pts.join(' L');
    if (ferme) d += ' L' + (w + lambda) + ' ' + h + ' L0 ' + h + ' Z';
    return d;
  }
  function dessinerVagues() {
    var vb = $('.maree__vague');
    $('.vague-fond', vb).setAttribute('d', vague(1200, 24, 8, 300, true, 60));
    $('.vague-avant', vb).setAttribute('d', vague(1200, 30, 7, 200, true, 60));
    $('.vague-ecume', vb).setAttribute('d', vague(1200, 30, 7, 200, false));
    var cr = $('.maree__crete');
    $('.crete-fond', cr).setAttribute('d', vague(1200, 22, 12, 300, true, 60));
    $('.crete-avant', cr).setAttribute('d', vague(1200, 30, 10, 200, true, 60));
    $('.crete-ecume', cr).setAttribute('d', vague(1200, 30, 10, 200, false));
  }

  /* ───────── Bulle d'information ───────── */
  var bulleTimer;
  function bulle(msg) {
    var b = $('#bulle-info');
    b.textContent = msg;
    b.classList.add('vue');
    clearTimeout(bulleTimer);
    bulleTimer = setTimeout(function () { b.classList.remove('vue'); }, 2600);
  }

  /* ════════════════════ La marée : le menu ════════════════════ */
  var DEST = [
    { nom: 'accueil', label: 'Accueil', ico: 'i-surface', href: function () { return '#/accueil'; } },
    { nom: 'series', label: 'Mes séries', ico: 'i-recif', href: function () { return '#/series'; } },
    { nom: 'cartes', label: 'Mes cartes', ico: 'i-cartes', href: function () { return '#/cartes'; } },
    { nom: 'classeurs', label: 'Mes classeurs', ico: 'i-hublot', href: function () { return '#/classeurs'; } }
  ];
  // Doublons et favoris sont des filtres de « Mes cartes » ; échanges et historique vivent sur la fiche et dans « Mes cartes ».
  var LARGE = [['verifier', 'Vérifier une carte', 'i-verifier'], ['carnet', 'Carnet d’échange', 'i-echanges'], ['catalogue', 'Catalogue des séries', 'i-catalogue'], ['reglages', 'Réglages', 'i-gouvernail']];
  var nav = $('#maree'), haute = $('#maree-haute'), basse = $('#maree-basse'), poignee = $('#poignee');
  var mareeOuverte = false, mareeTimer;

  function construireMaree() {
    $('#fonds').innerHTML = DEST.map(function (d, i) {
      return '<li class="fond" style="--i:' + i + ';--d:' + (i + 3) + '"><a href="' + d.href() + '" data-dest="' + d.nom + '">' +
        '<span class="fond__bulle">' + ico(d.ico) + '</span>' +
        '<span class="fond__txt"><strong>' + d.label + '</strong><small>' + lieuTexte(d.nom) + '</small></span></a></li>';
    }).join('');
    $('#large').innerHTML = LARGE.map(function (l, i) {
      return '<li style="--d:' + (i + 8) + '"><button type="button" data-large="' + l[0] + '">' +
        '<span class="large__bulle">' + ico(l[2]) + '</span><span class="large__txt">' + l[1] + '</span></button></li>';
    }).join('');
    $$('[data-flotte]', haute).forEach(function (el, i) { el.style.setProperty('--d', i < 2 ? i : i === 2 ? 2 : 7); });
  }

  function majMaree() {
    var nom = etat.route ? etat.route.nom : 'accueil';
    var ici = nom === 'carte' ? 'cartes' : nom === 'classeur' ? 'classeurs' : nom;
    $$('#fonds a').forEach(function (a) {
      var d = DEST.find(function (x) { return x.nom === a.dataset.dest; });
      a.setAttribute('href', d.href());
      var cur = d.nom === ici;
      if (cur) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      var tag = $('.fond__ici', a);
      if (cur && !tag) a.insertAdjacentHTML('beforeend', '<span class="fond__ici">vous êtes ici</span>');
      if (!cur && tag) tag.remove();
    });
    $('#poignee-ici').textContent = 'Menu · ici : ' + lieuTexte(nom);
  }

  function ouvrirMaree(ouvrir, opts) {
    opts = opts || {};
    if (ouvrir === mareeOuverte && !opts.force) return;
    mareeOuverte = ouvrir;
    clearTimeout(mareeTimer);
    majMaree();
    if (ouvrir) {
      haute.hidden = false;
      haute.inert = false;
      void haute.offsetHeight;
      nav.classList.add('haute');
      if (opts.focus) setTimeout(function () { $('.bouee-tete', haute).focus({ preventScroll: true }); }, 350);
    } else {
      nav.classList.remove('haute');
      haute.inert = true;
      mareeTimer = setTimeout(function () { if (!mareeOuverte) haute.hidden = true; }, 720);
      if (opts.focus) poignee.focus({ preventScroll: true });
    }
    poignee.setAttribute('aria-expanded', String(ouvrir));
    if (opts.maj !== false) ecrireQuery('menu', ouvrir);
  }

  /* Tirer la vague : la marée suit le pouce. */
  function geste() {
    var d = null;
    basse.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.bouee') || mareeOuverte) return;
      d = { y: e.clientY, t: performance.now(), tire: false, h: 0, id: e.pointerId };
    });
    basse.addEventListener('pointermove', function (e) {
      if (!d || e.pointerId !== d.id) return;
      var dy = d.y - e.clientY;
      if (!d.tire && dy > 8) {
        d.tire = true;
        try { basse.setPointerCapture(e.pointerId); } catch (er) { /* rien */ }
        haute.hidden = false; haute.inert = false;
        majMaree();
        nav.classList.add('tire', 'haute');
        d.h = haute.offsetHeight + 60;
      }
      if (d.tire) {
        var p = clamp(dy * 1.4, 0, d.h);
        haute.style.transform = 'translateY(' + (d.h - p) + 'px)';
        $('.maree__voile').style.opacity = String(p / d.h);
      }
    });
    function fin(e) {
      if (!d) return;
      var dd = d; d = null;
      if (!dd.tire) return;
      var dy = dd.y - e.clientY, v = dy / Math.max(1, performance.now() - dd.t);
      nav.classList.remove('tire');
      haute.style.transform = '';
      $('.maree__voile').style.opacity = '';
      basse.dataset.glisse = '1';
      setTimeout(function () { delete basse.dataset.glisse; }, 60);
      var ouvrir = dy * 1.4 > dd.h * 0.24 || v > 0.45;
      mareeOuverte = !ouvrir;
      ouvrirMaree(ouvrir, { force: true });
    }
    basse.addEventListener('pointerup', fin);
    basse.addEventListener('pointercancel', fin);

    /* À marée haute, on la redescend en tirant la crête vers le bas. */
    var b = null, tete = $('.maree__tete', haute), crete = $('.maree__crete', haute);
    [tete, crete].forEach(function (zone) {
      zone.style.touchAction = 'none';
      zone.addEventListener('pointerdown', function (e) { if (!mareeOuverte) return; b = { y: e.clientY, tire: false, id: e.pointerId }; });
    });
    window.addEventListener('pointermove', function (e) {
      if (!b || e.pointerId !== b.id) return;
      var dy = e.clientY - b.y;
      if (!b.tire && dy > 8) { b.tire = true; nav.classList.add('tire'); }
      if (b.tire) haute.style.setProperty('--tire', Math.max(0, dy) + 'px');
    });
    window.addEventListener('pointerup', function (e) {
      if (!b) return;
      var bb = b; b = null;
      if (!bb.tire) return;
      nav.classList.remove('tire');
      haute.style.removeProperty('--tire');
      haute.dataset.glisse = '1';
      setTimeout(function () { delete haute.dataset.glisse; }, 60);
      if (e.clientY - bb.y > 80) ouvrirMaree(false);
    });
    haute.addEventListener('click', function (e) { if (haute.dataset.glisse) { e.preventDefault(); e.stopPropagation(); } }, true);
  }

  /* ════════════════════ Écran : accueil (surface) ════════════════════ */
  function echelleSVG(v, total) {
    var y = function (val) { return 228 - val / total * 218; };
    var h = '<svg class="echelle" viewBox="0 0 86 236" role="img" aria-label="Échelle de marée : ' + v + ' cartes différentes sur ' + total + '">';
    h += '<defs><clipPath id="clip-eau"><rect x="0" y="' + (y(v) - 6).toFixed(1) + '" width="86" height="300"/></clipPath>' +
      '<linearGradient id="g-eau-ech" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B5A7E" stop-opacity=".34"/><stop offset="1" stop-color="#0B5A7E" stop-opacity=".08"/></linearGradient>' +
      '<linearGradient id="g-eau-bord" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".18" stop-color="#fff"/><stop offset=".82" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<mask id="m-eau-ech"><rect x="0" y="0" width="86" height="240" fill="url(#g-eau-bord)"/></mask></defs>';
    h += '<rect class="planche" x="30" y="6" width="28" height="224" rx="2"/>';
    for (var k = 0; k < total; k += 10) {
      var gauche = (k / 10) % 2 === 0, x0 = gauche ? 31.5 : 44, w = 12.5, u = 218 / total;
      h += '<rect class="marque-e" x="' + (gauche ? x0 : x0 + w - 2.4) + '" y="' + y(k + 5).toFixed(1) + '" width="2.4" height="' + (5 * u).toFixed(1) + '"/>';
      [0, 2, 4].forEach(function (o) { h += '<rect class="marque-e" x="' + x0 + '" y="' + y(k + o + 1).toFixed(1) + '" width="' + w + '" height="' + u.toFixed(2) + '"/>'; });
    }
    for (var n = 0; n <= total; n += 20) h += '<text class="chiffre" x="25" y="' + (y(n) + 3).toFixed(1) + '" text-anchor="end">' + n + '</text>';
    var yl = y(v);
    h += '<g clip-path="url(#clip-eau)" mask="url(#m-eau-ech)"><rect x="0" y="' + yl.toFixed(1) + '" width="86" height="240" fill="url(#g-eau-ech)"/>';
    var crete = '', crete2 = '';
    for (var x = 0; x <= 140; x += 4) {
      crete += (x ? ' L' : 'M') + x + ' ' + (yl + 2.2 * Math.sin(x / 40 * 2 * Math.PI)).toFixed(2);
      crete2 += (x ? ' L' : 'M') + x + ' ' + (yl + 3 + 2 * Math.sin(x / 40 * 2 * Math.PI + 1.4)).toFixed(2);
    }
    h += '<path class="eau-crete2 houle-echelle" d="' + crete2 + ' L140 240 L0 240 Z"/>';
    h += '<path class="eau-crete houle-echelle" d="' + crete + '"/></g>';
    h += '<path class="niveau" d="M60 ' + yl.toFixed(1) + ' l9 -6 v12 Z"/>';
    h += '<text class="niveau-txt" x="72" y="' + (yl - 10).toFixed(1) + '" text-anchor="middle">' + v + '</text>';
    h += '</svg>';
    return h;
  }

  function isobathes() {
    var h = '<svg class="releve__isobathes" viewBox="0 0 360 330" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">';
    [[330, 20], [-30, 370]].forEach(function (c, ci) {
      for (var r = 26; r <= 120; r += 22) {
        var d = '';
        for (var a = 0; a <= 64; a++) {
          var t = a / 64 * Math.PI * 2, rr = r * (1 + 0.13 * Math.sin(3 * t + r * 0.07 + ci) + 0.06 * Math.sin(5 * t));
          d += (a ? ' L' : 'M') + (c[0] + rr * Math.cos(t)).toFixed(1) + ' ' + (c[1] + rr * 0.8 * Math.sin(t)).toFixed(1);
        }
        h += '<path d="' + d + ' Z"/>';
      }
    });
    return h + '</svg>';
  }

  function graphiqueSondes(hist) {
    var n = hist.length, W = 340, col = W / n, max = Math.max.apply(null, hist.map(function (h) { return h.v; })) || 1;
    var s = '<svg viewBox="0 0 340 250" role="img" aria-label="Répartition par nombre d’exemplaires : ' +
      hist.map(function (h) { return h.v + ' cartes à ' + h.long; }).join(', ') + '.">';
    var surf = 'M0 44';
    for (var x = 0; x <= W; x += 17) surf += ' Q' + (x + 8.5) + ' ' + (x / 17 % 2 ? 40 : 48) + ' ' + (x + 17) + ' 44';
    s += '<path class="surface-ligne" d="' + surf + '"/>';
    hist.forEach(function (h, i) {
      var cx = col * (i + .5), len = 8 + 140 * h.v / max, yb = 46 + len;
      // Une tranche (« 100–199 ») s'écrit sur deux lignes : elle ne tient pas dans une sonde.
      var bornes = String(h.n).split('–');
      s += bornes.length > 1
        ? '<text class="etiq etiq--tranche" x="' + cx.toFixed(1) + '" y="14">×' + bornes[0] + '–<tspan x="' + cx.toFixed(1) + '" dy="13">' + bornes[1] + '</tspan></text>'
        : '<text class="etiq" x="' + cx.toFixed(1) + '" y="24">×' + h.n + '</text>';
      s += '<rect class="barre" x="' + (cx - 7).toFixed(1) + '" y="46" width="14" height="' + len.toFixed(1) + '" rx="3"/>';
      s += '<path class="barre" d="M' + cx.toFixed(1) + ' ' + (yb - 4).toFixed(1) + 'c-7 7-10 11-10 15a10 10 0 0 0 20 0c0-4-3-8-10-15Z"/>';
      s += '<text class="val" x="' + cx.toFixed(1) + '" y="' + (yb + 44).toFixed(1) + '">' + h.v + '</text>';
    });
    return s + '</svg>';
  }

  function ecranAccueil(el) {
    var t = totaux(), o = objectifs.actif(), choix = objectifs.liste().length > 0;
    var possedees = cartes.filter(function (c) { return c.qty > 0; });
    var chere = possedees.slice().sort(function (a, b) { return b.price - a.price || a.index - b.index; })[0];
    var repetee = possedees.slice().sort(function (a, b) { return b.qty - a.qty || b.price - a.price || a.index - b.index; })[0];
    var derniere = possedees.slice().sort(function (a, b) { return (b.lastAt || '').localeCompare(a.lastAt || '') || (b.firstAt || '').localeCompare(a.firstAt || '') || b.index - a.index; })[0];
    // Groupé par tranches au-delà de 8 exemplaires (KB.repartition) : une sonde par quantité ne tient plus.
    var hist = KB.repartition(possedees).map(function (d) { return { n: d.court, long: d.long, v: d.n }; });
    var prochaine = prochaineManquante(0);

    function tresor(c, k, v, i) {
      return '<a class="tresor" href="#/carte/' + c.index + '" style="--i:' + i + '">' +
        '<span class="tresor__img"><img src="' + src(c) + '" alt="" decoding="async"></span>' +
        '<span class="tresor__k">' + k + '</span><span class="tresor__n">' + esc(c.name) + '</span><span class="tresor__v">' + v + '</span></a>';
    }

    // Le grand chiffre est celui de l'objectif : il en porte le nom, et l'ouvre.
    var progression = '<span class="hero__pct num">' + Math.floor(o.pct) + '<small> %</small></span>' +
      '<span class="hero__label">' + (choix ? esc(o.nom) + ico('i-suiv') : 'progression') + '</span>';

    var ici = K.mesClasseurs.find(function (x) { return x.courant; }) || K.mesClasseurs[0];
    el.innerHTML = tete('accueil') +
      '<button type="button" class="classeur-affiche" data-kb="choisir-classeur" aria-haspopup="dialog">' +
        '<span class="ca-dos" aria-hidden="true" style="background:' + ici.fond + ';color:' + ici.couverture.ink + '">' + esc(serieReelle.code) + '</span>' +
        '<span class="ca-txt"><small>Classeur affiché' + (serieReelle.accueil === K.niveau ? ' · celui de l’accueil' : '') + '</small><b>' + esc(K.niveauTitre) + '</b></span>' +
        '<span class="ca-go">Changer' + ico('i-suiv') + '</span></button>' +
      '<div class="hero">' +
        '<div class="hero__txt">' +
          '<h1 class="kicker">Tableau de bord</h1>' +
          (choix
            ? '<button type="button" class="hero__but" data-kb="objectifs" aria-haspopup="dialog" aria-label="' + Math.floor(o.pct) + ' %, ' + esc(o.nom) + ' : changer d’objectif">' + progression + '</button>'
            : '<p class="hero__but">' + progression + '</p>') +
          '<p class="hero__diff"><b class="num">' + o.owned + '</b><span>/ ' + o.total + ' <strong>' + (o.total > o.cartes ? 'cartes et tirages' : 'cartes différentes') + '</strong></span></p>' +
          '<p class="hero__serie">' + esc(serieReelle.name) + ' · <strong>' + serieReelle.code + '</strong></p>' +
        '</div>' + echelleSVG(o.owned, o.total) +
      '</div>' +
      '<section class="releve" aria-labelledby="rel-t">' + isobathes() +
        '<div class="releve__tete"><h2 id="rel-t">Le relevé</h2><span>sondages du jour</span></div>' +
        '<dl>' +
          '<div class="sondage" style="display:flex;flex-direction:column-reverse"><dt>exemplaires<span>doublons compris</span></dt><dd class="num">' + nb(t.qty) + '</dd></div>' +
          '<div class="sondage" style="display:flex;flex-direction:column-reverse"><dt>cartes en double<span>détenues plus d’une fois</span></dt><dd class="num">' + nb(t.doubles) + '</dd></div>' +
          '<div class="sondage" style="display:flex;flex-direction:column-reverse"><dt>exemplaires en trop<span>au-delà du premier</span></dt><dd class="num">' + nb(t.trop) + '</dd></div>' +
          '<div class="sondage" style="display:flex;flex-direction:column-reverse"><dt>manquantes<span>sur ' + o.total + (o.cle ? ', ' + esc(o.nom) : ' au catalogue') + '</span></dt><dd class="num">' + nb(o.manque) + '</dd></div>' +
          '<div class="sondage sondage--large"><dt>valeur<span>de tout ce qui est détenu</span></dt><dd class="num">' + eur(t.valeur) + '</dd></div>' +
        '</dl>' +
      '</section>' +
      (chere ? '<section class="section" aria-labelledby="tr-t">' +
        '<div class="section__tete"><h2 id="tr-t">Trésors remontés</h2><p>trois pièces</p></div>' +
        '<div class="tresors">' +
          tresor(chere, 'la plus chère', eur(chere.price), 0) +
          tresor(repetee, 'la plus répétée', '×' + repetee.qty, 1) +
          tresor(derniere, 'la dernière arrivée', dateCourte(derniere.lastAt), 2) +
        '</div>' +
      '</section>' : '') +
      '<section class="section" aria-labelledby="so-t">' +
        '<div class="section__tete"><h2 id="so-t">Le sondage</h2><p>cartes par nombre<br>d’exemplaires</p></div>' +
        '<figure class="sondes">' + graphiqueSondes(hist) +
          '<figcaption class="sondes__legende">Chaque sonde descend d’autant de cartes : ×3 = détenues trois fois.</figcaption></figure>' +
      '</section>' +
      (prochaine ? '<a class="plonger-cta" href="#/classeur/' + prochaine + '">' + ico('i-hublot') +
        '<span><strong>Plonger au classeur</strong><small>Prochaine carte à trouver : page ' + prochaine + '</small></span>' + ico('i-suiv', 'fleche') + '</a>' : '');
    return {};
  }

  /* ════════════════════ Écrans : mes séries (le récif), mes classeurs (le tombant) ════════════════════
     La bibliothèque du bord : des journaux debout derrière leur fargue, le rebord qui les retient par
     gros temps. La houle est immobile à l'écran, ce sont les livres qui la suivent en défilant : le CSS
     y pose chaque livre d'après --d, le SVG y plie la fargue, et tous deux lisent ces nombres. */
  // En largeurs de dos : la hauteur de la houle, son pas (en radians), la place que le livre sorti prend à ses voisins.
  var HOULE = { creux: .24, pas: 1.08, ecart: 1.62 };

  function houle(x) { return HOULE.creux * (1 - Math.cos(HOULE.pas * x)); }

  /* Le bas du rayon : la fargue de bois et son laiton, sur le sable du récif qui se perd dans le bleu. */
  function fargueSVG() {
    var crete = 'M', rivets = '', x;
    for (x = -12; x <= 12; x += .25) crete += x + ' ' + houle(x).toFixed(3) + ' ';
    for (x = -11.6; x < 12; x += 2.9) rivets += '<circle cx="' + x.toFixed(1) + '" cy="' + (houle(x) + .34).toFixed(3) + '" r=".06"/>';
    function algues(x0, sens) {
      return [[0, .55], [.3, .72], [.62, .46], [-.28, .4]].map(function (a, i) {
        var bx = x0 + a[0] * sens, p = (i % 2 ? -.16 : .16) * sens;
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
  var TAILLES = [1, .95, .98, .925, .965];
  function livreHTML(c) {
    var v = c.voir, eau = '<span class="livre__eau"></span>';
    var coeur = c.favori ? ico('i-coeur-plein', 'livre__coeur') : '', fois = c.fois ? '<span class="livre__fois num">' + c.fois + '</span>' : '';
    var perle = c.total && c.owned >= c.total ? '<span class="pastille" aria-hidden="true"></span>' : '';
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

  function ecranBibliotheque(el, r) {
    var quoi = r.nom, biblio = KB.bibliotheque, tous = quoi === 'classeurs' ? K.mesClasseurs : K.mesSeries;
    var compte = quoi === 'classeurs' && KB.texteClasseurs() || pluriel(tous.length, quoi === 'classeurs' ? 'classeur' : 'série suivie', quoi === 'classeurs' ? 'classeurs' : 'séries suivies');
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
    var regle = $('.reglette', el), filtres = $('.reglette__filtres', el), champ = $('[data-biblio-q]', el);
    var file = $('.rayon__file', el), vide = $('.biblio__vide', el), gestes = $('.biblio__gestes', el), releve = $('.biblio__releve', el);
    var fargue = fargueSVG(), rayon = KB.rayon($('.rayon', el), { centre: montrer, memoire: quoi });

    /* Le livre du centre : ses gestes et son relevé, sous la fargue. */
    function montrer(cle) {
      var c = tous.find(function (x) { return x.cle === cle; }), t = c.courant ? totaux() : null;
      var coeur = $('.coeur', gestes), ouvrir = $('[data-geste="ouvrir"]', gestes);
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
      var tri = biblio.tris().find(function (t) { return t.actif; }), a = document.activeElement, tenu = filtres.contains(a) && a.dataset.biblioFiltre;
      var bouton = $('[data-biblio-tri]', regle);
      bouton.innerHTML = ico('i-descendant') + tri.nom;
      bouton.setAttribute('aria-label', 'Tri : ' + tri.nom + ', passer au suivant');
      filtres.innerHTML = biblio.filtres(quoi).map(function (f) {
        return '<button type="button" class="banc" data-biblio-filtre="' + f.cle + '" aria-pressed="' + f.actif + '">' + f.nom + ' <em class="num">' + f.n + '</em></button>';
      }).join('');
      if (tenu) $('[data-biblio-filtre="' + tenu + '"]', filtres).focus({ preventScroll: true });
    }

    function places() {
      var m = {};
      $$('.livre', file).forEach(function (l) { var x = l.getBoundingClientRect().left; if (x > -200 && x < window.innerWidth + 200) m[l.dataset.kbLivre] = x; });
      return m;
    }
    /* Les livres se rangent : ceux qui restent glissent à leur place, les autres remontent du fond, de proche en proche. */
    function glisser(avant) {
      var apres = places(), milieu = window.innerWidth / 2;
      $$('.livre', file).forEach(function (l) {
        var cle = l.dataset.kbLivre;
        if (!(cle in apres)) return;
        var depart = cle in avant ? { transform: 'translateX(' + (avant[cle] - apres[cle]) + 'px)' } : { transform: 'translateY(46%)', opacity: 0 };
        l.animate([depart, { transform: 'none', opacity: 1 }], { duration: 420, delay: Math.min(160, Math.abs(apres[cle] - milieu) * .6), easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
      });
    }

    function dresser() {
      // Un livre seul n'a pas de filtres : un filtre resté posé le cacherait sans recours.
      var liste = regle ? biblio.liste(quoi) : tous;
      file.innerHTML = fargue + liste.map(livreHTML).join('');
      vide.hidden = liste.length > 0;
      vide.innerHTML = liste.length ? '' : coquilleSVG(true) + '<p>' + esc(biblio.vide(quoi)) + '</p>';
      gestes.inert = releve.inert = !liste.length;
      majReglette();
    }
    function ranger() {
      var avant = places();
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
        var b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.biblioFiltre) { biblio.regler({ filtre: b.dataset.biblioFiltre }); ranger(); }
        else if (b.hasAttribute('data-biblio-tri')) {
          var tris = biblio.tris(), i = tris.findIndex(function (t) { return t.actif; });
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

  /* ════════════════════ Écran : classeur (le hublot des abysses) ════════════════════ */
  function prochaineManquante(depuis) {
    for (var k = 1, n = nbPages(); k <= n; k++) {
      var p = (depuis - 1 + k + n) % n + 1;
      if (statutPage(p).status !== 'complete') return p;
    }
    return null;
  }

  function htmlPoches(page) {
    var h = '', rangees = KB.classeur.pochettes(page);
    for (var k = 0; k < rangees.length; k++) {
      var c = rangees[k];
      if (!c) h += '<div class="poche poche--hors" aria-hidden="true"' + KB.classeur.poche(page, k) + '></div>';
      else if (c.qty > 0) {
        h += '<a class="poche" href="#/carte/' + c.index + '" aria-label="' + direCarte(c) + '">' +
          '<img src="' + src(c) + '" alt="" decoding="async" draggable="false">' + (c.qty > 1 ? '<span class="poche__qte">×' + c.qty + '</span>' : '') + marqueTirage(c) + KB.classeur.marque(c) + '</a>';
      } else {
        h += '<a class="poche poche--sable" href="#/carte/' + c.index + '"' + KB.classeur.poche(page, k) + ' aria-label="Pochette vide : n° ' + pad3(c.index) + ', ' + esc(c.name) + ', manquante">' +
          '<span class="no">' + pad3(c.index) + '</span><span class="nm">' + esc(c.name) + '</span>' + KB.classeur.marque(c) + '</a>';
      }
    }
    return '<div class="poches" data-cols="' + KB.classeur.colonnes() + '">' + h + '</div>';
  }

  function ecranClasseur(el, r, calque) {
    var pages = nbPages(), page = clamp(r.param || 1, 1, pages);
    var tour = null;
    el.innerHTML = tete('classeur', '<button class="bouton-rond" type="button" data-kb="livre" aria-label="Grand classeur : deux pages, téléphone couché">' + ico('i-couche') + '</button><button type="button" class="bouton-rond" data-kb="reglages-classeur" aria-label="Ce classeur : couverture, format, pochettes vides" aria-haspopup="dialog">' + ico('i-palette') + '</button>' +
      '<button type="button" class="bouton-rond bouton-rond--texte" data-act="reglages" aria-label="Les pages du classeur" aria-haspopup="dialog">' + ico('i-gouvernail') + '<span>Pages</span></button>', true) +
      '<div class="classeur-tete"><div class="titre">' + (fiole() || '<p class="kicker">Les abysses · ' + fmtProf(200) + '</p>') + '<h1>' + esc(serieReelle.name) + '</h1>' +
      '<p class="sous">Classeur · ' + serieReelle.code + ' · ' + ROWS + ' × ' + COLS + ' pochettes</p></div></div>' +
      '<div class="hublot-zone">' +
        '<div class="hublot" id="hublot" style="--cols:' + COLS + ';--rows:' + ROWS + '">' +
          '<div class="vitre" id="vitre" aria-live="polite">' +
            '<div class="vitre__caustiques" aria-hidden="true"></div><div class="vitre__caustiques vitre__caustiques--2" aria-hidden="true"></div>' +
            '<div class="vitre__reflet" aria-hidden="true"></div>' + htmlPoches(page) +
          '</div>' +
          '<div class="perle-medaille" role="img" aria-label="Page complète : une perle près de sa coquille" hidden>' + coquilleSVG() + '</div>' +
        '</div>' +
        '<div class="pilote">' +
          '<button type="button" class="pilote__btn" data-act="prec" aria-label="Page précédente">' + ico('i-prec') + '</button>' +
          '<div class="pilote__page"><div class="p" id="no-page">' + KB.classeur.repere(page) + '</div><div class="pilote__etat" id="etat-page"></div></div>' +
          '<button type="button" class="pilote__btn" data-act="suiv" aria-label="Page suivante">' + ico('i-suiv') + '</button>' +
        '</div>' +
      '</div>';

    calque.innerHTML = '<div class="feuille-voile" data-act="fermer-reglages"></div>' +
      '<section class="feuille" id="reglages" role="dialog" aria-modal="true" aria-labelledby="reg-t" inert>' +
        '<div class="feuille__poignee" aria-hidden="true"></div>' +
        '<div class="feuille__tete"><h2 id="reg-t">Les pages du classeur</h2><button type="button" class="bouton-rond" data-act="fermer-reglages" aria-label="Fermer les réglages">' + ico('i-fermer') + '</button></div>' +
        '<label class="interrupteur"><span class="interrupteur__txt"><strong>Marquer les pages complètes</strong><small>Une coquille et sa perle sur chaque page pleine</small></span>' +
          '<input type="checkbox" id="marquer"' + (etat.marquer ? ' checked' : '') + '><span class="interrupteur__coque" aria-hidden="true"></span></label>' +
        '<div class="carte-pages__tete"><h3>Carte des pages</h3></div>' +
        '<p class="carte-pages__bilan" id="bilan"></p>' +
        '<div class="carte-pages" id="carte-pages"></div>' +
        '<button type="button" class="bouton-plein" data-act="manquante">' + ico('i-plonger') + 'Aller à la prochaine à trouver</button>' +
      '</section>';

    var vitre = $('#vitre', el), hublot = $('#hublot', el), medaille = $('.perle-medaille', el);
    var feuille = $('#reglages', calque), voile = $('.feuille-voile', calque);

    function majPage(anim) {
      $('#no-page', el).innerHTML = KB.classeur.repere(page);
      $('[data-act="prec"]', el).disabled = page <= 1;
      $('[data-act="suiv"]', el).disabled = page >= pages;
      var st = statutPage(page), comp = st.status === 'complete', marque = comp && etat.marquer;
      hublot.classList.toggle('complete', marque);
      var deja = !medaille.hidden;
      medaille.hidden = !marque;
      if (marque && (!deja || anim)) { var s = medaille.firstChild; medaille.replaceChild(s.cloneNode(true), s); }
      $('#etat-page', el).className = 'pilote__etat' + (marque ? ' est-complete' : '');
      $('#etat-page', el).innerHTML = comp ? (marque ? '<span class="pastille" aria-hidden="true"></span>' : '') + 'page complète' : direReste(st);
      majCarte();
    }

    /* Ce qui reste à trouver sur la page : les tirages s'y comptent sous la marque de leurs pochettes. */
    function direReste(st) {
      if (st.status === 'vide') return 'page vide · ' + pluriel(st.vides, 'manquante', 'manquantes');
      var t = st.tirages, dit = st.vides ? [t.length ? pluriel(st.vides, 'vide', 'vides') : pluriel(st.vides, 'pochette vide', 'pochettes vides')] : [];
      if (t.length) {
        var memes = t.every(function (nom) { return nom === t[0]; });
        dit.push('<span class="tirage-manque">+ ' + t.length + ' ' + (memes ? esc(t[0]) : 'tirages') + '</span>');
      }
      return dit.join(' · ');
    }

    function majCarte() {
      var sts = [], n = { complete: 0, partielle: 0, vide: 0 };
      for (var p = 1; p <= pages; p++) { var s = statutPage(p); sts.push(s); n[s.status]++; }
      $('#bilan', calque).innerHTML = '<b>' + n.complete + '</b> ' + (n.complete > 1 ? 'complètes' : 'complète') + ' · <b>' + n.partielle + '</b> ' + (n.partielle > 1 ? 'incomplètes' : 'incomplète') + ' · <b>' + n.vide + '</b> ' + (n.vide > 1 ? 'vides' : 'vide');
      $('#carte-pages', calque).innerHTML = sts.map(function (s) {
        var lib = s.status === 'complete' ? 'complète' : s.status === 'vide' ? 'vide' : 'incomplète';
        return '<button type="button" class="case case--' + s.status + '" data-page="' + s.page + '"' + (s.page === page ? ' aria-current="page"' : '') +
          ' aria-label="Page ' + s.page + ', ' + lib + ', ' + s.faites + ' sur ' + s.slots + '">' +
          '<span class="case__eau" style="--niv:' + Math.round(s.faites / s.slots * 100) + '%"></span>' +
          '<span class="case__no">' + s.page + '</span><span class="case__jauge">' + s.faites + '/' + s.slots + '</span>' +
          (s.status === 'complete' ? '<span class="case__perle" aria-hidden="true"></span>' : '') + '</button>';
      }).join('');
    }

    function finirTour() {
      if (!tour) return;
      cancelAnimationFrame(tour.raf);
      tour.ancien.remove();
      tour.neuf.classList.remove('poches--neuve');
      tour.neuf.style.clipPath = '';
      tour.svg.remove();
      tour = null;
    }

    /* Tourner la page : une vague balaie la vitre, la nouvelle page apparaît derrière son écume. */
    function vagueTourne(dir) {
      finirTour();
      var ancien = $('.poches', vitre);
      var tmp = document.createElement('div'); tmp.innerHTML = htmlPoches(page);
      var neuf = tmp.firstChild;
      if (mvtReduit.matches) { ancien.replaceWith(neuf); return; }
      neuf.classList.add('poches--neuve');
      neuf.style.clipPath = 'inset(0 0 0 100%)';
      vitre.appendChild(neuf);
      var W = vitre.clientWidth, H = vitre.clientHeight, A = 12, N = 22;
      var svgNS = 'http://www.w3.org/2000/svg';
      var svg = document.createElementNS(svgNS, 'svg');
      svg.setAttribute('class', 'vague-page'); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('aria-hidden', 'true');
      svg.innerHTML = '<defs><linearGradient id="g-lavis" x1="' + (dir > 0 ? 0 : 1) + '" x2="' + (dir > 0 ? 1 : 0) + '" y1="0" y2="0"><stop offset="0" stop-color="#F3FBF9" stop-opacity=".55"/><stop offset="1" stop-color="#7EF0E2" stop-opacity="0"/></linearGradient></defs>' +
        '<path class="lavis"/><path class="ecume2"/><path class="ecume1"/>' +
        Array.apply(null, Array(9)).map(function () { return '<circle r="' + (1.5 + Math.random() * 3).toFixed(1) + '" data-y="' + Math.random().toFixed(3) + '" data-o="' + (Math.random() * 20).toFixed(1) + '"/>'; }).join('');
      vitre.appendChild(svg);
      var lavis = $('.lavis', svg), e1 = $('.ecume1', svg), e2 = $('.ecume2', svg), ronds = $$('circle', svg);
      var t0 = performance.now(), dur = 780;
      tour = { ancien: ancien, neuf: neuf, svg: svg, raf: 0 };
      (function img(t) {
        if (!tour) return;
        var k = clamp((t - t0) / dur, 0, 1), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        var x0 = dir > 0 ? (W + 3 * A) + (-W - 6 * A) * e : -3 * A + (W + 6 * A) * e;
        var front = [], clip = [];
        for (var i = 0; i <= N; i++) {
          var y = H * i / N, x = x0 + A * Math.sin(i / N * Math.PI * 3 + k * 9) + A * .5 * Math.sin(i / N * Math.PI * 7 - k * 5);
          front.push([x, y]);
        }
        var bord = dir > 0 ? W + 60 : -60;
        clip = front.map(function (p) { return p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px'; });
        clip.push(bord + 'px ' + (H + 20) + 'px', bord + 'px -20px');
        clip.unshift(front[0][0].toFixed(1) + 'px -20px');
        clip.splice(front.length + 1, 0, front[N][0].toFixed(1) + 'px ' + (H + 20) + 'px');
        neuf.style.clipPath = 'polygon(' + clip.join(',') + ')';
        var dFront = 'M' + front.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L');
        e1.setAttribute('d', dFront);
        e2.setAttribute('d', 'M' + front.map(function (p) { return (p[0] + dir * 11).toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L'));
        var back = front.slice().reverse().map(function (p) { return (p[0] + dir * 46).toFixed(1) + ' ' + p[1].toFixed(1); });
        lavis.setAttribute('d', dFront + ' L' + back.join(' L') + ' Z');
        ronds.forEach(function (c) {
          var yy = +c.dataset.y * H; c.setAttribute('cy', yy.toFixed(1));
          c.setAttribute('cx', (x0 + dir * (6 + +c.dataset.o) + A * Math.sin(yy / H * Math.PI * 3 + k * 9)).toFixed(1));
        });
        svg.style.opacity = String(k > .85 ? (1 - k) / .15 : 1);
        if (k < 1) tour.raf = requestAnimationFrame(img); else finirTour();
      })(t0);
    }

    function allerA(p, opts) {
      opts = opts || {};
      p = clamp(p, 1, pages);
      if (p === page) return;
      var dir = p > page ? 1 : -1;
      page = p;
      if (!opts.depuisAdresse) remplacerAdresse('#/classeur/' + p + (feuilleOuverte ? '?reglages=1' : ''));
      KB.effet('page');
      vagueTourne(dir);
      majPage(true);
      majMaree();
    }

    var feuilleOuverte = false;
    function reglages(ouvrir, maj) {
      if (ouvrir === feuilleOuverte) return;
      feuilleOuverte = ouvrir;
      feuille.classList.toggle('ouvert', ouvrir); voile.classList.toggle('ouvert', ouvrir);
      feuille.inert = !ouvrir;
      document.body.classList.toggle('sans-maree', ouvrir);
      if (maj !== false) ecrireQuery('reglages', ouvrir);
      if (ouvrir) setTimeout(function () { var c = $('.case[aria-current]', feuille); if (c && maj !== false) c.focus({ preventScroll: true }); }, 400);
      else if (maj !== false) $('[data-act="reglages"]', el).focus({ preventScroll: true });
    }

    function luire() {
      $$('.poche--sable, .poche:has(.tirage-manque)', vitre).forEach(function (pc) { pc.classList.remove('luit'); void pc.offsetWidth; pc.classList.add('luit'); });
    }

    function onClick(e) {
      var a = e.target.closest('[data-act], .case');
      if (!a) return;
      if (a.classList.contains('case')) { reglages(false); allerA(+a.dataset.page); return; }
      var act = a.dataset.act;
      if (act === 'prec') allerA(page - 1);
      else if (act === 'suiv') allerA(page + 1);
      else if (act === 'reglages') reglages(true);
      else if (act === 'fermer-reglages') reglages(false);
      else if (act === 'manquante') {
        var p = prochaineManquante(page);
        reglages(false);
        if (!p) { bulle('Plus rien à trouver : le classeur est complet.'); return; }
        if (p === page) { luire(); bulle('Il reste à trouver sur cette page.'); return; }
        allerA(p);
        setTimeout(luire, mvtReduit.matches ? 0 : 800);
        bulle('Plongée vers la page ' + p + '.');
      }
    }
    el.addEventListener('click', onClick);
    calque.addEventListener('click', onClick);
    $('#marquer', calque).addEventListener('change', function (e) {
      etat.marquer = e.target.checked; ecrireBool('mer.marquer', etat.marquer); majPage(true);
    });

    /* Balayage du doigt sur la vitre */
    var g = null;
    hublot.addEventListener('pointerdown', function (e) { g = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
    hublot.addEventListener('pointerup', function (e) {
      if (!g || e.pointerId !== g.id) return;
      var dx = e.clientX - g.x, dy = e.clientY - g.y; g = null;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        hublot.dataset.glisse = '1'; setTimeout(function () { delete hublot.dataset.glisse; }, 80);
        allerA(page + (dx < 0 ? 1 : -1));
      }
    });
    hublot.addEventListener('pointercancel', function () { g = null; });
    hublot.addEventListener('click', function (e) { if (hublot.dataset.glisse) { e.preventDefault(); e.stopPropagation(); } }, true);
    hublot.addEventListener('dragstart', function (e) { e.preventDefault(); });

    majPage(false);
    if (r.q.get('reglages') === '1') reglages(true, false);

    return {
      maj: function (r2) {
        if (r2.param) allerA(r2.param, { depuisAdresse: true });
        reglages(r2.q.get('reglages') === '1', false);
        return true;
      },
      touche: function (e) {
        if (feuilleOuverte) return false;
        if (e.key === 'ArrowRight') { allerA(page + 1); return true; }
        if (e.key === 'ArrowLeft') { allerA(page - 1); return true; }
        return false;
      },
      echap: function () { if (feuilleOuverte) { reglages(false); return true; } return false; },
      detruire: function () { finirTour(); document.body.classList.remove('sans-maree'); }
    };
  }

  /* ════════════════════ Écran : mes cartes (pleine eau) ════════════════════ */
  var FILTRES = [
    { id: 'toutes', label: 'Toutes', test: function () { return true; } },
    { id: 'possedees', label: 'Possédées', test: function (c) { return c.qty > 0; } },
    { id: 'double', label: 'En double', test: function (c) { return c.qty > 1; } },
    { id: 'manquantes', label: 'Manquantes', test: function (c) { return objectifs.aTrouver(c); } }
  ];
  /** Avec un objectif, une carte déjà possédée peut rester à trouver (sa reverse) : « Manquantes » mentirait. */
  function libelleFiltre(f) { return f.id === 'manquantes' && objectifs.actif().cle ? 'À trouver' : f.label; }
  var TRIS = [
    { id: 'numero', label: 'Numéro', pos: 'n', sens: 'asc', angle: 0 },
    { id: 'valeur', label: 'Valeur', pos: 'e', sens: 'desc', angle: 90 },
    { id: 'quantite', label: 'Quantité', pos: 's', sens: 'desc', angle: 180 },
    { id: 'date', label: 'Date', pos: 'o', sens: 'desc', angle: 270 }
  ];

  function chercher(c, q) {
    if (!q) return true;
    var m = q.match(/^\s*(\d{1,3})\s*(?:\/\s*[A-Za-z0-9]*)?\s*$/);
    if (m) {
      var n = +m[1];
      return c.index === n || (q.indexOf('/') < 0 && m[1].length < 3 && String(c.index).indexOf(m[1]) === 0);
    }
    return sansAccent(c.name).indexOf(sansAccent(q.trim())) >= 0;
  }
  function trier(a, b) {
    var s = etat.sens === 'asc' ? 1 : -1, d = 0;
    if (etat.tri === 'valeur') d = a.price - b.price;
    else if (etat.tri === 'quantite') d = a.qty - b.qty;
    else if (etat.tri === 'date') {
      if (!a.lastAt && !b.lastAt) d = 0;
      else if (!a.lastAt) return 1;
      else if (!b.lastAt) return -1;
      else d = a.lastAt.localeCompare(b.lastAt);
    } else d = a.index - b.index;
    return d * s || a.index - b.index;
  }
  function filtrees(sansEtat) {
    var f = FILTRES.find(function (x) { return x.id === etat.filtre; });
    return cartes.filter(function (c) {
      return (sansEtat || f.test(c)) && chercher(c, etat.q) && (!etat.banc || c.favorites.indexOf(etat.banc) >= 0);
    });
  }

  function roseSVG() {
    var c = 56, pts = [];
    for (var i = 0; i < 16; i++) {
      var a = i * Math.PI / 8 - Math.PI / 2, r = i % 4 === 0 ? 50 : i % 2 === 0 ? 30 : 10;
      pts.push((c + r * Math.cos(a)).toFixed(1) + ' ' + (c + r * Math.sin(a)).toFixed(1));
    }
    return '<svg class="rose__svg" viewBox="0 0 112 112" aria-hidden="true"><circle class="cercle" cx="56" cy="56" r="54"/>' +
      '<path class="etoile" d="M' + pts.join(' L') + ' Z"/>' +
      '<g class="aiguille"><path class="n" d="M56 12 L61.5 56 L50.5 56 Z"/><path class="s" d="M56 100 L61.5 56 L50.5 56 Z"/></g>' +
      '<circle class="moyeu" cx="56" cy="56" r="5"/></svg>';
  }

  function ecranCartes(el, r, calque) {
    el.innerHTML = tete('cartes') +
      '<div class="titre"><p class="kicker">Pleine eau · ' + fmtProf(40) + '</p><h1>Mes cartes</h1></div>' +
      '<div class="recherche" role="search">' +
        '<label class="recherche__champ">' + ico('i-loupe') + '<span class="vh">Chercher une carte</span>' +
          '<input type="search" id="q" placeholder="Nom ou numéro" autocomplete="off" enterkeyhint="search" value="' + esc(etat.q) + '">' +
          '<button type="button" class="recherche__vider" data-act="vider" aria-label="Effacer la recherche"' + (etat.q ? '' : ' hidden') + '>' + ico('i-fermer') + '</button></label>' +
        '<button type="button" class="sonar-btn" data-act="sonar" aria-label="Ouvrir le sonar : filtres et tri" aria-haspopup="dialog" aria-controls="sonar">' + ico('i-sonar') + '<span class="sonar-btn__t" aria-hidden="true">Filtres</span><span class="compte" hidden></span></button>' +
      '</div>' +
      '<p class="resume" id="resume" aria-live="polite"></p>' +
      '<button type="button" class="lien-histo" data-kb="historique" aria-haspopup="dialog">' + ico('i-historique') + 'Historique : ajouts, échanges, ventes</button>' +
      '<div class="grille" id="grille"></div>';

    calque.innerHTML = '<section class="sonar" id="sonar" role="dialog" aria-label="Sonar : filtres et tri" inert>' +
      '<div class="sonar__balayage" aria-hidden="true"></div><div class="sonar__onde" aria-hidden="true"></div>' +
      '<div class="sonar__tete"><h2>Sonar <b class="num" id="echos"></b><span>cartes trouvées</span></h2>' +
        '<button type="button" class="bouton-rond" data-act="fermer-sonar" aria-label="Fermer le sonar">' + ico('i-fermer') + '</button></div>' +
      '<p class="sonar__lbl">Profondeur · ce que je cherche</p>' +
      '<div class="profondeur" role="group" aria-label="Filtrer les cartes">' + FILTRES.map(function (f) {
        return '<button type="button" class="palier" data-filtre="' + f.id + '"><span class="palier__plomb" aria-hidden="true"><i></i></span><b class="num" data-n="' + f.id + '"></b><span>' + libelleFiltre(f) + '</span></button>';
      }).join('') + '</div>' +
      '<div class="cap"><div><p class="sonar__lbl">Cap · trier par</p><div class="rose" role="group" aria-label="Trier par">' + roseSVG() +
        TRIS.map(function (t) { return '<button type="button" class="cap__pt cap__pt--' + t.pos + '" data-tri="' + t.id + '">' + t.label + '</button>'; }).join('') + '</div></div>' +
        '<div><p class="sonar__lbl">Sens</p><div class="sens" role="group" aria-label="Sens du tri">' +
          '<button type="button" data-sens="asc">' + ico('i-montant') + 'Croissant</button>' +
          '<button type="button" data-sens="desc">' + ico('i-descendant') + 'Décroissant</button></div>' +
          '<p class="sens__note">La rose pointe le tri ; la marée, son sens.</p></div>' +
      '</div>' +
      '<p class="sonar__lbl">Listes de favoris</p>' +
      '<div class="bancs" role="group" aria-label="Liste de favoris">' +
        '<button type="button" class="banc" data-banc="">Toutes les cartes</button>' +
        K.favorites.map(function (f) { return '<button type="button" class="banc" data-banc="' + f.id + '" style="--c:' + f.color + '"><i aria-hidden="true"></i>' + esc(f.name) + ' <em data-banc-n="' + f.id + '"></em></button>'; }).join('') +
      '</div>' +
    '</section>';

    var sonar = $('#sonar', calque), grille = $('#grille', el), onde = $('.sonar__onde', calque);
    var sonarOuvert = false;

    function tuile(c) {
      var fav = c.favorites.length ? '<span class="tuile__fav" aria-hidden="true">' + ico('i-favori-plein') + '</span>' : '';
      if (c.qty > 0) {
        return '<a class="tuile" href="#/carte/' + c.index + '" aria-label="' + direCarte(c) + '">' +
          '<span class="tuile__img"><img src="' + src(c) + '" alt="" loading="lazy" decoding="async">' + (c.qty > 1 ? '<span class="tuile__qte">×' + c.qty + '</span>' : '') + marqueTirage(c) + fav + '</span>' +
          '<span class="tuile__no"><span>' + pad3(c.index) + '</span><span>' + eur(c.price) + '</span></span><span class="tuile__nom">' + esc(c.name) + '</span></a>';
      }
      return '<a class="tuile tuile--manque" href="#/carte/' + c.index + '" aria-label="' + esc(c.name) + ', n° ' + pad3(c.index) + ', manquante">' +
        '<span class="tuile__img"><img src="' + src(c) + '" alt="" loading="lazy" decoding="async">' + fav +
        '<span class="tuile__manque"><b>' + pad3(c.index) + '</b><span>manquante</span></span></span>' +
        '<span class="tuile__no"><span>' + pad3(c.index) + '</span><span>' + eur(c.price) + '</span></span><span class="tuile__nom">' + esc(c.name) + '</span></a>';
    }

    function maj(ping) {
      var liste = filtrees().sort(trier);
      grille.innerHTML = liste.length ? liste.map(tuile).join('') :
        '<p class="grille__vide"><b>Aucun écho</b>Rien ne répond au sonar. Essayez un autre nom, ou « Toutes ».</p>';
      var f = FILTRES.find(function (x) { return x.id === etat.filtre; }), t = TRIS.find(function (x) { return x.id === etat.tri; });
      var banc = etat.banc && K.favorites.find(function (x) { return x.id === etat.banc; });
      $('#resume', el).innerHTML = '<strong class="num">' + liste.length + '</strong>' + (liste.length > 1 ? 'cartes' : 'carte') +
        ' <span class="etiq">' + libelleFiltre(f) + '</span> <span class="etiq">' + ico(etat.sens === 'asc' ? 'i-montant' : 'i-descendant') + t.label.toLowerCase() + '</span>' +
        (banc ? ' <span class="etiq">' + esc(banc.name) + '</span>' : '') + (etat.q ? ' <span class="etiq">« ' + esc(etat.q) + ' »</span>' : '');
      $('#echos', calque).textContent = liste.length;
      var base = filtrees(true);
      FILTRES.forEach(function (fx) { $('[data-n="' + fx.id + '"]', calque).textContent = base.filter(fx.test).length; });
      K.favorites.forEach(function (fv) { $('[data-banc-n="' + fv.id + '"]', calque).textContent = cartes.filter(function (c) { return c.favorites.indexOf(fv.id) >= 0; }).length; });
      $$('.palier', calque).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.filtre === etat.filtre)); });
      $$('.cap__pt', calque).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.tri === etat.tri)); });
      $$('[data-sens]', calque).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.sens === etat.sens)); });
      $$('.banc', calque).forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.banc || null) === etat.banc)); });
      $('.aiguille', calque).style.transform = 'rotate(' + t.angle + 'deg)';
      var actifs = (etat.filtre !== 'toutes') + (etat.tri !== 'numero' || etat.sens !== 'asc') + !!etat.banc;
      var cpt = $('.sonar-btn .compte', el); cpt.hidden = !actifs; cpt.textContent = actifs;
      $('[data-act="vider"]', el).hidden = !etat.q;
      if (ping && !mvtReduit.matches) { onde.classList.remove('part'); void onde.offsetWidth; onde.classList.add('part'); }
    }

    function ouvrirSonar(ouvrir, majAdr) {
      if (ouvrir === sonarOuvert) return;
      sonarOuvert = ouvrir;
      sonar.classList.toggle('ouvert', ouvrir); sonar.inert = !ouvrir;
      el.classList.toggle('sonar-ouvert', ouvrir);
      document.body.classList.toggle('sans-maree', ouvrir);
      $('.sonar-btn', el).setAttribute('aria-expanded', String(ouvrir));
      if (majAdr !== false) ecrireQuery('filtres', ouvrir);
      if (ouvrir && !mvtReduit.matches) setTimeout(function () { onde.classList.remove('part'); void onde.offsetWidth; onde.classList.add('part'); }, 250);
      if (majAdr !== false) setTimeout(function () { (ouvrir ? $('.palier[aria-pressed="true"]', calque) : $('.sonar-btn', el)).focus({ preventScroll: true }); }, ouvrir ? 420 : 0);
    }

    function onClick(e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.filtre) { etat.filtre = b.dataset.filtre; maj(true); }
      else if (b.dataset.tri) { var t = TRIS.find(function (x) { return x.id === b.dataset.tri; }); if (etat.tri !== t.id) { etat.tri = t.id; etat.sens = t.sens; } maj(true); }
      else if (b.dataset.sens) { etat.sens = b.dataset.sens; maj(true); }
      else if (b.hasAttribute('data-banc')) { etat.banc = b.dataset.banc || null; maj(true); }
      else if (b.dataset.act === 'sonar') ouvrirSonar(!sonarOuvert);
      else if (b.dataset.act === 'fermer-sonar') ouvrirSonar(false);
      else if (b.dataset.act === 'vider') { etat.q = ''; $('#q', el).value = ''; maj(false); $('#q', el).focus(); }
    }
    el.addEventListener('click', onClick);
    calque.addEventListener('click', onClick);
    var tq;
    $('#q', el).addEventListener('input', function (e) { clearTimeout(tq); tq = setTimeout(function () { etat.q = e.target.value; maj(false); }, 120); });
    $('#q', el).addEventListener('keydown', function (e) { if (e.key === 'Enter') e.target.blur(); });

    maj(false);
    if (r.q.get('filtres') === '1') ouvrirSonar(true, false);
    return {
      maj: function (r2) { ouvrirSonar(r2.q.get('filtres') === '1', false); return true; },
      echap: function () { if (sonarOuvert) { ouvrirSonar(false); return true; } return false; },
      detruire: function () { document.body.classList.remove('sans-maree'); }
    };
  }

  /* ════════════════════ Écran : fiche d'une carte ════════════════════ */
  function ecranCarte(el, r) {
    var c = parIndex.get(clamp(r.param || 1, 1, cartes.length));
    var prec = objectifs.voisine(c, -1), suiv = objectifs.voisine(c, 1);
    // Au bout de l'objectif, pas de bouton : le balayage du noyau n'y trouve rien à toucher.
    function lienVoisine(v, sens) {
      if (!v) return '';
      return '<a class="scene__nav scene__nav--' + sens.charAt(0) + '" href="#/carte/' + v.index + '" data-kb-carte="' + sens + '" aria-label="Carte ' + (sens === 'suivante' ? sens : 'précédente') + ', n° ' + pad3(v.index) + '">' + ico(sens === 'suivante' ? 'i-suiv' : 'i-prec') + '</a>';
    }
    function ligneTirages() {
      var tirages = objectifs.tirages(c);
      if (!tirages.length) return '';
      return '<div class="pleine-largeur"><dt>Tirages</dt><dd><button type="button" class="tirages" data-kb="tirages:' + c.index + '" aria-haspopup="dialog">' +
        tirages.map(function (t) {
          return '<span class="tirage' + (t.n ? '' : t.manque ? ' tirage--manque' : ' tirage--sans') + '">' + esc(t.nom) + ' <b class="num">' + (t.n ? '×' + t.n : t.manque ? 'à trouver' : 'aucun') + '</b></span>';
        }).join('') + ico('i-suiv') + '</button></dd></div>';
    }
    function rendre() {
      var manque = c.qty === 0, fav = c.favorites.indexOf(K.favorites[0].id) >= 0;
      var bulles = ''; for (var i = 0; i < Math.min(c.qty, 12); i++) bulles += '<i></i>';
      var rt = KB.retourFiche(), plus = LIEUX[rt.nom] && LIEUX[rt.nom].prof > LIEUX.carte.prof;
      el.innerHTML = '<div class="fiche-tete"><a class="remonter" href="' + rt.hash + '" data-kb="retour">' + ico(plus ? 'i-plonger' : 'i-retour') + (plus ? 'Redescendre ' : 'Remonter ') + rt.vers + '</a>' +
        '<span class="sonde">' + ico('i-sonde') + '<span class="vh">Profondeur : </span><span class="sonde__m" data-prof="40">' + fmtProf(40) + '</span></span></div>' +
        '<div class="scene">' +
          lienVoisine(prec, 'precedente') +
          '<div class="specimen' + (manque ? ' specimen--manque' : '') + '"><img src="' + src(c) + '" alt="Carte ' + esc(c.name) + ', n° ' + c.number + '" decoding="async">' +
            '<div class="specimen__lumiere" aria-hidden="true"></div>' + (manque ? '<div class="specimen__manque"><span>manquante</span></div>' : '') + '</div>' +
          lienVoisine(suiv, 'suivante') +
        '</div>' +
        '<article class="cartel" aria-labelledby="nom-carte">' +
          '<p class="cartel__no num">N° ' + c.number + ' <span class="rarete">' + esc(c.rarity) + '</span></p>' +
          '<h1 id="nom-carte">' + esc(c.name) + '</h1>' +
          '<dl>' +
            '<div><dt>Valeur</dt><dd class="gros num">' + eur(c.price) + '</dd></div>' +
            '<div><dt>Exemplaires</dt><dd class="gros num">' + (manque ? '0<small>manquante</small>' : '×' + c.qty + (c.qty > 1 ? '<small>' + eur(c.price * c.qty) + '</small>' : '')) + '</dd>' + (bulles ? '<div class="bulles-qte" aria-hidden="true">' + bulles + '</div>' : '') + '</div>' +
            ligneTirages() +
            '<div class="pleine-largeur"><dt>Illustrateur</dt><dd>' + esc(c.illustrator) + '</dd></div>' +
            '<div class="pleine-largeur"><dt>Arrivée</dt><dd>' + (c.firstAt ? 'premier exemplaire le ' + dateFr(c.firstAt) + (c.lastAt && c.lastAt !== c.firstAt ? ', dernier le ' + dateFr(c.lastAt) : '') : 'pas encore remontée') + '</dd></div>' +
            '<div class="pleine-largeur"><dt>Favoris</dt><dd><div class="listes-fav" role="group" aria-label="Listes de favoris">' +
              K.favorites.map(function (f) { return '<button type="button" data-liste="' + f.id + '" aria-pressed="' + (c.favorites.indexOf(f.id) >= 0) + '" style="--c:' + f.color + '"><i aria-hidden="true"></i>' + esc(f.name) + '</button>'; }).join('') +
            '</div></dd></div>' +
          '</dl>' +
        '</article>' +
        '<div class="actions">' +
          '<button type="button" class="bouton-plein" data-act="ajouter">' + ico('i-plus') + 'Ajouter un exemplaire</button>' +
          '<button type="button" class="bouton-ligne" data-act="favori" aria-pressed="' + fav + '">' + ico(fav ? 'i-favori-plein' : 'i-favori') + 'Favori</button>' +
        '</div>' +
        ((c.qtyTotale || c.qty) ? '<div class="actions"><button type="button" class="bouton-ligne ceder" data-kb="ceder:' + c.index + '" aria-haspopup="dialog">' + ico('i-echanges') + 'Échanger, donner, vendre…</button></div>' : '');
    }
    rendre();
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var y = el.scrollTop;
      if (b.dataset.act === 'ajouter') {
        KB.ajouterExemplaire(c);
        c.qty++; c.lastAt = AUJOURDHUI; if (!c.firstAt) c.firstAt = AUJOURDHUI;
        rendre(); el.scrollTop = y;
        bulle('Un exemplaire de ' + c.name + ' remonte : ×' + c.qty + '.');
      } else if (b.dataset.act === 'favori' || b.dataset.liste) {
        if (!KB.peutFavori(c)) return;
        var id = b.dataset.liste || K.favorites[0].id, f = K.favorites.find(function (x) { return x.id === id; });
        var k = c.favorites.indexOf(id);
        KB.favori(c, id, k < 0);
        if (k >= 0) c.favorites.splice(k, 1); else c.favorites.push(id);
        rendre(); el.scrollTop = y;
        bulle(k >= 0 ? 'Retirée de « ' + f.name + ' ».' : 'Ajoutée à « ' + f.name + ' ».');
      }
    });
    // Le balayage d'une carte à l'autre vient du noyau (data-kb-carte), sur toute la fiche.
    return {
      maj: function (r2) { return r2.param === c.index; },
      sens: function (r2) { return prec && r2.param === prec.index ? -1 : 1; },
      touche: function (e) {
        var vers = e.key === 'ArrowRight' ? suiv : e.key === 'ArrowLeft' ? prec : null;
        if (vers) location.hash = '#/carte/' + vers.index;
        return !!vers;
      }
    };
  }

  /* ════════════════════ Écran : ajout de cartes (le filet) ════════════════════ */
  function ecranAjout(el, r, calque) {
    // Le booster de la série ; dix flotteurs au plus, chacun une part du filet au-delà.
    var MAX = KB.booster.max(), FLOTTEURS = Math.min(10, MAX);
    el.innerHTML = '<div class="ajout-tete"><p class="kicker">En surface · ' + fmtProf(0) + '</p>' +
        '<a class="bouton-rond" href="' + (retourAjout || '#/accueil') + '" aria-label="Fermer la fenêtre d’ajout">' + ico('i-fermer') + '</a></div>' +
      '<div class="titre" style="padding-top:2px"><h1>Ajouter des cartes</h1><p class="sous">Chaque prise remonte en tête du filet.</p></div>' +
      '<div class="saisie">' +
        '<label for="champ">Numéro ou nom</label>' +
        '<div class="saisie__champ" data-kb-champ>' + ico('i-loupe') +
          '<input id="champ" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="' + esc(K.exemple + ', ' + K.exempleIndex) + ' ou un nom" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="sugg">' +
          '<button type="button" class="saisie__camera" data-kb="camera" aria-label="Lire une carte avec la caméra">' + ico('i-camera') + '</button></div>' +
        '<div class="suggestions" id="sugg" role="listbox" aria-label="Suggestions" hidden></div>' +
        '<p class="saisie__aide">Entrée ajoute la suggestion en surbrillance.</p>' +
      '</div>' +
      '<div class="filet-tete"><div><h2>Le filet</h2><p id="nb-lignes"></p></div><div class="ralingue" aria-hidden="true">' + new Array(FLOTTEURS + 1).join('<i></i>') + '</div></div>' +
      '<div class="lot" id="lot"></div>' +
      '<div id="filet-vide"></div>' +
      '<section class="peche" aria-labelledby="peche-t"><h3 id="peche-t">Pêcher une manquante</h3><div class="peche__liste" id="peche"></div></section>';
    calque.innerHTML = '<div class="valider"><p class="valider__txt" id="valider-txt"></p><button type="button" class="bouton-plein" data-act="valider">' + ico('i-filet') + 'Valider le lot</button></div>';

    var champ = $('#champ', el), sugg = $('#sugg', el), lotEl = $('#lot', el), choix = 0, propositions = [];

    function proposer(q) {
      q = q.trim();
      if (!q) return [];
      var m = q.match(/^(\d{1,3})(?:\s*\/\s*[A-Za-z0-9]*)?$/);
      if (m) {
        var n = +m[1], exact = parIndex.get(n), res = exact ? [exact] : [];
        if (q.indexOf('/') < 0) cartes.forEach(function (c) { if (c !== exact && String(c.index).indexOf(m[1]) === 0) res.push(c); });
        return res.slice(0, 6);
      }
      var s = sansAccent(q);
      var debut = [], dedans = [];
      cartes.forEach(function (c) { var nn = sansAccent(c.name); if (nn.indexOf(s) === 0) debut.push(c); else if (nn.indexOf(s) > 0) dedans.push(c); });
      return debut.concat(dedans).slice(0, 6);
    }
    function montrerSugg() {
      propositions = proposer(champ.value);
      choix = 0;
      if (!propositions.length) {
        sugg.hidden = !champ.value.trim();
        sugg.innerHTML = champ.value.trim() ? '<p class="sugg" style="min-height:56px">Aucune carte ne correspond à « ' + esc(champ.value.trim()) + ' ».</p>' : '';
        champ.setAttribute('aria-expanded', String(!sugg.hidden));
        return;
      }
      sugg.innerHTML = propositions.map(function (c, i) {
        var dansLot = etat.lot.find(function (l) { return l.index === c.index; });
        return '<button type="button" class="sugg" role="option" id="sg-' + i + '" data-index="' + c.index + '" aria-selected="' + (i === choix) + '">' +
          '<img src="' + src(c) + '" alt="" decoding="async"><span class="sugg__t"><b>' + esc(c.name) + '</b><small>' + c.number + ' · ' + esc(c.rarity) + '</small></span>' +
          '<span class="sugg__q' + (c.qty ? '' : ' manque') + '">' + (dansLot ? 'filet ×' + dansLot.qty : c.qty ? 'déjà ×' + c.qty : 'manquante') + '</span></button>';
      }).join('');
      sugg.hidden = false;
      champ.setAttribute('aria-expanded', 'true');
      champ.setAttribute('aria-activedescendant', 'sg-0');
    }
    function fermerSugg() { sugg.hidden = true; champ.setAttribute('aria-expanded', 'false'); champ.removeAttribute('aria-activedescendant'); }

    function positions() { var m = {}; $$('.ligne', lotEl).forEach(function (l) { m[l.dataset.index] = l.getBoundingClientRect().top; }); return m; }

    function rendreLot(effet) {
      var avant = positions();
      lotEl.innerHTML = etat.lot.map(function (l, i) {
        var c = parIndex.get(l.index);
        return '<div class="ligne" data-index="' + l.index + '">' +
          '<img src="' + src(c) + '" alt="" decoding="async">' +
          '<div class="ligne__t"><b>' + esc(c.name) + '</b><small>' + c.number + ' · ' + (c.qty ? 'déjà ×' + c.qty : 'nouvelle') + '</small>' +
            (i === 0 && effet ? '<span class="tete-tag">dernière prise</span>' : '') + KB.lot.puce(l) + '</div>' +
          '<div class="pas" role="group" aria-label="Quantité pour ' + esc(c.name) + '">' +
            '<button type="button" data-moins="' + l.index + '" aria-label="Un de moins">' + ico('i-moins') + '</button>' +
            '<output class="num" aria-live="polite">' + l.qty + '</output>' +
            '<button type="button" data-plus="' + l.index + '" aria-label="Un de plus">' + ico('i-plus') + '</button></div></div>';
      }).join('');
      if (effet && !mvtReduit.matches) {
        $$('.ligne', lotEl).forEach(function (l) {
          var i = l.dataset.index, a = avant[i];
          if (+i === effet.index) {
            if (effet.nouvelle) l.classList.add('remonte');
            else {
              var d = a - l.getBoundingClientRect().top;
              l.animate([{ transform: 'translateY(' + d + 'px)' }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.3,1.25,.5,1)' });
              l.classList.add('touche');
            }
          } else if (a !== undefined) {
            var dd = a - l.getBoundingClientRect().top;
            if (dd) l.animate([{ transform: 'translateY(' + dd + 'px)' }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.2,.8,.2,1)' });
          }
        });
      }
      var n = etat.lot.length, ex = etat.lot.reduce(function (s, l) { return s + l.qty; }, 0);
      var charge = KB.booster.charge(etat.lot, 'qty'), pleins = charge ? Math.max(1, Math.round(charge / MAX * FLOTTEURS)) : 0;
      $('#nb-lignes', el).textContent = charge + ' / ' + MAX + ' ' + KB.booster.unite(MAX);
      $$('.ralingue i', el).forEach(function (f, i) { f.classList.toggle('plein', i < pleins); });
      $('#filet-vide', el).innerHTML = n ? '' : '<div class="filet-vide"><svg viewBox="0 0 150 70" aria-hidden="true"><path d="M8 14c45 10 89 10 134 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M16 16 75 62l59-46M38 19l37 30 37-30M28 30c31 8 63 8 94 0M50 46c17 4 33 4 50 0" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity=".6"/><circle cx="8" cy="14" r="6" fill="#FF7A62"/><circle cx="142" cy="14" r="6" fill="#FF7A62"/></svg>' +
        '<b>Le filet est vide</b><p>Tapez un numéro (' + esc(K.exemple + ', ' + K.exempleIndex) + ') ou un nom. La dernière carte saisie remonte toujours en tête.</p></div>';
      $('#valider-txt', calque).innerHTML = n ? '<b class="num">' + pluriel(ex, 'exemplaire', 'exemplaires') + '</b>' + pluriel(n, 'carte', 'cartes') + ' dans le filet' : '<b>Filet vide</b>' + MAX + ' ' + KB.booster.unite(MAX) + ' au plus';
      $('[data-act="valider"]', calque).disabled = !n;
    }

    function rendrePeche() {
      var m = cartes.filter(function (c) { return c.qty === 0; }).slice(0, 14);
      $('#peche', el).innerHTML = m.map(function (c) {
        return '<button type="button" class="peche__carte" data-prise="' + c.index + '" aria-label="Ajouter ' + esc(c.name) + ', n° ' + pad3(c.index) + '">' +
          '<span class="i"><img src="' + src(c) + '" alt="" loading="lazy" decoding="async"></span><b>' + pad3(c.index) + '</b><small>' + esc(c.name) + '</small></button>';
      }).join('');
    }

    function prendre(index) {
      var k = etat.lot.findIndex(function (l) { return l.index === index; }), c = parIndex.get(index);
      if (!KB.booster.accepte(etat.lot, 'qty', k < 0)) { bulle(KB.booster.refus()); return false; }
      if (k >= 0) {
        var l = etat.lot.splice(k, 1)[0]; l.qty++; etat.lot.unshift(l);
        rendreLot({ index: index, nouvelle: false });
      } else {
        etat.lot.unshift({ index: index, qty: 1 });
        rendreLot({ index: index, nouvelle: true });
      }
      KB.effet('ajout');
      bulle(c.name + ' remonte en tête du filet.');
    }

    champ.addEventListener('input', montrerSugg);
    champ.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!propositions.length) return;
        e.preventDefault();
        choix = (choix + (e.key === 'ArrowDown' ? 1 : -1) + propositions.length) % propositions.length;
        $$('.sugg', sugg).forEach(function (s, i) { s.setAttribute('aria-selected', String(i === choix)); });
        champ.setAttribute('aria-activedescendant', 'sg-' + choix);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (!propositions.length) propositions = proposer(champ.value);
        if (propositions[choix]) { prendre(propositions[choix].index); champ.value = ''; fermerSugg(); }
      } else if (e.key === 'Escape') { fermerSugg(); }
    });
    champ.addEventListener('blur', function () { setTimeout(fermerSugg, 180); });
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.index) { prendre(+b.dataset.index); champ.value = ''; fermerSugg(); champ.focus({ preventScroll: true }); }
      else if (b.dataset.prise) prendre(+b.dataset.prise);
      else if (b.dataset.plus || b.dataset.moins) {
        var idx = +(b.dataset.plus || b.dataset.moins), l = etat.lot.find(function (x) { return x.index === idx; });
        if (!l) return;
        if (b.dataset.plus && !KB.booster.accepte(etat.lot, 'qty', false)) { bulle(KB.booster.refus()); return; }
        l.qty += b.dataset.plus ? 1 : -1;
        if (l.qty <= 0) {
          var ligne = b.closest('.ligne');
          etat.lot = etat.lot.filter(function (x) { return x !== l; });
          if (!mvtReduit.matches) ligne.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateX(40px)' }], { duration: 220 }).onfinish = function () { rendreLot(null); };
          else rendreLot(null);
        } else {
          $('output', b.closest('.ligne')).textContent = l.qty;
          rendreLot(null);
        }
      }
    });
    calque.addEventListener('click', function (e) {
      if (e.target.closest('[data-act="valider"]')) validerLot();
    });
    function validerLot() {
      if (!etat.lot.length) return;
      var n = etat.lot.length, ex = 0;
      KB.ajouterLot(etat.lot);
      etat.lot.forEach(function (l) { var c = parIndex.get(l.index); c.qty += l.qty; ex += l.qty; c.lastAt = AUJOURDHUI; if (!c.firstAt) c.firstAt = AUJOURDHUI; });
      var lignes = $$('.ligne', lotEl);
      etat.lot = [];
      var fin = function () { rendreLot(null); rendrePeche(); };
      if (!mvtReduit.matches && lignes.length) {
        lignes.forEach(function (l, i) { l.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-120px) scale(.9)', opacity: 0 }], { duration: 520, delay: i * 50, easing: 'cubic-bezier(.5,0,.7,.4)', fill: 'forwards' }); });
        setTimeout(fin, 520 + lignes.length * 50);
      } else fin();
      bulle('Lot validé : ' + pluriel(n, 'carte', 'cartes') + ', ' + pluriel(ex, 'exemplaire', 'exemplaires') + ' remontés.');
    }

    // La caméra remplit le même filet que le clavier.
    var rappels = {
      ajouter: function (c) {
        if (!KB.booster.accepte(etat.lot, 'qty', !etat.lot.some(function (l) { return l.index === c.index; }))) return 'plein';
        prendre(c.index);
      },
      retirer: function (c) {
        var l = etat.lot.find(function (x) { return x.index === c.index; });
        if (!l) return;
        l.qty -= 1;
        if (l.qty <= 0) etat.lot = etat.lot.filter(function (x) { return x !== l; });
        rendreLot(null);
      },
      ligne: function (c) { return etat.lot.find(function (l) { return l.index === c.index; }); },
      valider: validerLot
    };
    KB.lecteur.brancher(rappels);

    rendreLot(null);
    rendrePeche();
    return {
      detruire: function () {
        document.body.classList.remove('sans-maree');
        if (KB.lecteur.rappels() === rappels) { KB.lecteur.fermer(); KB.lecteur.brancher(null); }
      }
    };
  }

  /* ════════════════════ Routeur ════════════════════ */
  var ECRANS = { accueil: ecranAccueil, series: ecranBibliotheque, classeurs: ecranBibliotheque, classeur: ecranClasseur, cartes: ecranCartes, carte: ecranCarte, ajout: ecranAjout };
  var main = $('#ecran'), courant = null, retourAjout = null;

  function lireHash() {
    var m = (location.hash || '').match(/^#\/([a-z]+)(?:\/(\d+))?\/?(?:\?(.*))?$/);
    if (!m || !ECRANS[m[1]]) return null;
    var nom = m[1], param = m[2] ? +m[2] : null;
    if ((nom === 'classeur' || nom === 'carte') && !param) param = 1;
    if (nom === 'classeur') param = clamp(param, 1, nbPages());
    if (nom === 'carte') param = clamp(param, 1, cartes.length);
    return { nom: nom, param: param, q: new URLSearchParams(m[3] || '') };
  }
  function adresse(r) {
    var q = r.q.toString();
    return '#/' + r.nom + (r.param ? '/' + r.param : '') + (q ? '?' + q : '');
  }
  function remplacerAdresse(h) { history.replaceState(null, '', h); etat.route = lireHash(); }
  function ecrireQuery(cle, actif) {
    var r = lireHash(); if (!r) return;
    if (actif) r.q.set(cle, '1'); else r.q.delete(cle);
    remplacerAdresse(adresse(r));
  }

  function rendre() {
    var r = lireHash();
    if (!r) { history.replaceState(null, '', '#/accueil'); r = lireHash(); }
    var prec = etat.route;
    etat.route = r;
    if (r.nom === 'ajout' && prec && prec.nom !== 'ajout') retourAjout = adresse({ nom: prec.nom, param: prec.param, q: new URLSearchParams() });

    if (courant && courant.nom === r.nom && courant.api.maj && courant.api.maj(r)) {
      /* même écran : mis à jour sur place */
    } else {
      changerEcran(r);
    }
    ouvrirMaree(r.q.get('menu') === '1', { maj: false });
    majMaree();
  }

  /** Dresse un écran et son calque, et en fait l'écran courant ; il se démonte par `demonter`. */
  function monter(r) {
    document.body.dataset.zone = LIEUX[r.nom].zone;
    document.body.classList.toggle('sans-maree', r.nom === 'ajout');
    var el = document.createElement('section');
    el.className = 'ecran ecran--' + r.nom;
    el.setAttribute('aria-label', r.nom === 'accueil' ? 'Tableau de bord' : r.nom === 'series' ? 'Mes séries' : r.nom === 'classeurs' ? 'Mes classeurs' : r.nom === 'cartes' ? 'Mes cartes' : r.nom === 'classeur' ? 'Classeur' : r.nom === 'ajout' ? 'Ajouter des cartes' : 'Fiche de la carte');
    var calque = document.createElement('div');
    calque.className = 'calque';
    main.appendChild(el);
    document.body.appendChild(calque);
    courant = { nom: r.nom, el: el, calque: calque, api: ECRANS[r.nom](el, r, calque) || {} };
  }
  function demonter(e) {
    if (e.api.detruire) e.api.detruire();
    e.calque.remove();
  }

  function changerEcran(r) {
    var ancien = courant, sens = ancien && ancien.api.sens ? ancien.api.sens(r) : 1;
    if (ancien) demonter(ancien);
    monter(r);
    var el = courant.el;
    if (ancien && mvtReduit.matches) ancien.el.remove();
    else if (ancien) {
      var pa = LIEUX[ancien.nom].prof, pn = LIEUX[r.nom].prof;
      var mouv = pn > pa ? 'bas' : pn < pa ? 'haut' : 'cote';
      ancien.el.style.setProperty('--sens', sens); el.style.setProperty('--sens', sens);
      ancien.el.classList.add(mouv === 'bas' ? 'sort-haut' : mouv === 'haut' ? 'sort-bas' : 'sort-cote');
      el.classList.add(mouv === 'bas' ? 'entre-bas' : mouv === 'haut' ? 'entre-haut' : 'entre-cote');
      ancien.el.setAttribute('aria-hidden', 'true'); ancien.el.inert = true;
      setTimeout(function () { ancien.el.remove(); }, 460);
      el.addEventListener('animationend', function fin(ev) { if (ev.target === el) { el.classList.remove('entre-bas', 'entre-haut', 'entre-cote'); el.removeEventListener('animationend', fin); } });
      if (mouv !== 'cote') bullesPlongee(mouv === 'bas');
      animerSonde(el, pa, pn);
    }
    var h = $('h1', el);
    document.title = (h ? h.textContent + ' · ' : '') + 'Kibôtos · Le grand large';
  }

  /* Un objectif ou un tirage a changé : le même écran, redessiné à sa place, sans entrée d'historique. */
  objectifs.quandChange(function (info) {
    if (!courant) return;
    var ancien = courant, haut = ancien.el.scrollTop;
    if (ancien.nom === 'classeur') remplacerAdresse('#/classeur/' + info.page);
    demonter(ancien);
    ancien.el.remove();
    monter(etat.route);
    courant.el.scrollTop = haut;
  });
  KB.bibliotheque.quandChange(function () { if (courant && courant.api.ranger) courant.api.ranger(); });

  /* ───────── Clavier ───────── */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (mareeOuverte) { ouvrirMaree(false, { focus: true }); return; }
      if (courant && courant.api.echap && courant.api.echap()) return;
      return;
    }
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (mareeOuverte || e.altKey || e.ctrlKey || e.metaKey) return;
    if (courant && courant.api.touche && courant.api.touche(e)) e.preventDefault();
  });

  /* ───────── Démarrage ───────── */
  texturerCaustiques();
  peuplerMer();
  dessinerVagues();
  construireMaree();
  geste();
  haute.inert = true;
  poignee.addEventListener('click', function () { if (basse.dataset.glisse) return; ouvrirMaree(!mareeOuverte, { focus: true }); });
  nav.addEventListener('click', function (e) {
    var a = e.target.closest('[data-action="maree-basse"]');
    if (a) { ouvrirMaree(false, { focus: a.tagName === 'BUTTON' }); return; }
    var l = e.target.closest('[data-large]');
    if (l) { ouvrirMaree(false); grandLarge(l.dataset.large); return; }
    var lien = e.target.closest('a[href^="#/"]');
    if (lien && mareeOuverte) {
      var vers = lien.getAttribute('href');
      if (location.hash.split('?')[0] === vers) { e.preventDefault(); ouvrirMaree(false); }
      else { mareeOuverte = false; nav.classList.remove('haute'); haute.inert = true; poignee.setAttribute('aria-expanded', 'false'); mareeTimer = setTimeout(function () { if (!mareeOuverte) haute.hidden = true; }, 720); }
    }
  });
  /* Les entrées du grand large : le catalogue et les Réglages, tenus par le noyau. */
  function grandLarge(cle) { KB.aller(cle); }

  window.addEventListener('hashchange', rendre);
  document.body.classList.add('sans-transition');
  rendre();
  requestAnimationFrame(function () { requestAnimationFrame(function () { document.body.classList.remove('sans-transition'); }); });
})();
