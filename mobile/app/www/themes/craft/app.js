/* Kibôtos · Craft — thème de l'application mobile.
   L'écran répond tout de suite ; ajouts, favoris et lots partent au serveur par window.KB. */
(function () {
  'use strict';

  var K = window.KIBOTOS;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // Les cartes du noyau, sans copie : KB.objectifs compte dessus, un ajout y paraît aussitôt.
  var cards = K.cards;
  cards.forEach(function (c) { c.seq = 0; });
  var byIndex = new Map(cards.map(function (c) { return [c.index, c]; }));
  var SERIE = K.series.find(function (s) { return s.id === K.currentSeriesId; }) || K.series[0];
  var COLS = SERIE.binder.cols, ROWS = SERIE.binder.rows;
  var TODAY = K.today;
  var FAV1 = K.favorites[0];
  var seq = 0;
  var reduit = function () { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; };

  var state = {
    page: 1, marquer: true, noms: true,
    vue: 'toutes', tri: 'numero', sens: 'asc', fav: null, q: '',
    lot: [], derniere: null, anime: null
  };
  try { document.documentElement.dataset.main = localStorage.getItem('kibotos-craft-main') || 'droite'; } catch (e) { /* stockage indisponible */ }

  /* ---------- Outils ---------- */
  var nf2 = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var nf0 = new Intl.NumberFormat('fr-FR');
  function eur(n) { return nf2.format(n) + ' €'; }
  function int(n) { return nf0.format(n); }
  function pad3(n) { return String(n).padStart(3, '0'); }
  function pct(n) { return Math.floor(n) + ' %'; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function ico(n, cls) { return '<svg class="ico ' + (cls || '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
  function src(c) { return K.imageBase + c.image; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function pluriel(n, un, plusieurs) { return n + ' ' + (n > 1 ? plusieurs : un); }
  var MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  var JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
  function dateFr(iso, an) {
    if (!iso) return '—';
    var p = iso.split('-').map(Number);
    return p[2] + ' ' + MOIS[p[1] - 1] + (an ? ' ' + p[0] : '');
  }
  function pastel(hex, k) {
    k = k == null ? 0.52 : k;
    var h = hex.replace('#', ''), base = [255, 250, 240];
    var c = [0, 2, 4].map(function (i, j) { return Math.round(parseInt(h.substr(i, 2), 16) * (1 - k) + base[j] * k); });
    return 'rgb(' + c.join(',') + ')';
  }
  function hasard(i) { var x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); }

  function totaux() {
    var t = { catalogue: cards.length, distinct: 0, qty: 0, singles: 0, dupCards: 0, dupCopies: 0, value: 0, catValue: 0 };
    cards.forEach(function (c) {
      t.catValue += c.price;
      if (c.qty > 0) {
        t.distinct++; t.qty += c.qty; t.value += c.price * c.qty;
        if (c.qty === 1) t.singles++; else { t.dupCards++; t.dupCopies += c.qty; }
      }
    });
    t.extra = t.qty - t.distinct;
    return t;
  }

  /* ---------- L'objectif poursuivi : ses cartes, ses pages, ce qui reste à trouver ---------- */
  var aTrouver = KB.objectifs.aTrouver;
  function nbPages() { return KB.classeur.pages(); }
  function pageCards(p) { return KB.classeur.cartes(p); }
  function pageInfo(p) {
    var e = KB.classeur.etat(p);
    return { page: p, owned: e.garnies, slots: e.cartes.length, cards: e.cartes, status: e.statut };
  }
  function prochaineManquante() {
    for (var k = 1, n = nbPages(); k <= n; k++) {
      var p = ((state.page - 1 + k) % n) + 1;
      var m = pageCards(p).filter(aTrouver)[0];
      if (m) return { page: p, carte: m };
    }
    return null;
  }
  /** L'objectif sur un mètre ruban, tiré jusqu'à son pourcentage ; rien si la série n'en a pas. */
  function rubanObjectif(avecPct) {
    if (!KB.objectifs.liste().length) return '';
    var a = KB.objectifs.actif();
    return '<button class="objectif" type="button" data-kb="objectifs" aria-haspopup="dialog" aria-label="Objectif : ' + esc(a.nom) + ', ' + pct(a.pct) + '. En changer">' +
      '<span class="objectif-ruban" style="--p:' + Math.floor(a.pct) + '%">' + esc(a.nom) + (avecPct ? ' · ' + pct(a.pct) : '') + '<i class="metre"></i></span></button>';
  }
  /** « Tampon (Professor Program) » : la parenthèse ne tient pas sur une pochette. */
  function tirageCourt(nom) { return nom.split(' (')[0]; }
  /** La languette d'une carte qu'on a, mais pas dans tous les tirages que l'objectif demande. */
  function languette(c) {
    var m = KB.objectifs.manque(c);
    return m.length ? '<span class="languette" data-kb-manque="' + c.index + '">+ ' + (m.length > 1 ? m.length + ' tirages' : esc(tirageCourt(m[0]))) + '</span>' : '';
  }
  function ditManque(c) {
    var m = KB.objectifs.manque(c);
    return m.length ? ', il manque : ' + esc(m.join(', ')) : '';
  }

  var billetMinuteur;
  function billet(txt) {
    var b = $('#billet');
    b.textContent = txt;
    b.classList.add('vu');
    clearTimeout(billetMinuteur);
    billetMinuteur = setTimeout(function () { b.classList.remove('vu'); }, 2600);
  }
  function verrou(on) { document.body.style.overflow = on ? 'hidden' : ''; }

  /* ---------- Adresses ---------- */
  var ROUTES = ['accueil', 'series', 'classeurs', 'classeur', 'cartes', 'carte', 'ajout'];
  var TITRES = { accueil: 'Accueil', series: 'Mes séries', classeurs: 'Mes classeurs', classeur: 'Classeur', cartes: 'Mes cartes', carte: 'Fiche carte', ajout: 'Ajouter des cartes' };
  function lire() {
    var h = location.hash.replace(/^#\/?/, '');
    var i = h.indexOf('?');
    var chemin = i < 0 ? h : h.slice(0, i), qs = i < 0 ? '' : h.slice(i + 1);
    var parts = chemin.split('/');
    var nom = parts[0], arg = parts[1];
    if (ROUTES.indexOf(nom) < 0) return null;
    var r = { nom: nom, q: new URLSearchParams(qs) };
    if (nom === 'classeur') { var n = parseInt(arg, 10); r.page = clamp(isNaN(n) ? state.page : n, 1, nbPages()); }
    if (nom === 'carte') { var c = parseInt(arg, 10); if (!byIndex.has(c)) return null; r.carte = c; }
    return r;
  }
  function base() { return location.hash.split('?')[0]; }
  function poserQuery(cle, on) {
    var h = location.hash, i = h.indexOf('?');
    var q = new URLSearchParams(i < 0 ? '' : h.slice(i + 1));
    if (on) q.set(cle, '1'); else q.delete(cle);
    var s = q.toString();
    history.replaceState(null, '', base() + (s ? '?' + s : ''));
    var r = lire();
    if (r) synchroniser(r, true);
  }

  var vueCle = null, vueNom = null, ajoutDirect = false;
  function routeur() {
    var r = lire();
    if (!r) { location.replace('#/accueil'); return; }
    if (r.nom === 'ajout') {
      if (!vueCle) { ajoutDirect = true; afficherVue({ nom: 'accueil', q: new URLSearchParams() }, false); }
      Ajout.ouvrir();
      synchroniser(r);
      return;
    }
    Ajout.fermer();
    var cle = r.nom === 'classeur' ? 'classeur' : r.nom + '/' + (r.carte || '');
    if (cle !== vueCle) afficherVue(r, vueCle !== null);
    else if (r.nom === 'classeur' && r.page !== state.page) Classeur.tourner(r.page);
    synchroniser(r);
  }

  var VUES = {};
  function afficherVue(r, anime) {
    vueCle = r.nom === 'classeur' ? 'classeur' : r.nom + '/' + (r.carte || '');
    vueNom = r.nom;
    if (r.nom === 'classeur') state.page = r.page;
    var vue = $('#vue');
    vue.innerHTML = VUES[r.nom].html(r);
    if (VUES[r.nom].apres) VUES[r.nom].apres(r);
    window.scrollTo(0, 0);
    document.title = TITRES[r.nom] + ' · Kibôtos — l’atelier papier';
    syncOnglets();
    if (anime && !reduit()) {
      feuilleter();
      vue.classList.remove('arrive'); void vue.offsetWidth; vue.classList.add('arrive');
    }
  }
  function rafraichir() {
    if (!vueNom) return;
    var y = window.scrollY, r = lire() || { nom: vueNom, q: new URLSearchParams() };
    if (r.nom === 'ajout') r = { nom: vueNom, q: new URLSearchParams(), page: state.page, carte: +(vueCle.split('/')[1] || 0) };
    afficherVue(r, false);
    window.scrollTo(0, y);
  }
  function feuilleter() {
    var f = $('#feuilletage');
    f.classList.remove('joue'); void f.offsetWidth; f.classList.add('joue');
    setTimeout(function () { f.classList.remove('joue'); }, 720);
  }
  function syncOnglets() {
    $$('.onglet[data-sec]').forEach(function (o) {
      // Le classeur ouvert appartient à l'onglet « Classeurs ».
      var ici = vueNom === 'classeur' ? 'classeurs' : vueNom;
      if (o.dataset.sec === ici) o.setAttribute('aria-current', 'page'); else o.removeAttribute('aria-current');
    });
  }
  function synchroniser(r, parApp) {
    if (r.q.get('menu') === '1') Sommaire.ouvrir(parApp); else Sommaire.fermer();
    var feuille = r.nom === 'classeur' && r.q.get('reglages') === '1' ? 'reglages' : r.nom === 'cartes' && r.q.get('filtres') === '1' ? 'filtres' : null;
    Feuille.montrer(feuille, parApp);
  }

  /* ---------- Accueil ---------- */
  /** Le classeur que montre l'accueil, et le moyen d'en changer (noyau : data-kb="choisir-classeur"). */
  function choixClasseur() {
    var ici = K.mesClasseurs.find(function (x) { return x.courant; }) || K.mesClasseurs[0];
    return '<button class="classeur-affiche carte-papier" type="button" data-kb="choisir-classeur" aria-haspopup="dialog">' +
      '<span class="ca-dos" aria-hidden="true" style="background:' + ici.fond + ';color:' + ici.couverture.ink + '">' + esc(SERIE.code) + '</span>' +
      '<span class="ca-txt"><small class="main">classeur affiché' + (SERIE.accueil === K.niveau ? ' · celui de l’accueil' : '') + '</small><b>' + esc(K.niveauTitre) + '</b></span>' +
      '<span class="ca-go">Changer' + ico('suiv') + '</span></button>';
  }

  VUES.accueil = {
    html: function () {
      var t = totaux(), but = KB.objectifs.actif(), ruban = rubanObjectif(false);
      var possedees = cards.filter(function (c) { return c.qty > 0; });
      var chere = possedees.slice().sort(function (a, b) { return b.price - a.price || a.index - b.index; })[0];
      var repetee = possedees.slice().sort(function (a, b) { return b.qty - a.qty || a.index - b.index; })[0];
      var derniere = possedees.slice().sort(function (a, b) { return (b.lastAt || '').localeCompare(a.lastAt || '') || b.seq - a.seq || b.index - a.index; })[0];
      var d = new Date(TODAY + 'T12:00:00');
      // Groupé par tranches au-delà de 8 exemplaires (KB.repartition) : une ligne par quantité
      // faisait 285 lignes pour une carte détenue 285 fois.
      var tranches = KB.repartition(possedees);
      var hmax = Math.max.apply(null, [1].concat(tranches.map(function (x) { return x.n; })));
      var barres = '';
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
    var liste = KB.objectifs.cartes(), cols = 18, s = 16, n = liste.length, rows = Math.ceil(n / cols);
    var w = cols * s, h = rows * s, m = 3.4, fils = [], reflets = [], croix = 0, demis = 0;
    liste.forEach(function (c, i) {
      if (!c.qty) return;
      var x = (i % cols) * s, y = Math.floor(i / cols) * s, j = (hasard(i) - 0.5) * 0.9, k = (hasard(i + 99) - 0.5) * 0.9;
      var demi = aTrouver(c);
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

  /* ---------- Mes séries et Mes classeurs : l'étagère de l'atelier ---------- */
  // « Mes séries » : un carnet par série ; « Mes classeurs » : un par fois, chacun à sa couverture.
  // Un carnet a deux faces, le dos et la couverture : styles.css l'écarte, le penche et le tourne d'après
  // --d et --a, que KB.rayon écrit pendant le geste. Rien ici ne bouge un carnet.
  var Etagere = {
    quoi: 'classeurs', rayon: null, liste: [], carnets: {},
    html: function (quoi) {
      var B = KB.bibliotheque, series = quoi === 'series', n = (series ? K.mesSeries : K.mesClasseurs).length, plusieurs = n > 1;
      // Sans ligne de filtres, un filtre resté posé cacherait le seul carnet.
      if (!plusieurs) B.regler({ filtre: 'tous', q: '' }, quoi);
      this.quoi = quoi; this.carnets = {};
      var q = B.etat().q;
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
      var self = this;
      this.rayon = KB.rayon($('#rayon'), { memoire: this.quoi, centre: function (cle, livre) { self.presenter(cle, livre); } });
      this.ranger(false);
    },
    /** Le carnet du centre reçoit les trois gestes, et le seul arrêt du clavier dans le rayon. */
    presenter: function (cle, livre) {
      var c = this.liste.filter(function (x) { return x.cle === cle; })[0], n = c.id + ':' + (c.niveau || 1);
      var b = $('#etGestes').children, nom = c.titre + (c.sous ? ', ' + c.sous : '');
      b[0].setAttribute('data-kb', livre.dataset.kb); b[0].setAttribute('aria-label', 'Ouvrir ' + nom);
      b[1].setAttribute('data-kb', 'couverture:' + n); b[1].setAttribute('aria-label', 'Couverture de ' + nom);
      b[2].setAttribute('data-kb', 'favori:' + cle); b[2].setAttribute('aria-label', 'Favori : ' + nom); b[2].setAttribute('aria-pressed', c.favori);
      var avant = $('.livre[tabindex="0"]'), auClavier = avant && avant === document.activeElement;
      if (avant) avant.tabIndex = -1;
      livre.tabIndex = 0;
      // Aux flèches, Entrée doit ouvrir le carnet qu'on voit de face, pas celui d'où l'on vient.
      if (auClavier) livre.focus({ preventScroll: true });
    },
    /** Pose les carnets dans l'ordre : ceux qui restent glissent à leur place, les autres descendent sur la planche. */
    ranger: function (anime, versLeDebut) {
      var r = $('#rayon'), self = this, places = {};
      if (anime) $$('.livre', r).forEach(function (l) { places[l.dataset.kbLivre] = l.getBoundingClientRect().left; });
      this.liste = KB.bibliotheque.liste(this.quoi);
      r.textContent = '';
      this.liste.forEach(function (c) { r.appendChild(self.carnets[c.cle] || (self.carnets[c.cle] = carnet(c))); });
      this.rayon.maj();
      if (versLeDebut && this.liste.length) this.rayon.aller(this.liste[0].cle, 'auto');
      $('#etagere').classList.toggle('est-vide', !this.liste.length);
      $('#etVide').textContent = this.liste.length ? '' : KB.bibliotheque.vide(this.quoi);
      var tri = $('[data-biblio-tri]');
      if (tri) tri.innerHTML = '<span>' + ico('trier') + 'Tri : ' + KB.bibliotheque.tris().filter(function (t) { return t.actif; })[0].nom + '</span>';
      if (!anime || reduit()) return;
      $$('.livre', r).forEach(function (l) {
        var x = l.getBoundingClientRect().left, d = places[l.dataset.kbLivre];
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
      var t = KB.bibliotheque.tris(), i = t.findIndex(function (x) { return x.actif; });
      KB.bibliotheque.regler({ tri: t[(i + 1) % t.length].cle }, this.quoi);
      this.ranger(true, true);
    },
    majFiltres: function () {
      KB.bibliotheque.filtres(this.quoi).forEach(function (f) {
        var b = $('[data-biblio-filtre="' + f.cle + '"]');
        if (b) { b.setAttribute('aria-pressed', f.actif); b.lastChild.textContent = f.n; }
      });
    },
    chercher: function (ouvert) {
      var b = $('[data-biblio-chercher]'), champ = $('#champEtagere');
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
    var v = c.voir, g = c.cle.split('').reduce(function (h, x) { return (h * 31 + x.charCodeAt(0)) % 9973; }, 7);
    var fois = c.fois ? '<span class="fois">' + c.fois + '</span>' : '', signet = c.courant ? '<i class="signet"></i>' : '';
    var coeur = c.favori ? ico('coeur', 'feutre') : '', p = '<b class="chiffre">' + pct(c.pct) + '</b>';
    var code = [v.code ? esc(c.code) : '', v.valeur ? KB.eur(c.valueEur || 0) : ''].filter(Boolean).join(' · ');
    var b = document.createElement('button');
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

  /* ---------- Classeur ---------- */
  var Classeur = {
    anim: null, t: 0, dim: { W: 1, H: 1 }, stopClic: false,
    els: function () {
      var a = $('#album');
      return a ? { album: a, dessus: $('#fDessus'), sous: $('#fSous'), rabat: $('#rabat'), rabatOmbre: $('#rabatOmbre'), ombre: $('#ombrePli') } : null;
    },
    html: function () {
      return '' +
        '<header class="tete tete--classeur">' +
          '<div><h1 class="titre">' + esc(SERIE.name) + '</h1>' +
          '<p class="sous"><span class="etiq">' + esc(SERIE.code) + ' · série ' + esc(SERIE.setNumber || SERIE.code) + '</span>' + (rubanObjectif(true) || '<span class="main">classeur ' + ROWS + ' × ' + COLS + '</span>') + '</p></div>' +
          '<span class="tete-actions"><button class="btn btn-reglages carre" type="button" data-kb="livre" aria-label="Grand classeur : deux pages, téléphone couché">' + ico('couche') + '</button><button class="btn btn-reglages carre" type="button" data-kb="reglages-classeur" aria-haspopup="dialog" aria-label="Ce classeur : couverture, format, pochettes vides">' + ico('palette') + '</button>' +
          '<button class="btn btn-reglages" type="button" data-action="reglages" aria-label="Les pages du classeur">' + ico('reglages') + '<span>Pages</span></button></span>' +
        '</header>' +
        '<div class="album-cadre" style="--ratio:' + (COLS * 63 / (ROWS * 88)).toFixed(3) + '"><div class="album" id="album">' +
          '<div class="feuille feuille--sous" id="fSous" aria-hidden="true"></div>' +
          '<div class="ombre-pli" id="ombrePli"></div>' +
          '<div class="feuille feuille--dessus" id="fDessus">' + this.page(state.page) + '</div>' +
          '<div class="rabat-ombre" id="rabatOmbre"><div class="rabat" id="rabat"></div></div>' +
        '</div></div>' +
        '<nav class="pager" aria-label="Pages du classeur">' +
          '<button class="btn" type="button" data-action="prec" aria-label="Page précédente">' + ico('prec') + '</button>' +
          '<p class="pager-txt" id="pagerTxt" aria-live="polite"></p>' +
          '<button class="btn" type="button" data-action="suiv" aria-label="Page suivante">' + ico('suiv') + '</button>' +
        '</nav>' +
        '<div class="points-pages" id="pointsPages" aria-hidden="true"></div>' +
        '<div class="classeur-pied"><p class="main">Tirez le coin du doigt : la page se courbe.</p>' +
          '<button class="btn" type="button" data-action="prochaine" id="btnProchaine">' + ico('manquante') + '<span>Prochaine manquante <small id="prochaineTxt"></small></span></button></div>';
    },
    apres: function () { this.majPager(); this.brancher(); this.frapper(); },
    page: function (n) {
      var plage = KB.classeur.plage(n), cells = [];
      KB.classeur.pochettes(n).forEach(function (c, i) {
        if (!c) { cells.push('<span class="poch poch--hors" aria-hidden="true"' + KB.classeur.poche(n, i) + '></span>'); return; }
        if (c.qty > 0) {
          cells.push('<a class="poch poch--pleine" href="#/carte/' + c.index + '" aria-label="' + esc(c.name) + ', n° ' + c.index + (c.qty > 1 ? ', ' + c.qty + ' exemplaires' : '') + ditManque(c) + '" draggable="false">' +
            '<span class="poch-img"><img src="' + src(c) + '" alt="" draggable="false"><i class="coins"></i></span>' +
            languette(c) + (c.qty > 1 ? '<span class="pastille">×' + c.qty + '</span>' : '') + KB.classeur.marque(c) + '</a>');
        } else {
          cells.push('<a class="poch poch--vide" href="#/carte/' + c.index + '"' + KB.classeur.poche(n, i) + ' aria-label="Pochette vide : n° ' + c.index + ', ' + esc(c.name) + '" draggable="false">' +
            '<span class="num">n° ' + c.index + '</span>' + (state.noms ? '<span class="nom">' + esc(c.name) + '</span>' : '') + KB.classeur.marque(c) + '</a>');
        }
      });
      return '<div class="feuille-tete"><span class="main">' + KB.classeur.etiquette(n).toLowerCase() + '</span><span class="typo">' +
        (plage ? 'n° ' + plage.de + ' à ' + plage.a : 'page vide') + '</span></div>' +
        '<div class="pochettes" data-cols="' + KB.classeur.colonnes() + '" style="grid-template-columns:repeat(' + COLS + ',minmax(0,1fr))">' + cells.join('') + '</div>';
    },
    majPager: function () {
      var t = $('#pagerTxt'), n = nbPages(); if (!t) return;
      t.innerHTML = KB.classeur.repere(state.page);
      var pts = '';
      for (var p = 1; p <= n; p++) pts += '<i class="' + (p === state.page ? 'ici' : pageInfo(p).status === 'complete' ? 'c' : '') + '"></i>';
      $('#pointsPages').innerHTML = pts;
      $('[data-action="prec"]').disabled = state.page <= 1;
      $('[data-action="suiv"]').disabled = state.page >= n;
      var pr = prochaineManquante(), pt = $('#prochaineTxt');
      if (pt) { pt.textContent = pr ? '· p. ' + pr.page : ''; $('#btnProchaine').disabled = !pr; }
    },
    frapper: function () {
      var E = this.els(); if (!E) return;
      var old = E.dessus.querySelector('.tampon'); if (old) old.remove();
      if (state.marquer && pageInfo(state.page).status === 'complete') {
        E.dessus.insertAdjacentHTML('beforeend', '<div class="tampon' + (reduit() ? '' : ' frappe') + '" role="img" aria-label="Page complète">COMPLÈTE<small>' + TODAY.split('-').reverse().join(' · ') + '</small></div>');
      }
    },
    mesurer: function () { var a = $('#album'); this.dim = { W: a.offsetWidth, H: a.offsetHeight }; },
    validerPage: function (p) {
      state.page = p;
      var reg = Feuille.actuelle === 'reglages';
      history.replaceState(null, '', '#/classeur/' + p + (reg ? '?reglages=1' : ''));
      this.majPager(); syncOnglets();
      if (reg) Feuille.rendre();
    },
    tourner: function (cible) {
      cible = clamp(cible, 1, nbPages());
      this.finir();
      if (cible === state.page) return;
      var E = this.els(), avant = state.page, self = this;
      this.validerPage(cible);
      KB.effet('page');
      if (!E) return;
      if (reduit()) { E.dessus.innerHTML = this.page(cible); this.frapper(); return; }
      this.mesurer();
      if (cible > avant) {
        E.sous.innerHTML = this.page(cible);
        this.appliquer(0);
        this.jouer(1, function () { E.dessus.innerHTML = self.page(cible); self.nettoyer(); self.frapper(); });
      } else {
        E.sous.innerHTML = E.dessus.innerHTML;
        E.dessus.innerHTML = this.page(cible);
        this.appliquer(1);
        this.jouer(0, function () { self.nettoyer(); self.frapper(); });
      }
    },
    nettoyer: function () {
      var E = this.els(); if (!E) return;
      E.dessus.style.clipPath = '';
      E.rabatOmbre.style.display = 'none'; E.ombre.style.display = 'none';
      E.sous.innerHTML = ''; this.t = 0;
      E.album.classList.remove('tourne');
    },
    finir: function () {
      if (!this.anim) return;
      cancelAnimationFrame(this.anim.id);
      var fin = this.anim.fin; this.anim = null; fin();
    },
    jouer: function (vers, fin) {
      var E = this.els(), de = this.t, self = this;
      var duree = 700 * Math.max(0.4, Math.abs(vers - de)), t0 = performance.now();
      E.album.classList.add('tourne');
      function pas(now) {
        var k = Math.min(1, (now - t0) / duree);
        var e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        self.appliquer(de + (vers - de) * e);
        if (k < 1) self.anim.id = requestAnimationFrame(pas);
        else { self.anim = null; fin(); }
      }
      this.anim = { id: requestAnimationFrame(pas), fin: function () { self.appliquer(vers); fin(); } };
    },
    /* La page qui se courbe : le coin bas-droit est tiré vers le point P ; la pliure est la
       médiatrice de [C, P] ; la partie arrachée se replie en miroir (le rabat, dos du papier). */
    appliquer: function (t) {
      var E = this.els(); if (!E) return;
      this.t = t;
      var W = this.dim.W, H = this.dim.H;
      if (t <= 0.002) { E.dessus.style.clipPath = ''; E.rabatOmbre.style.display = 'none'; E.ombre.style.display = 'none'; return; }
      if (t >= 0.998) { E.dessus.style.clipPath = 'polygon(0 0, 0 0, 0 0)'; E.rabatOmbre.style.display = 'none'; E.ombre.style.display = 'none'; return; }
      var Cx = W, Cy = H;
      var Px = W - 2 * W * t, Py = H - 0.42 * H * Math.sin(Math.PI * t) - 0.04 * H * t;
      var dx = Px - Cx, dy = Py - Cy, k = Cx * Cx + Cy * Cy - Px * Px - Py * Py;
      var f = function (x, y) { return 2 * (x * dx + y * dy) + k; };
      var rect = [[0, 0], [W, 0], [W, H], [0, H]];
      var garde = couper(rect, f, 1), part = couper(rect, f, -1);
      E.dessus.style.clipPath = garde.length > 2 ? poly(garde) : 'polygon(0 0, 0 0, 0 0)';
      if (part.length < 3) { E.rabatOmbre.style.display = 'none'; E.ombre.style.display = 'none'; return; }
      var len = Math.hypot(dx, dy), nx = -dx / len, ny = -dy / len;
      var ux = -ny, uy = nx, Mx = (Cx + Px) / 2, My = (Cy + Py) / 2;
      var a = 2 * ux * ux - 1, b = 2 * ux * uy, d = 2 * uy * uy - 1;
      var e = Mx - (a * Mx + b * My), g = My - (b * Mx + d * My);
      var ang = Math.atan2(nx, -ny), L = Math.abs(W * Math.sin(ang)) + Math.abs(H * Math.cos(ang));
      var Sx = W / 2 - nx * L / 2, Sy = H / 2 - ny * L / 2, df = (Mx - Sx) * nx + (My - Sy) * ny;
      var deg = (ang * 180 / Math.PI).toFixed(2);
      E.rabatOmbre.style.display = 'block'; E.ombre.style.display = 'block';
      E.rabat.style.clipPath = poly(part);
      E.rabat.style.transform = 'matrix(' + [a, b, b, d, e, g].map(function (v) { return v.toFixed(4); }).join(',') + ')';
      E.rabat.style.background = 'linear-gradient(' + deg + 'deg, #a8b3b9 ' + df.toFixed(1) + 'px, #cdd7dc ' + (df + 9).toFixed(1) + 'px, #eef3f5 ' + (df + 46).toFixed(1) + 'px, #dfe6ea ' + L.toFixed(1) + 'px)';
      E.ombre.style.clipPath = poly(part);
      var force = (0.42 * Math.sin(Math.PI * t) + 0.08).toFixed(3);
      E.ombre.style.background = 'linear-gradient(' + deg + 'deg, rgba(30,22,12,' + force + ') ' + df.toFixed(1) + 'px, rgba(30,22,12,0) ' + (df + 44).toFixed(1) + 'px)';
    },
    preparer: function (sens) {
      var E = this.els(); this.mesurer();
      E.album.classList.add('tourne');
      if (sens > 0) { E.sous.innerHTML = this.page(state.page + 1); this.appliquer(0); }
      else { E.sous.innerHTML = E.dessus.innerHTML; E.dessus.innerHTML = this.page(state.page - 1); this.appliquer(1); }
    },
    conclure: function (sens) {
      var self = this, E = this.els(), cible = state.page + sens;
      this.validerPage(cible);
      if (sens > 0) this.jouer(1, function () { E.dessus.innerHTML = self.page(cible); self.nettoyer(); self.frapper(); });
      else this.jouer(0, function () { self.nettoyer(); self.frapper(); });
    },
    annuler: function (sens) {
      var self = this, E = this.els();
      if (sens > 0) this.jouer(0, function () { self.nettoyer(); });
      else this.jouer(1, function () { E.dessus.innerHTML = E.sous.innerHTML; self.nettoyer(); self.frapper(); });
    },
    brancher: function () {
      var album = $('#album'), self = this;
      var x0 = null, y0 = 0, actif = false, sens = 0, id = null, t0 = 0;
      album.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        self.finir(); x0 = e.clientX; y0 = e.clientY; actif = false; sens = 0; id = e.pointerId; t0 = performance.now();
      });
      album.addEventListener('pointermove', function (e) {
        if (e.pointerId !== id || x0 === null) return;
        var dx = e.clientX - x0, dy = e.clientY - y0;
        if (!actif) {
          if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
          sens = dx < 0 ? 1 : -1;
          if ((sens > 0 && state.page >= nbPages()) || (sens < 0 && state.page <= 1) || reduit()) { x0 = null; return; }
          actif = true; self.preparer(sens);
          try { album.setPointerCapture(id); } catch (err) { /* capture refusée : le geste continue sans */ }
        }
        var W = self.dim.W;
        self.appliquer(sens > 0 ? clamp(-dx / (W * 0.95), 0, 1) : 1 - clamp(dx / (W * 0.95), 0, 1));
        e.preventDefault();
      });
      function fin(e) {
        if (e.pointerId !== id) return;
        if (actif) {
          self.stopClic = true; setTimeout(function () { self.stopClic = false; }, 80);
          var vite = performance.now() - t0 < 280 && e.type !== 'pointercancel';
          if (sens > 0) { if (e.type !== 'pointercancel' && (self.t > 0.28 || vite)) self.conclure(1); else self.annuler(1); }
          else { if (e.type !== 'pointercancel' && (self.t < 0.72 || vite)) self.conclure(-1); else self.annuler(-1); }
        }
        x0 = null; actif = false; id = null;
      }
      album.addEventListener('pointerup', fin);
      album.addEventListener('pointercancel', fin);
      album.addEventListener('click', function (e) { if (self.stopClic) { e.preventDefault(); e.stopPropagation(); } }, true);
      album.addEventListener('dragstart', function (e) { e.preventDefault(); });
    }
  };
  VUES.classeur = Classeur;
  function couper(pts, f, s) {
    var out = [];
    for (var i = 0; i < pts.length; i++) {
      var A = pts[i], B = pts[(i + 1) % pts.length], fa = s * f(A[0], A[1]), fb = s * f(B[0], B[1]);
      if (fa >= 0) out.push(A);
      if ((fa >= 0) !== (fb >= 0)) { var u = fa / (fa - fb); out.push([A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u]); }
    }
    return out;
  }
  function poly(pts) { return 'polygon(' + pts.map(function (p) { return p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px'; }).join(', ') + ')'; }

  /* ---------- Feuille du bas : réglages (fiche bristol) ou filtres (planche d'autocollants) ---------- */
  var Feuille = {
    actuelle: null,
    montrer: function (quoi, parApp) {
      var el = $('#feuilleBas');
      if (quoi === this.actuelle) { if (quoi) this.rendre(); return; }
      this.actuelle = quoi;
      var bouton = $('[data-action="filtres"]'); if (bouton) bouton.setAttribute('aria-expanded', String(quoi === 'filtres'));
      if (!quoi) {
        if (el.hidden) return;
        voile(false);
        if (reduit()) el.hidden = true;
        else { el.classList.add('part'); setTimeout(function () { if (!Feuille.actuelle) { el.hidden = true; el.classList.remove('part'); } }, 260); }
        return;
      }
      el.classList.remove('part', 'fb--fiche', 'fb--planche');
      el.classList.add(quoi === 'reglages' ? 'fb--fiche' : 'fb--planche');
      el.setAttribute('aria-label', quoi === 'reglages' ? 'Réglages du classeur' : 'Trier et filtrer');
      el.setAttribute('aria-modal', quoi === 'reglages' ? 'true' : 'false');
      this.rendre();
      el.hidden = false; el.scrollTop = 0;
      if (quoi === 'reglages') voile(true, function () { poserQuery('reglages', false); }, true);
      if (quoi === 'filtres') this.degager();
      if (parApp) { var b = el.querySelector('.fermer'); if (b) b.focus({ preventScroll: true }); }
    },
    rendre: function () {
      var el = $('#feuilleBas'), y = el.scrollTop;
      el.innerHTML = this.actuelle === 'reglages' ? reglagesHTML() : filtresHTML();
      el.scrollTop = y;
    },
    /* La planche ne doit jamais cacher toute la grille : on remonte la grille au-dessus. */
    degager: function () {
      var g = $('#grille'); if (!g) return;
      var haut = $('.barre-outils').getBoundingClientRect().top;
      if (haut > 60) window.scrollBy(0, haut - 10);
    }
  };
  function reglagesHTML() {
    var infos = []; for (var p = 1, np = nbPages(); p <= np; p++) infos.push(pageInfo(p));
    var n = { complete: 0, partielle: 0, vide: 0 };
    infos.forEach(function (i) { n[i.status]++; });
    var proch = prochaineManquante();
    var STAT = { complete: 'complète', partielle: 'incomplète', vide: 'vide' };
    var vign = infos.map(function (i) {
      var mini = '';
      KB.classeur.pochettes(i.page).forEach(function (c) { mini += '<i class="' + (!c ? 'x' : !c.qty ? 'v' : aTrouver(c) ? 'r' : '') + '"></i>'; });
      return '<button class="vignette ' + (i.status === 'complete' ? 'complete' : i.status === 'vide' ? 'vide' : '') + (i.page === state.page ? ' ici' : '') + '" type="button" data-page="' + i.page + '"' +
        (i.page === state.page ? ' aria-current="page"' : '') + ' aria-label="Page ' + i.page + ' : ' + i.owned + ' sur ' + i.slots + ', ' + STAT[i.status] + '">' +
        '<b>' + i.page + '</b><span class="mini" aria-hidden="true" style="--c:' + COLS + '">' + mini + '</span>' +
        '<span class="vignette-jauge" aria-hidden="true"><i style="--p:' + (i.owned / (i.slots || 1) * 100).toFixed(0) + '%"></i></span></button>';
    }).join('');
    return '<div class="fb-tete"><div><h2>Réglages du classeur</h2><span class="main">fiche n° ' + esc(SERIE.setNumber || SERIE.code) + ' — ' + esc(SERIE.name) + '</span></div>' +
        '<button class="fermer" type="button" data-action="fermer-feuille" aria-label="Fermer les réglages">' + ico('fermer') + '</button></div>' +
      '<label class="coche-ligne"><input type="checkbox" data-reglage="marquer"' + (state.marquer ? ' checked' : '') + '><span class="coche-case">' + ico('coche') + '</span>' +
        '<span class="coche-txt">Marquer les pages complètes<small>un coup de tampon « COMPLÈTE » sur la page</small></span></label>' +
      '<label class="coche-ligne"><input type="checkbox" data-reglage="noms"' + (state.noms ? ' checked' : '') + '><span class="coche-case">' + ico('coche') + '</span>' +
        '<span class="coche-txt">Écrire le nom des manquantes<small>au crayon, dans la pochette vide</small></span></label>' +
      '<div class="carte-pages-tete"><h3>Carte des pages</h3><p>' + pluriel(n.complete, 'complète', 'complètes') + ' · ' + pluriel(n.partielle, 'incomplète', 'incomplètes') + ' · ' + pluriel(n.vide, 'vide', 'vides') + '</p></div>' +
      '<div class="carte-pages">' + vign + '</div>' +
      '<div class="legende-pages" aria-hidden="true"><span><i style="background:#f3dcd4;box-shadow:0 0 0 1.3px #b0362b"></i>complète</span><span><i style="background:var(--creme);box-shadow:0 0 0 1.3px rgba(34,26,20,.55)"></i>incomplète</span><span><i style="box-shadow:inset 0 0 0 1.5px var(--crayon)"></i>vide</span><span>▪ pochette garnie</span>' + (infos.some(function (i) { return i.cards.some(function (c) { return c.qty && aTrouver(c); }); }) ? '<span><i class="demi"></i>tirage à trouver</span>' : '') + '</div>' +
      (proch ? '<button class="btn btn--encre btn-manquante" type="button" data-action="prochaine">' + ico('manquante') + '<span>Aller à la prochaine manquante<small>page ' + proch.page + ' · n° ' + proch.carte.index + ' ' + esc(proch.carte.name) + '</small></span></button>' : '<p class="main">Plus rien à trouver !</p>');
  }
  /** Les étiquettes de « Mes cartes ». Pour un objectif, une carte se cherche encore tant qu'un de ses tirages manque. */
  function vuesFiltre() {
    return [['toutes', 'Toutes', 'var(--ciel)'], ['possedees', 'Possédées', 'var(--sauge)'],
      ['manquantes', KB.objectifs.actif().cle ? 'À trouver' : 'Manquantes', 'var(--lilas)'], ['double', 'En double', 'var(--moutarde)']];
  }
  var TRIS = [['numero', 'numéro', 'asc'], ['valeur', 'valeur', 'desc'], ['quantite', 'quantité', 'desc'], ['date', 'date', 'desc']];
  function compteVue(v, t) { return v === 'toutes' ? t.catalogue : v === 'possedees' ? t.distinct : v === 'manquantes' ? cards.filter(aTrouver).length : t.dupCards; }
  function filtresHTML() {
    var t = totaux(), n = listeCartes().length;
    return '<div class="fb-tete"><div><h2>Trier et filtrer</h2><span class="main">' + pluriel(n, 'carte affichée', 'cartes affichées') + ' · décollez, ça s’applique</span></div>' +
        '<button class="fermer" type="button" data-action="fermer-feuille" aria-label="Fermer les filtres">' + ico('fermer') + '</button></div>' +
      '<div class="planche-groupe"><h3>afficher</h3><div class="autocollants autocollants--2">' + vuesFiltre().map(function (v) {
        return '<button class="autoc" type="button" data-vue="' + v[0] + '" aria-pressed="' + (state.vue === v[0]) + '" style="--a:' + v[2] + '">' + v[1] + ' <small>' + compteVue(v[0], t) + '</small></button>';
      }).join('') + '</div></div>' +
      '<div class="planche-groupe"><h3>trier par<button class="autoc autoc--etiq sens" type="button" data-action="sens" aria-label="Ordre ' + (state.sens === 'asc' ? 'croissant' : 'décroissant') + ', toucher pour inverser">' + ico('trier') + (state.sens === 'asc' ? 'croissant ↑' : 'décroissant ↓') + '</button></h3><div class="autocollants">' + TRIS.map(function (s) {
        return '<button class="autoc autoc--etiq" type="button" data-tri="' + s[0] + '" aria-pressed="' + (state.tri === s[0]) + '">' + s[1] + '</button>';
      }).join('') + '</div></div>' +
      '<div class="planche-groupe"><h3>listes de favoris</h3><div class="autocollants">' + K.favorites.map(function (f) {
        var c = cards.filter(function (x) { return x.favorites.indexOf(f.id) >= 0; }).length;
        return '<button class="autoc" type="button" data-fav="' + f.id + '" aria-pressed="' + (state.fav === f.id) + '" style="--a:' + pastel(f.color) + '">' + ico('coeur') + esc(f.name) + ' <small>' + c + '</small></button>';
      }).join('') + '</div></div>' +
      '<div class="planche-pied"><span class="typo">tri ' + TRIS.filter(function (x) { return x[0] === state.tri; })[0][1] + ' ' + (state.sens === 'asc' ? '↑' : '↓') + '</span><button class="btn" type="button" data-action="tout-decoller">Tout décoller</button></div>';
  }

  /* ---------- Mes cartes ---------- */
  function listeCartes() {
    var q = norm(state.q.trim()), m = q.match(/^0*(\d{1,3})\s*(?:\/\s*[A-Za-z0-9]*)?$/);
    var l = cards.filter(function (c) {
      if (state.vue === 'possedees' && !c.qty) return false;
      if (state.vue === 'manquantes' && !aTrouver(c)) return false;
      if (state.vue === 'double' && c.qty < 2) return false;
      if (state.fav && c.favorites.indexOf(state.fav) < 0) return false;
      if (q) return m ? String(c.index).indexOf(m[1]) === 0 : norm(c.name).indexOf(q) >= 0;
      return true;
    });
    var s = state.sens === 'asc' ? 1 : -1;
    var cle = {
      numero: function (c) { return c.index; },
      valeur: function (c) { return c.price; },
      quantite: function (c) { return c.qty; },
      date: function (c) { return c.lastAt ? Date.parse(c.lastAt) + c.seq : -Infinity; }
    }[state.tri];
    return l.sort(function (a, b) { var x = cle(a), y = cle(b); return x === y ? a.index - b.index : (x < y ? -s : s); });
  }
  function tuile(c) {
    var leg = '<span class="tuile-leg"><span class="typo">' + pad3(c.index) + '</span><span>' + esc(c.name) + '</span></span>';
    if (c.qty > 0) {
      return '<a class="tuile" href="#/carte/' + c.index + '" aria-label="' + esc(c.name) + ', n° ' + c.index + ', ' + pluriel(c.qty, 'exemplaire', 'exemplaires') + ditManque(c) + '">' +
        '<span class="tuile-img"><img src="' + src(c) + '" alt="" loading="lazy"><i class="coins" style="--c:12px"></i>' + languette(c) + '</span>' +
        (c.qty > 1 ? '<span class="pastille">×' + c.qty + '</span>' : '') +
        (c.favorites.length ? ico('coeur', 'tuile-coeur') : '') + leg + '</a>';
    }
    return '<a class="tuile tuile--manquante" href="#/carte/' + c.index + '" aria-label="' + esc(c.name) + ', n° ' + c.index + ', manquante">' +
      '<span class="tuile-img"><img src="' + src(c) + '" alt="" loading="lazy"><span class="calque" style="--r:' + ((hasard(c.index) - 0.5) * 3).toFixed(1) + 'deg"><span class="main">à trouver</span></span></span>' + leg + '</a>';
  }
  function collesHTML() {
    var v = vuesFiltre().filter(function (x) { return x[0] === state.vue; })[0];
    var tri = TRIS.filter(function (x) { return x[0] === state.tri; })[0];
    var f = K.favorites.filter(function (x) { return x.id === state.fav; })[0];
    return '<span class="colle" style="--a:' + v[2] + ';--r:-2deg">' + v[1] + '</span>' +
      '<span class="colle colle--etiq" style="--r:1.5deg">' + tri[1] + ' ' + (state.sens === 'asc' ? '↑' : '↓') + '</span>' +
      (f ? '<span class="colle" style="--a:' + pastel(f.color) + ';--r:-1deg">♥ ' + esc(f.name) + '</span>' : '');
  }
  function guirlandeHTML() {
    var t = totaux(), rot = [-3, 2.2, -1.8, 2.8];
    return vuesFiltre().map(function (v, i) {
      return '<button class="etiq-ficelle" type="button" data-vue="' + v[0] + '" aria-pressed="' + (state.vue === v[0]) + '" style="--r:' + rot[i] + 'deg"><span>' + v[1] + '</span><small>' + compteVue(v[0], t) + '</small></button>';
    }).join('');
  }
  VUES.cartes = {
    html: function () {
      var t = totaux();
      return '<header class="tete"><div><h1 class="titre">Mes cartes</h1><p class="main">' + t.distinct + ' sur ' + t.catalogue + ' · ' + int(t.qty) + ' exemplaires</p></div></header>' +
        '<div class="recherche"><label class="vh" for="champRecherche">Rechercher une carte par nom ou numéro</label>' + ico('loupe') +
          '<input id="champRecherche" type="search" inputmode="search" autocomplete="off" enterkeyhint="search" placeholder="un nom, ou ' + esc(K.exempleIndex + ', ' + K.exemple) + '…" value="' + esc(state.q) + '">' +
          '<button class="effacer" type="button" data-action="effacer" aria-label="Effacer la recherche"' + (state.q ? '' : ' hidden') + '>' + ico('fermer') + '</button></div>' +
        '<div class="guirlande" id="guirlande" role="group" aria-label="Afficher">' + guirlandeHTML() + '</div>' +
        '<div class="barre-outils"><button class="btn btn-filtres" type="button" data-action="filtres" aria-expanded="false">' + ico('etiquette') + 'Trier · filtrer</button>' +
          '<div class="colles" id="colles" aria-label="Autocollants appliqués">' + collesHTML() + '</div></div>' +
        '<p class="compte" id="compte" aria-live="polite"></p>' +
        '<button class="btn lien-histo" type="button" data-kb="historique" aria-haspopup="dialog">' + ico('historique') + '<span>Historique <small>ajouts, échanges, ventes</small></span></button>' +
        '<div class="grille" id="grille"></div>';
    },
    apres: function () { majGrille(); }
  };
  function majGrille() {
    var g = $('#grille'); if (!g) return;
    var l = listeCartes();
    g.innerHTML = l.length ? l.map(tuile).join('') : '<div class="vide-etat" style="grid-column:1/-1"><p class="main">Rien dans ce tiroir.</p><p class="typo">Essayez une autre étiquette ou décollez les autocollants.</p></div>';
    $('#compte').textContent = pluriel(l.length, 'carte', 'cartes') + (state.q ? ' pour « ' + state.q + ' »' : '');
    $('#colles').innerHTML = collesHTML();
    $('#guirlande').innerHTML = guirlandeHTML();
    var eff = $('[data-action="effacer"]'); if (eff) eff.hidden = !state.q;
    if (Feuille.actuelle === 'filtres') Feuille.rendre();
  }

  /* ---------- Fiche carte ---------- */
  function batons(n) {
    // Quatre paquets de cinq au plus : au-delà, le chiffre écrit à côté dit le compte.
    var out = '', g = Math.min(4, Math.ceil(n / 5));
    for (var i = 0; i < g; i++) {
      var k = Math.min(5, n - i * 5), d = '';
      for (var j = 0; j < Math.min(k, 4); j++) d += 'M' + (4 + j * 5) + ' 3l' + ((hasard(i * 7 + j) - 0.5) * 1.4).toFixed(1) + ' 13';
      if (k === 5) d += 'M1 13 22 5';
      out += '<svg viewBox="0 0 26 18" aria-hidden="true"><path class="f" d="' + d + '"/></svg>';
    }
    return '<span class="batons">' + out + (n > 20 ? '<small class="batons-plus">…</small>' : '') + '</span>';
  }
  VUES.carte = {
    html: function (r) {
      var c = byIndex.get(r.carte), page = KB.objectifs.page(c.index);
      var coeur = !!FAV1 && c.favorites.indexOf(FAV1.id) >= 0;
      var arrivee = c.firstAt ? (c.firstAt === c.lastAt ? dateFr(c.firstAt, true) : dateFr(c.firstAt) + ' → ' + dateFr(c.lastAt, true)) : '—';
      return '' +
        '<div class="fiche-barre"><a class="lien-retour" href="' + KB.retourFiche().hash + '" data-kb="retour">' + ico('retour') + esc(KB.retourFiche().libelle) + '</a>' +
          '<div class="fiche-nav">' + versVoisine(c, -1, 'precedente', 'Carte précédente', 'prec') + versVoisine(c, 1, 'suivante', 'Carte suivante', 'suiv') + '</div></div>' +
        '<div class="fiche-scene">' +
          '<button class="fiche-carte' + (c.qty ? '' : ' manquante') + '" type="button" data-action="loupe" aria-label="Voir ' + esc(c.name) + ' en grand">' +
            '<span class="washi washi--sauge"></span><span class="washi washi--moutarde"></span>' +
            '<span class="tuile-img"><img src="' + src(c) + '" alt="' + esc(c.name) + ', carte n° ' + c.number + '"></span>' +
            (c.qty > 1 ? '<span class="pastille">×' + c.qty + '</span>' : '') +
            (coeur ? ico('coeur', 'coeur-colle') : '') +
          '</button>' +
        '</div>' +
        '<div class="fiche-actions">' +
          '<button class="btn btn--encre" type="button" data-action="plus1">' + ico('plus') + 'Ajouter un exemplaire</button>' +
          '<button class="btn btn-coeur" type="button" data-action="favori" aria-pressed="' + coeur + '">' + ico('coeur') + 'Favori</button>' +
        '</div>' +
        ((c.qtyTotale || c.qty) ? '<div class="fiche-actions"><button class="btn ceder" type="button" data-kb="ceder:' + c.index + '" aria-haspopup="dialog">' + ico('echanges') + 'Échanger, donner, vendre…</button></div>' : '') +
        '<section class="herbier" aria-label="Fiche de la carte">' +
          '<div class="herbier-tete"><h1>' + esc(c.name) + '</h1><p class="herbier-num">N° ' + c.number + '</p><span class="rarete">' + esc(c.rarity) + '</span></div>' +
          '<dl>' +
            '<dt>exemplaires</dt><dd>' + (c.qty ? '<span class="chiffre" style="font-size:20px">' + c.qty + '</span>' + batons(c.qty) : 'aucun <small>— elle manque au classeur</small>') + '</dd>' +
            tiragesHTML(c) +
            '<dt>valeur</dt><dd>' + eur(c.price) + ' <small>l’unité' + (c.qty > 1 ? ' · ' + eur(c.price * c.qty) + ' les ' + c.qty : '') + '</small></dd>' +
            '<dt>rareté</dt><dd>' + esc(c.rarity) + '</dd>' +
            '<dt>illustration</dt><dd>' + esc(c.illustrator) + '</dd>' +
            '<dt>arrivée</dt><dd>' + arrivee + '</dd>' +
            '<dt>favoris</dt><dd><div class="listes">' + K.favorites.map(function (f) {
              var on = c.favorites.indexOf(f.id) >= 0;
              return '<button class="liste" type="button" data-liste="' + f.id + '" aria-pressed="' + on + '" style="--l:' + pastel(f.color) + '">' + ico('coeur') + esc(f.name) + '</button>';
            }).join('') + '</div></dd>' +
          '</dl>' +
        '</section>' +
        (page ? '<p class="main note-fiche">Page ' + page + ' du classeur, pochette ' + KB.classeur.place(c).pochette + '.</p>' : '');
    }
  };
  /** La flèche vers la carte d'à côté, dans l'objectif ; éteinte au bout. */
  function versVoisine(c, sens, cote, libelle, icone) {
    var v = KB.objectifs.voisine(c, sens);
    return v ? '<a class="btn" href="#/carte/' + v.index + '" data-kb-carte="' + cote + '" aria-label="' + libelle + ', n° ' + v.index + '">' + ico(icone) + '</a>'
      : '<button class="btn" type="button" disabled aria-label="' + libelle + '">' + ico(icone) + '</button>';
  }
  function tiragesHTML(c) {
    var l = KB.objectifs.tirages(c);
    if (!l.length) return '';
    return '<dt>tirages</dt><dd><button class="tirages" type="button" data-kb="tirages:' + c.index + '" aria-haspopup="dialog">' + l.map(function (t) {
      return '<span class="tirage' + (t.manque ? ' tirage--manque' : '') + '">' + esc(t.nom) + ' <b>' + (t.n ? '×' + t.n : t.manque ? 'à trouver' : 'aucun') + '</b></span>';
    }).join('') + '</button></dd>';
  }

  /* ---------- Sommaire ---------- */
  // Doublons et favoris sont des filtres de « Mes cartes » ; échanges et historique vivent sur la fiche et dans « Mes cartes ».
  var SECONDAIRES = [
    ['Outils et catalogue', [['verifier', 'Vérifier une carte', 'verifier'], ['carnet', 'Carnet d’échange', 'echanges'], ['catalogue', 'Catalogue des séries', 'catalogue'], ['reglages', 'Réglages', 'reglages']]]
  ];
  var Sommaire = {
    ouvert: false,
    html: function () {
      var t = totaux(), gauche = document.documentElement.dataset.main === 'gauche';
      var rot = [-.8, .6, .4, -.5, .7, -.4, .5, -.6], ri = 0;
      var groupes = SECONDAIRES.map(function (g) {
        return '<section class="som-groupe"><h2>' + g[0] + '</h2><div class="som-liens">' + g[1].map(function (e) {
          return '<button class="som-lien" type="button" data-secondaire="' + e[0] + '" style="--r:' + rot[ri++ % 8] + 'deg">' + ico(e[2]) + '<span>' + e[1] + '</span></button>';
        }).join('') + '</div></section>';
      }).join('');
      var prim = [
        ['accueil', 'Accueil', '#/accueil', 'accueil', 'var(--corail)', pct(KB.objectifs.actif().pct) + ' faite', '100%'],
        ['series', 'Mes séries', '#/series', 'series', 'var(--moutarde)', K.mesSeries.length + (K.mesSeries.length > 1 ? ' séries' : ' série'), '95%'],
        ['classeurs', 'Mes classeurs', '#/classeurs', 'classeur', 'var(--sauge)', K.mesClasseurs.length + (K.mesClasseurs.length > 1 ? ' carnets' : ' carnet'), '90%'],
        ['cartes', 'Mes cartes', '#/cartes', 'cartes', 'var(--ciel)', t.distinct + ' / ' + t.catalogue, '85%']
      ];
      return '<button class="som-onglet" type="button" data-action="fermer-sommaire" aria-label="Refermer le sommaire">' + ico('fermer') + '<span>Refermer</span></button>' +
        '<div class="som-defile">' +
        '<div class="som-tete"><div class="marque"><span class="marque-ruban">Kibôtos</span><span class="marque-grec">ΚΙΒΩΤΟΣ</span></div>' +
          '<button class="interrupteur" type="button" role="switch" aria-checked="' + gauche + '" data-action="main">' + ico('main') + '<span>Onglets<br>à gauche</span></button></div>' +
        '<div class="som-groupes">' + groupes + '</div>' +
        '<nav class="som-intercalaires" aria-label="Sections du carnet">' + prim.map(function (p, i) {
          return '<a class="intercalaire" href="' + p[2] + '" style="--tab:' + p[4] + ';--w:' + p[6] + ';--d:' + (0.05 + i * 0.05) + 's"' + (vueNom === p[0] || (p[0] === 'classeurs' && vueNom === 'classeur') ? ' aria-current="page"' : '') + '>' + ico(p[3]) + '<b>' + p[1] + '</b><span class="main">' + p[5] + '</span></a>';
        }).join('') + '</nav>' +
        '<a class="btn btn--encre som-ajout" href="#/ajout">' + ico('ajout') + 'Ajouter des cartes</a>' +
        '</div>';
    },
    ouvrir: function (parApp) {
      if (this.ouvert) return;
      this.ouvert = true;
      var el = $('#sommaire');
      el.innerHTML = this.html(); el.classList.remove('part'); el.hidden = false;
      $('.onglet--sommaire').setAttribute('aria-expanded', 'true');
      voile(true, function () { poserQuery('menu', false); });
      verrou(true);
      if (parApp) { var a = el.querySelector('.intercalaire'); if (a) a.focus({ preventScroll: true }); }
    },
    fermer: function () {
      if (!this.ouvert) return;
      this.ouvert = false;
      var el = $('#sommaire');
      $('.onglet--sommaire').setAttribute('aria-expanded', 'false');
      voile(false); verrou(false);
      if (reduit()) el.hidden = true;
      else { el.classList.add('part'); setTimeout(function () { if (!Sommaire.ouvert) { el.hidden = true; el.classList.remove('part'); } }, 280); }
    }
  };
  var voileFermer = null;
  function voile(on, fermer, leger) {
    var v = $('#voile');
    if (on) { voileFermer = fermer; v.hidden = false; v.style.background = leger ? 'rgba(34,26,20,.28)' : ''; }
    else if (!Sommaire.ouvert && Feuille.actuelle !== 'reglages') { v.hidden = true; voileFermer = null; }
  }

  /* ---------- Ajout : la pochette ---------- */
  var Ajout = {
    ouvert: false,
    ouvrir: function () {
      if (this.ouvert) return;
      this.ouvert = true;
      var el = $('#ajout');
      el.innerHTML = this.html(); el.classList.remove('part'); el.hidden = false;
      verrou(true);
      this.majLot();
      // La caméra glisse dans la même pochette que la saisie.
      KB.lecteur.brancher({
        ajouter: function (c) { return Ajout.ajouter(c.index) ? undefined : 'plein'; },
        retirer: function (c) { Ajout.regler(c.index, -1); },
        ligne: function (c) { return state.lot.find(function (x) { return x.index === c.index; }); },
        valider: function () { Ajout.valider(); }
      });
    },
    fermer: function () {
      if (!this.ouvert) return;
      this.ouvert = false;
      // La pochette reste dans la page, cachée : la caméra, elle, s'arrête.
      KB.lecteur.fermer();
      var el = $('#ajout');
      verrou(Sommaire.ouvert);
      if (reduit()) el.hidden = true;
      else { el.classList.add('part'); setTimeout(function () { if (!Ajout.ouvert) { el.hidden = true; el.classList.remove('part'); } }, 280); }
      rafraichir();
    },
    quitter: function () {
      if (ajoutDirect) { ajoutDirect = false; location.replace('#/' + (vueCle === 'classeur' ? 'classeur/' + state.page : vueCle.replace(/\/$/, ''))); }
      else history.back();
    },
    html: function () {
      return '<div class="ajout-rabat"><div class="ajout-haut">' +
          '<button class="fermer" type="button" data-action="fermer-ajout" aria-label="Fermer la pochette">' + ico('fermer') + '</button>' +
          '<div><h1>Ajouter des cartes</h1><span class="main">glissées dans la pochette, une par une</span></div></div></div>' +
        '<div class="ajout-corps">' +
          '<div class="ajout-reglages"><span class="etiq">série : ' + esc(SERIE.name) + ' (' + SERIE.code + ')</span><span class="etiq">date : ' + dateFr(TODAY, true) + '</span></div>' +
          '<label class="saisie-lab" for="champAjout">numéro ou nom de la carte</label>' +
          '<div class="saisie" data-kb-champ>' + ico('loupe') + '<input id="champAjout" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="' + esc(K.exemple + ', ' + K.exempleIndex) + ' ou un nom" aria-describedby="aideAjout" aria-controls="suggestions">' +
          '<button class="saisie-camera" type="button" data-kb="camera" aria-label="Lire une carte avec la caméra">' + ico('camera') + '</button></div>' +
          '<p class="saisie-aide" id="aideAjout" aria-live="polite">Entrée glisse la première suggestion dans le lot.</p>' +
          '<ul class="suggestions" id="suggestions" aria-label="Suggestions"></ul>' +
          '<div class="lot-tete"><h2 id="lotTitre">Le lot</h2><div class="crans" id="crans" aria-hidden="true"></div></div>' +
          '<ul class="lot" id="lot" aria-labelledby="lotTitre"></ul>' +
        '</div>' +
        '<div class="ajout-pied"><button class="btn btn--encre" type="button" data-action="valider" id="btnValider">' + ico('coche') + 'Valider le lot<small id="valTotal"></small></button></div>';
    },
    chercher: function (q) {
      q = q.trim(); if (!q) return [];
      var m = q.match(/^0*(\d{1,3})\s*(?:\/\s*[A-Za-z0-9]*)?$/);
      if (m) {
        var n = +m[1], exact = byIndex.get(n);
        var autres = cards.filter(function (c) { return c.index !== n && String(c.index).indexOf(String(n)) === 0; });
        return [exact].concat(autres).filter(Boolean).slice(0, 5);
      }
      var nq = norm(q);
      return cards.filter(function (c) { return norm(c.name).indexOf(nq) >= 0; })
        .sort(function (a, b) { return (norm(b.name).indexOf(nq) === 0) - (norm(a.name).indexOf(nq) === 0) || a.index - b.index; }).slice(0, 5);
    },
    majSugg: function () {
      var champ = $('#champAjout'), l = this.chercher(champ.value);
      $('#suggestions').innerHTML = l.map(function (c, i) {
        var dans = state.lot.filter(function (x) { return x.index === c.index; })[0];
        return '<li><button class="sugg" type="button" data-ajoute="' + c.index + '" style="--r:' + (i % 2 ? .4 : -.4) + 'deg">' +
          '<img src="' + src(c) + '" alt="">' +
          '<span><b>' + esc(c.name) + '</b><span class="typo">' + c.number + '</span></span>' +
          '<span class="sugg-etat">' + (dans ? 'dans le lot ×' + dans.n : c.qty ? 'déjà ×' + c.qty : 'manquante !') + '</span></button></li>';
      }).join('');
      if (champ.value.trim() && !l.length) $('#aideAjout').textContent = 'Aucune carte ne répond à « ' + champ.value.trim() + ' ».';
      else if (!KB.booster.plein(state.lot, 'n')) $('#aideAjout').textContent = 'Entrée glisse la première suggestion dans le lot.';
    },
    ajouter: function (index) {
      var l = state.lot, i = -1;
      l.forEach(function (x, k) { if (x.index === index) i = k; });
      if (!KB.booster.accepte(l, 'n', i < 0)) { $('#aideAjout').textContent = KB.booster.refus(); return false; }
      if (i >= 0) { var x = l.splice(i, 1)[0]; x.n = Math.min(99, x.n + 1); l.unshift(x); }
      else l.unshift({ index: index, n: 1 });
      state.derniere = index; state.anime = index;
      KB.effet('ajout');
      var champ = $('#champAjout'); champ.value = '';
      this.majSugg(); this.majLot();
      if (!KB.lecteur.actif()) champ.focus({ preventScroll: true });
      return true;
    },
    regler: function (index, delta) {
      var l = state.lot, i = -1;
      l.forEach(function (x, k) { if (x.index === index) i = k; });
      if (i < 0) return;
      if (delta > 0 && !KB.booster.accepte(l, 'n', false)) { $('#aideAjout').textContent = KB.booster.refus(); return; }
      l[i].n += delta;
      if (l[i].n <= 0) l.splice(i, 1);
      else if (delta > 0) { var x = l.splice(i, 1)[0]; l.unshift(x); state.derniere = index; state.anime = index; }
      this.majLot(); this.majSugg();
    },
    majLot: function () {
      var l = state.lot, total = 0;
      l.forEach(function (x) { total += x.n; });
      var charge = KB.booster.charge(l, 'n'), max = KB.booster.max();
      $('#lotTitre').innerHTML = 'Le lot <span class="typo">' + charge + ' / ' + max + ' ' + KB.booster.unite(max) + '</span>';
      // Dix crans au plus : au-delà, chacun vaut une part du booster.
      var nCrans = Math.min(10, max), pleins = charge ? Math.max(1, Math.round(charge / max * nCrans)) : 0;
      var crans = ''; for (var k = 0; k < nCrans; k++) crans += '<i class="' + (k < pleins ? 'p' : '') + '"></i>';
      $('#crans').innerHTML = crans;
      $('#lot').innerHTML = l.length ? l.map(function (x, k) {
        var c = byIndex.get(x.index);
        return '<li class="ligne' + (k === 0 ? ' en-tete' : '') + (state.anime === x.index && k === 0 ? ' neuve' : '') + '">' +
          '<span class="ligne-img"><img src="' + src(c) + '" alt=""><i class="coins"></i></span>' +
          '<span class="ligne-txt"><b>' + esc(c.name) + '</b><span class="typo">' + c.number + '</span><span class="main">' + (c.qty ? 'déjà ×' + c.qty + ' → ×' + (c.qty + x.n) : 'nouvelle au classeur !') + '</span>' + KB.lot.puce(x) + '</span>' +
          '<span class="compteur"><button class="bouton-couture" type="button" data-moins="' + c.index + '" aria-label="' + (x.n === 1 ? 'Retirer ' : 'Un de moins : ') + esc(c.name) + '">' + ico('moins') + '</button>' +
          '<output aria-label="Quantité">' + x.n + '</output>' +
          '<button class="bouton-couture" type="button" data-plus="' + c.index + '" aria-label="Un de plus : ' + esc(c.name) + '">' + ico('plus') + '</button></span></li>';
      }).join('') : '<li class="lot-vide"><span class="lot-vide-cartes" aria-hidden="true"><i style="--r:-8deg"></i><i style="--r:3deg"></i><i style="--r:10deg"></i></span>' +
        '<span class="main">La pochette est vide. Tapez un numéro ou un nom : la carte glisse ici, la dernière toujours en haut.</span>' +
        '<span class="typo">' + KB.booster.max() + ' ' + KB.booster.unite(KB.booster.max()) + ' au plus par lot</span></li>';
      state.anime = null;
      var b = $('#btnValider');
      b.disabled = !l.length;
      $('#valTotal').textContent = l.length ? ' · +' + pluriel(total, 'exemplaire', 'exemplaires') : '';
    },
    valider: function () {
      var l = state.lot; if (!l.length) return;
      KB.ajouterLot(l.map(function (x) { return { index: x.index, qty: x.n, tirages: x.tirages }; }));
      var total = 0, nouvelles = 0;
      l.slice().reverse().forEach(function (x) {
        var c = byIndex.get(x.index);
        if (!c.qty) { nouvelles++; c.firstAt = TODAY; }
        c.qty += x.n; c.lastAt = TODAY; c.seq = ++seq; total += x.n;
      });
      state.lot = []; state.derniere = null;
      this.majLot(); this.majSugg();
      billet('Lot validé : ' + pluriel(total, 'exemplaire ajouté', 'exemplaires ajoutés') + (nouvelles ? ', dont ' + pluriel(nouvelles, 'nouvelle carte', 'nouvelles cartes') : '') + '.');
    }
  };

  /* ---------- Évènements ---------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-action], [data-vue], [data-tri], [data-fav], [data-page], [data-ajoute], [data-plus], [data-moins], [data-liste], [data-secondaire], [data-vue-lien], [data-biblio-filtre], [data-biblio-tri], [data-biblio-chercher], .onglet[data-sec]');
    if (!el) return;
    if (el.matches('.onglet[data-sec]')) { el.classList.add('tire'); setTimeout(function () { el.classList.remove('tire'); }, 320); return; }
    if (el.dataset.vueLien) { state.vue = el.dataset.vueLien; state.fav = null; state.q = ''; return; }
    if (el.dataset.vue) {
      state.vue = el.dataset.vue; majGrille();
      var tag = $('.etiq-ficelle[data-vue="' + state.vue + '"]'); if (tag && !reduit()) tag.classList.add('balance');
      return;
    }
    if (el.dataset.tri) { if (state.tri !== el.dataset.tri) { state.tri = el.dataset.tri; state.sens = TRIS.filter(function (x) { return x[0] === state.tri; })[0][2]; } majGrille(); return; }
    if (el.dataset.fav) { state.fav = state.fav === el.dataset.fav ? null : el.dataset.fav; majGrille(); return; }
    if (el.dataset.page) { var p = +el.dataset.page; poserQuery('reglages', false); setTimeout(function () { Classeur.tourner(p); }, reduit() ? 0 : 200); return; }
    if (el.dataset.ajoute) { Ajout.ajouter(+el.dataset.ajoute); return; }
    if (el.dataset.plus) { Ajout.regler(+el.dataset.plus, 1); return; }
    if (el.dataset.moins) { Ajout.regler(+el.dataset.moins, -1); return; }
    if (el.dataset.liste) { basculerListe(el.dataset.liste); return; }
    if (el.dataset.secondaire) { secondaire(el.dataset.secondaire); return; }
    if (el.dataset.biblioFiltre) { Etagere.regler({ filtre: el.dataset.biblioFiltre }); return; }
    if (el.hasAttribute('data-biblio-tri')) { Etagere.trier(); return; }
    if (el.hasAttribute('data-biblio-chercher')) { Etagere.chercher(el.getAttribute('aria-expanded') !== 'true'); return; }
    switch (el.dataset.action) {
      case 'sommaire': poserQuery('menu', !Sommaire.ouvert); break;
      case 'fermer-sommaire': poserQuery('menu', false); $('.onglet--sommaire').focus({ preventScroll: true }); break;
      case 'reglages': poserQuery('reglages', true); break;
      case 'filtres': poserQuery('filtres', Feuille.actuelle !== 'filtres'); break;
      case 'fermer-feuille': poserQuery(Feuille.actuelle === 'reglages' ? 'reglages' : 'filtres', false); break;
      case 'prec': Classeur.tourner(state.page - 1); break;
      case 'suiv': Classeur.tourner(state.page + 1); break;
      case 'prochaine': {
        var pr = prochaineManquante(); if (!pr) break;
        poserQuery('reglages', false);
        setTimeout(function () { Classeur.tourner(pr.page); billet('Page ' + pr.page + ' : il manque ' + (pr.carte.qty ? '« ' + KB.objectifs.manque(pr.carte).join(' », « ') + ' » au' : 'le') + ' n° ' + pr.carte.index + ', ' + pr.carte.name + '.'); }, reduit() ? 0 : 200);
        break;
      }
      case 'sens': state.sens = state.sens === 'asc' ? 'desc' : 'asc'; majGrille(); break;
      case 'tout-decoller': state.vue = 'toutes'; state.tri = 'numero'; state.sens = 'asc'; state.fav = null; majGrille(); break;
      case 'effacer': state.q = ''; var ch = $('#champRecherche'); ch.value = ''; majGrille(); ch.focus(); break;
      case 'plus1': {
        var c = byIndex.get(+vueCle.split('/')[1]);
        KB.ajouterExemplaire(c);
        if (!c.qty) c.firstAt = TODAY;
        c.qty++; c.lastAt = TODAY; c.seq = ++seq;
        rafraichir(); billet('Un exemplaire de plus : ' + c.name + ' ×' + c.qty + '.');
        break;
      }
      case 'favori': if (FAV1) basculerListe(FAV1.id); else billet('Créez d’abord une liste de favoris dans la version complète.'); break;
      case 'loupe': {
        var cc = byIndex.get(+vueCle.split('/')[1]), lv = $('#loupeVue');
        lv.innerHTML = '<img src="' + src(cc) + '" alt="' + esc(cc.name) + ', en grand"><button class="fermer" type="button" data-action="fermer-loupe" aria-label="Fermer la vue en grand">' + ico('fermer') + '</button>';
        lv.hidden = false; lv.querySelector('.fermer').focus();
        break;
      }
      case 'fermer-loupe': $('#loupeVue').hidden = true; break;
      case 'fermer-ajout': Ajout.quitter(); break;
      case 'valider': Ajout.valider(); break;
      case 'main': {
        var g = document.documentElement.dataset.main === 'gauche' ? 'droite' : 'gauche';
        document.documentElement.dataset.main = g;
        try { localStorage.setItem('kibotos-craft-main', g); } catch (err) { /* sans mémoire */ }
        el.setAttribute('aria-checked', String(g === 'gauche'));
        billet(g === 'gauche' ? 'Les onglets passent à gauche, sous le pouce gauche.' : 'Les onglets reviennent à droite.');
        break;
      }
    }
  });
  function basculerListe(id) {
    var c = byIndex.get(+vueCle.split('/')[1]), i = c.favorites.indexOf(id);
    var f = K.favorites.filter(function (x) { return x.id === id; })[0];
    if (!KB.peutFavori(c)) return;
    KB.favori(c, id, i < 0);
    if (i >= 0) c.favorites.splice(i, 1); else c.favorites.push(id);
    rafraichir();
    billet((i >= 0 ? 'Retirée de « ' : 'Épinglée dans « ') + f.name + ' ».');
  }
  function secondaire(cle) { KB.aller(cle); }
  $('#voile').addEventListener('click', function () { if (voileFermer) voileFermer(); });
  $('#loupeVue').addEventListener('click', function (e) { if (e.target === e.currentTarget) e.currentTarget.hidden = true; });

  document.addEventListener('input', function (e) {
    if (e.target.id === 'champRecherche') { state.q = e.target.value; majGrille(); }
    if (e.target.id === 'champAjout') Ajout.majSugg();
    if (e.target.id === 'champEtagere') Etagere.regler({ q: e.target.value });
  });
  document.addEventListener('change', function (e) {
    var r = e.target.dataset && e.target.dataset.reglage;
    if (!r) return;
    state[r] = e.target.checked;
    var E = Classeur.els();
    if (E) { E.dessus.innerHTML = Classeur.page(state.page); Classeur.frapper(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (!$('#loupeVue').hidden) { $('#loupeVue').hidden = true; return; }
      if (Ajout.ouvert) { Ajout.quitter(); return; }
      if (Sommaire.ouvert) { poserQuery('menu', false); return; }
      if (Feuille.actuelle) { poserQuery(Feuille.actuelle, false); return; }
    }
    if (e.target.id === 'champEtagere' && e.key === 'Escape') { Etagere.chercher(false); return; }
    if (e.target.id === 'champAjout' && e.key === 'Enter') {
      e.preventDefault();
      var b = $('#suggestions .sugg'); if (b) Ajout.ajouter(+b.dataset.ajoute);
      return;
    }
    var champ = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    if (vueNom === 'classeur' && !champ && !Sommaire.ouvert && !Ajout.ouvert && !e.altKey && !e.ctrlKey && !e.metaKey) {
      if (e.key === 'ArrowRight') { e.preventDefault(); Classeur.tourner(state.page + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); Classeur.tourner(state.page - 1); }
    }
  });

  /* Tirer un onglet vers l'intérieur de l'écran ouvre le sommaire (le geste signature). */
  (function () {
    var nav = $('#onglets'), x0 = null, y0 = 0, onglet = null, id = null, tire = false;
    nav.addEventListener('pointerdown', function (e) { var o = e.target.closest('.onglet'); if (!o) return; x0 = e.clientX; y0 = e.clientY; onglet = o; id = e.pointerId; tire = false; });
    nav.addEventListener('pointermove', function (e) {
      if (x0 === null || e.pointerId !== id) return;
      var gauche = document.documentElement.dataset.main === 'gauche';
      var dx = (e.clientX - x0) * (gauche ? -1 : 1), dy = e.clientY - y0;
      if (dx < -6 && Math.abs(dx) > Math.abs(dy)) {
        var d = Math.min(40, -dx);
        onglet.style.transform = 'translateX(' + (gauche ? d : -d) + 'px)';
        tire = d >= 28;
      }
    });
    function fin(e) {
      if (x0 === null || e.pointerId !== id) return;
      onglet.style.transform = '';
      if (tire) {
        onglet.addEventListener('click', function stop(ev) { ev.preventDefault(); ev.stopPropagation(); onglet.removeEventListener('click', stop, true); }, true);
        setTimeout(function () { poserQuery('menu', true); }, 10);
      }
      x0 = null; onglet = null; tire = false;
    }
    nav.addEventListener('pointerup', fin);
    nav.addEventListener('pointercancel', fin);
  })();

  KB.bibliotheque.quandChange(function (cle) { if (vueNom === 'classeurs' || vueNom === 'series') Etagere.coeur(cle); });
  // Un autre objectif, ou un tirage de plus : l'écran se redessine sur place, le classeur à la page qui montre encore la carte.
  KB.objectifs.quandChange(function (x) {
    if (vueNom === 'classeur') { Classeur.finir(); Classeur.validerPage(x.page); }
    rafraichir();
  });

  window.addEventListener('hashchange', routeur);
  window.addEventListener('resize', function () { if (Classeur.anim) Classeur.finir(); });
  routeur();
})();
