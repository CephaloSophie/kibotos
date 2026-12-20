/* Kibôtos · Arcade — « La borne ».
   Thème de l'application mobile : HTML, CSS et JS simples, sans module ni framework.
   L'écran répond tout de suite ; ajouts, favoris et lots partent au serveur par window.KB. */
(function () {
  'use strict';

  var K = window.KIBOTOS;
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduced = function () { return RM.matches; };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ================================================================
     Données (copie de travail de window.KIBOTOS)
     ================================================================ */
  var SERIE = K.series.find(function (s) { return s.id === K.currentSeriesId; }) || K.series[0];
  var CARDS = K.cards.map(function (c) { return Object.assign({}, c, { favorites: c.favorites.slice() }); });
  var BY = new Map(CARDS.map(function (c) { return [c.index, c]; }));
  var FAVS = K.favorites;
  var ROWS = SERIE.binder.rows, COLS = SERIE.binder.cols, PER = ROWS * COLS;
  var PAGES = Math.ceil(CARDS.length / PER);
  var TODAY = K.today;
  var THEMES = new Map(K.binderThemes.map(function (t) { return [t.key, t]; }));

  var state = {
    credits: 0,
    mark: true,               // « Marquer les pages complètes »
    lastPage: 1,
    filters: { vue: 'toutes', tri: 'numero', dir: 'asc', fav: '', q: '' },
    lot: [],                  // [{ index, n }] — la dernière saisie en tête
    menuSel: null,
  };

  /* ================================================================
     Formats (à la française)
     ================================================================ */
  var NF2 = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var NF0 = new Intl.NumberFormat('fr-FR');
  var eur = function (v) { return NF2.format(v) + ' €'; };
  var pad = function (n, w) { return String(n).padStart(w || 3, '0'); };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  };
  // Le « 5 » de Pixelify se lit « S » : tout chiffre passe en VT323, même au fil d'une phrase.
  var nums = function (s) { return String(s).replace(/\d+(?:[ \u00a0\u202f,]\d+)*/g, '<span class="n">$&</span>'); };
  var fold = function (s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'").toLowerCase(); };
  var src = function (c) { return K.imageBase + c.image; };
  var dateFr = function (d) { return d ? d.split('-').reverse().join('/') : '—'; };
  var plural = function (n, one, many) { return NF0.format(n) + ' ' + (n > 1 ? many : one); };

  function totals() {
    var t = { catalogue: CARDS.length, distinct: 0, qty: 0, singles: 0, dupCards: 0, dupCopies: 0, value: 0 };
    CARDS.forEach(function (c) {
      if (c.qty <= 0) return;
      t.distinct++; t.qty += c.qty; t.value += c.price * c.qty;
      if (c.qty > 1) { t.dupCards++; t.dupCopies += c.qty; } else t.singles++;
    });
    t.extra = t.qty - t.distinct;
    t.missing = t.catalogue - t.distinct;
    t.pct = Math.round(t.distinct / t.catalogue * 100);
    return t;
  }

  function pageCards(n) { return CARDS.slice((n - 1) * PER, n * PER); }
  function pageInfo(n) {
    var cs = pageCards(n);
    var owned = cs.filter(function (c) { return c.qty > 0; }).length;
    return { page: n, owned: owned, slots: cs.length, status: owned === cs.length ? 'complete' : owned === 0 ? 'empty' : 'partial' };
  }
  function pageStats() {
    var s = { complete: 0, partial: 0, empty: 0 };
    for (var p = 1; p <= PAGES; p++) s[pageInfo(p).status]++;
    return s;
  }
  function nextMissing(from, dir) {
    dir = dir || 1;
    for (var i = 1; i <= PAGES; i++) {
      var p = ((from - 1 + dir * i) % PAGES + PAGES) % PAGES + 1;
      if (pageInfo(p).status !== 'complete') return p;
    }
    return null;
  }

  /* ================================================================
     Icônes : pixel art 16 × 16, écrit en clair.
     '#' = trait (couleur courante) · '+' = ombre (40 %) · '*' = accent (--ic2)
     ================================================================ */
  var PIX = {
    palette: [
      '................', '.....######.....', '...##......##...', '..#..**..++..#..',
      '.#...**..++...#.', '.#.............#', '#..++..........#', '#..++.....###..#',
      '#.........#.#..#', '#.........###..#', '#..**..........#', '.#.**.........#.',
      '..#.........##..', '...##....###....', '.....####.......', '................'],
    camera: [
      '................', '.....#####......', '....#+++++#.....', '.##############.',
      '.#............#.', '.#....####..*.#.', '.#...#****#...#.', '.#..#**++**#..#.',
      '.#..#*+..+*#..#.', '.#..#**++**#..#.', '.#...#****#...#.', '.#....####....#.',
      '.#............#.', '.##############.', '................', '................'],
    borne: [
      '................', '..############..', '..#**********#..', '..############..',
      '..#..........#..', '..#.########.#..', '..#.#++++++#.#..', '..#.#++++++#.#..',
      '..#.#++++++#.#..', '..#.########.#..', '.##############.', '.#..#....*.*..#.',
      '.##############.', '..#...####...#..', '..#...#..#...#..', '..############..'],
    etagere: [
      '................', '................', '.####.###.......', '.#++#.#+#..####.',
      '.#**#.#*#..#++#.', '.#++#.#+#..#**#.', '.#++#.#+#..#++#.', '.#++#.#+#..#++#.',
      '.#++#.#+#..#++#.', '.#++#.#+#..#++#.', '.#++#.#+#..#++#.', '.####.###..####.',
      '################', '.##..........##.', '.##..........##.', '................'],
    classeur: [
      '................', '..############..', '.*#..........#..', '..#.##.##.##.#..',
      '..#.##.##.##.#..', '.*#.##.##.##.#..', '..#..........#..', '..#.##.##.##.#..',
      '.*#.##.##.##.#..', '..#.##.##.##.#..', '..#..........#..', '.*#.##.##.##.#..',
      '..#.##.##.##.#..', '..#.##.##.##.#..', '..############..', '................'],
    cartes: [
      '................', '.....#########..', '.....#+++++++#..', '...#########+#..',
      '...#.......#+#..', '...#.#####.#+#..', '...#.#+++#.#+#..', '...#.#+++#.#+#..',
      '...#.#####.#+#..', '...#.......#+#..', '...#.#####.#+#..', '...#.......###..',
      '...#.###...#....', '...#.......#....', '...#########....', '................'],
    piece: [
      '................', '.....######.....', '...##******##...', '..#****##****#..',
      '..#****##****#..', '.#*****##*****#.', '.#**########**#.', '.#**########**#.',
      '.#*****##*****#.', '.#*****##*****#.', '..#****##****#..', '..#**********#..',
      '...##******##...', '.....######.....', '................', '................'],
    doublons: [
      '................', '..########......', '..#++++++#......', '..#++++++#......',
      '..#++++########.', '..#++++#******#.', '..#++++#******#.', '..#++++#******#.',
      '..#++++#******#.', '..#++++#******#.', '..######******#.', '.......#******#.',
      '.......#******#.', '.......########.', '................', '................'],
    coeur: [
      '................', '................', '..###.....###...', '.#***#...#***#..',
      '#*****#.#*****#.', '#******#******#.', '#*************#.', '#*************#.',
      '.#***********#..', '..#*********#...', '...#*******#....', '....#*****#.....',
      '.....#***#......', '......#*#.......', '.......#........', '................'],
    presse: [
      '................', '......####......', '..####+##+####..', '..#..######..#..',
      '..#..........#..', '..#..........#..', '..#.......**.#..', '..#......**..#..',
      '..#.**..**...#..', '..#..****....#..', '..#...**.....#..', '..#..........#..',
      '..#.####.###.#..', '..#..........#..', '..############..', '................'],
    echange: [
      '................', '.........#......', '.........##.....', '..##########....',
      '..##########....', '.........##.....', '.........#......', '................',
      '................', '......#.........', '.....##.........', '....##########..',
      '....##########..', '.....##.........', '......#.........', '................'],
    sablier: [
      '................', '..############..', '...#........#...', '...#********#...',
      '....#******#....', '.....#****#.....', '......#**#......', '.......##.......',
      '......#..#......', '.....#....#.....', '....#..**..#....', '...#..****..#...',
      '...#********#...', '..############..', '................', '................'],
    livre: [
      '................', '...##########...', '...#+#......#...', '...#+#.####.#...',
      '...#+#......#...', '...#+#.####.#...', '...#+#......#...', '...#+#......#...',
      '...#+#......#...', '...#+#......#...', '...#+#......#...', '...#+#......#...',
      '...##########...', '...#+*******#...', '...##########...', '................'],
    disquette: [
      '................', '.############...', '.#+#......#+##..', '.#+#...##.#++##.',
      '.#+#...##.#+++#.', '.#+#......#+++#.', '.#++######++++#.', '.#++++++++++++#.',
      '.#+##########+#.', '.#+#********#+#.', '.#+#........#+#.', '.#+#********#+#.',
      '.#+#........#+#.', '.#+#********#+#.', '.##############.', '................'],
    etoile: [
      '................', '................', '.......#........', '......#*#.......',
      '......#*#.......', '.....#***#......', '######***######.', '.#***********#..',
      '..#*********#...', '...#*******#....', '...#*******#....', '..#***#.#***#...',
      '..#**#...#**#...', '.#**#.....#**#..', '.###.......###..', '................'],
    loupe: [
      '................', '...######.......', '..#++++++#......', '.#++....++#.....',
      '.#+......+#.....', '.#+......+#.....', '.#+......+#.....', '.#++....++#.....',
      '..#++++++#......', '...######.......', '........###.....', '.........###....',
      '..........###...', '...........###..', '............##..', '................'],
    manette: [
      '................', '......####......', '.....#****#.....', '.....#*+**#.....',
      '.....#****#.....', '......####......', '.......##.......', '.......##.......',
      '.......##.......', '..############..', '.#++++++++++++#.', '.#+**+++++++++#.',
      '.#++++++++++++#.', '..############..', '................', '................'],
    dip: [
      '................', '................', '................', '................',
      '################', '#++++++++++++++#', '#++**++##++**++#', '#++**++##++**++#',
      '#++##++**++##++#', '#++##++**++##++#', '#++++++++++++++#', '################',
      '..#..#....#..#..', '..#..#....#..#..', '................', '................'],
    grille: [
      '................', '***.***.***.###.', '***.***.***.###.', '***.***.***.###.',
      '................', '***.***.###.###.', '***.***.###.###.', '***.***.###.###.',
      '................', '***.###.***.###.', '***.###.***.###.', '***.###.***.###.',
      '................', '###.###.###.+++.', '###.###.###.+++.', '###.###.###.+++.'],
    question: [
      '................', '................', '.....######.....', '....########....',
      '...###....###...', '...###....###...', '..........###...', '.........###....',
      '........###.....', '.......###......', '.......###......', '................',
      '.......###......', '.......###......', '................', '................'],
    tri: [
      '................', '................', '.##########..#..', '.##########..#..',
      '.............#..', '.########....#..', '.########....#..', '.............#..',
      '.######......#..', '.######....#####', '............###.', '.####........#..',
      '.####...........', '................', '................', '................'],
    droite: [
      '................', '................', '.....#..........', '.....##.........',
      '.....###........', '.....####.......', '.....#####......', '.....######.....',
      '.....######.....', '.....#####......', '.....####.......', '.....###........',
      '.....##.........', '.....#..........', '................', '................'],
    plus: [
      '................', '................', '................', '.......##.......',
      '.......##.......', '.......##.......', '.......##.......', '...##########...',
      '...##########...', '.......##.......', '.......##.......', '.......##.......',
      '.......##.......', '................', '................', '................'],
    moins: [
      '................', '................', '................', '................',
      '................', '................', '................', '...##########...',
      '...##########...', '................', '................', '................',
      '................', '................', '................', '................'],
    croix: [
      '................', '................', '................', '...##......##...',
      '...###....###...', '....###..###....', '.....######.....', '......####......',
      '......####......', '.....######.....', '....###..###....', '...###....###...',
      '...##......##...', '................', '................', '................'],
    coche: [
      '................', '................', '................', '............##..',
      '...........###..', '..........###...', '.........###....', '..##....###.....',
      '..###..###......', '...######.......', '....####........', '.....##.........',
      '................', '................', '................', '................'],
    gemme: [
      '................', '................', '...##########...', '..#**+****+**#..',
      '.#**+******+**#.', '################', '.#*+********+*#.', '..#*+******+*#..',
      '...#*+****+*#...', '....#*+**+*#....', '.....#*++*#.....', '......#**#......',
      '.......##.......', '................', '................', '................'],
    pile: [
      '................', '................', '...##########...', '...#********#...',
      '..############..', '..#**********#..', '.##############.', '.#************#.',
      '.##############.', '.#++++++++++++#.', '.##############.', '.#++++++++++++#.',
      '.##############.', '................', '................', '................'],
  };
  // Les quatre flèches viennent d'un seul dessin, retourné ou transposé.
  (function () {
    var r = PIX.droite;
    PIX.gauche = r.map(function (row) { return row.split('').reverse().join(''); });
    PIX.bas = r.map(function (_, y) { return r.map(function (row) { return row[y]; }).join(''); });
    PIX.haut = PIX.bas.slice().reverse();
  })();

  function runs(rows, ch, dx, dy) {
    var d = '';
    rows.forEach(function (row, y) {
      for (var x = 0; x < row.length; x++) {
        if (row[x] !== ch) continue;
        var s = x;
        while (x < row.length && row[x] === ch) x++;
        d += 'M' + (s + (dx || 0)) + ' ' + (y + (dy || 0)) + 'h' + (x - s) + 'v1h' + (s - x) + 'z';
        x--;
      }
    });
    return d;
  }
  function buildSprite() {
    var out = '';
    Object.keys(PIX).forEach(function (name) {
      var rows = PIX[name];
      out += '<symbol id="i-' + name + '" viewBox="0 0 16 16">' +
        '<path d="' + runs(rows, '+') + '" fill="currentColor" opacity=".42"/>' +
        '<path d="' + runs(rows, '*') + '" style="fill:var(--ic2,currentColor)"/>' +
        '<path d="' + runs(rows, '#') + '" fill="currentColor"/></symbol>';
    });
    $('#sprite').innerHTML = out;
  }
  var ic = function (name, cls) {
    return '<svg class="ic ' + (cls || '') + '" aria-hidden="true" focusable="false"><use href="#i-' + name + '"/></svg>';
  };

  /* ================================================================
     Mot-symbole KIBÔTOS, dessiné au pixel : bandes de couleur par rangée,
     comme les frontons peints des années 80.
     ================================================================ */
  var GLYPHS = {
    K: ['XX..XX', 'XX.XX.', 'XXXX..', 'XXX...', 'XXXX..', 'XX.XX.', 'XX..XX'],
    I: ['XX', 'XX', 'XX', 'XX', 'XX', 'XX', 'XX'],
    B: ['XXXXX.', 'XX..XX', 'XX..XX', 'XXXXX.', 'XX..XX', 'XX..XX', 'XXXXX.'],
    O: ['.XXXX.', 'XX..XX', 'XX..XX', 'XX..XX', 'XX..XX', 'XX..XX', '.XXXX.'],
    T: ['XXXXXX', '..XX..', '..XX..', '..XX..', '..XX..', '..XX..', '..XX..'],
    S: ['.XXXXX', 'XX....', 'XX....', '.XXXX.', '....XX', '....XX', 'XXXXX.'],
  };
  function logoSVG() {
    var word = ['K', 'I', 'B', 'Ô', 'T', 'O', 'S'];
    var H = 10, x = 0, cells = [], hat = [];
    word.forEach(function (ch, i) {
      var g = GLYPHS[ch === 'Ô' ? 'O' : ch];
      var w = g[0].length;
      g.forEach(function (row, y) { for (var c = 0; c < w; c++) if (row[c] === 'X') cells.push([x + c, y + 3]); });
      if (ch === 'Ô') { hat.push([x + 2, 0], [x + 3, 0], [x + 1, 1], [x + 4, 1]); }
      x += w + (i < word.length - 1 ? 1 : 0);
    });
    var W = x;
    var bands = ['#fff6c8', '#ffe27a', '#ffd23f', '#ffb347', '#ff8a5c', '#ff6aa0', '#ff5ccf'];
    var shadow = cells.concat(hat).map(function (p) { return 'M' + (p[0] + 1) + ' ' + (p[1] + 1) + 'h1v1h-1z'; }).join('');
    var body = bands.map(function (col, b) {
      var d = cells.filter(function (p) { return p[1] === b + 3; }).map(function (p) { return 'M' + p[0] + ' ' + p[1] + 'h1v1h-1z'; }).join('');
      return '<path d="' + d + '" fill="' + col + '"/>';
    }).join('');
    var hats = hat.map(function (p) { return 'M' + p[0] + ' ' + p[1] + 'h1v1h-1z'; }).join('');
    return '<svg class="logo-svg" viewBox="0 0 ' + (W + 1) + ' ' + (H + 1) + '" shape-rendering="crispEdges" aria-hidden="true">' +
      '<path d="' + shadow + '" fill="#3b1163"/>' + body + '<path d="' + hats + '" fill="#52e5ff"/></svg>';
  }

  /* ================================================================
     Adresses
     ================================================================ */
  function parse() {
    var h = location.hash.replace(/^#\/?/, '');
    var i = h.indexOf('?');
    var path = i < 0 ? h : h.slice(0, i);
    var qs = i < 0 ? '' : h.slice(i + 1);
    var parts = path.split('/').filter(Boolean);
    var q = {};
    new URLSearchParams(qs).forEach(function (v, k) { q[k] = v; });
    var r = { name: parts[0] || '', parts: parts, q: q };
    if (['accueil', 'series', 'classeurs', 'cartes', 'ajout'].indexOf(r.name) >= 0) return r;
    if (r.name === 'classeur') {
      var n = parseInt(parts[1] || '1', 10);
      r.page = isNaN(n) ? 1 : Math.min(PAGES, Math.max(1, n));
      return r;
    }
    if (r.name === 'carte') {
      var c = parseInt(parts[1], 10);
      if (BY.has(c)) { r.card = c; return r; }
    }
    return null;
  }
  function hashOf(r, q) {
    var path = '#/' + r.name + (r.name === 'classeur' ? '/' + r.page : r.name === 'carte' ? '/' + r.card : '');
    var qs = Object.keys(q || {}).filter(function (k) { return q[k] !== undefined && q[k] !== null && q[k] !== ''; })
      .map(function (k) { return k + '=' + encodeURIComponent(q[k]); }).join('&');
    return path + (qs ? '?' + qs : '');
  }
  var depth = function () { return (history.state && history.state.d) || 0; };
  function go(hash, extra) {
    history.pushState(Object.assign({ d: depth() + 1 }, extra || {}), '', hash);
    route();
  }
  function replace(hash) {
    history.replaceState(history.state, '', hash);
    route();
  }

  var cur = null;       // l'écran affiché
  var screen, layer, toastEl;

  function route() {
    var r = parse();
    if (!r) { history.replaceState(history.state, '', '#/accueil'); r = parse(); }
    var key = r.name + '/' + (r.page || r.card || '');
    var changed = !cur || cur.key !== key;
    r.key = key;
    var prev = cur;
    cur = r;
    if (r.name === 'classeur') state.lastPage = r.page;
    if (r.name === 'cartes' && changed) {
      // Arriver par « Doublons » ou « Favoris » repart d'une recherche vide : sinon la vue semble fausse.
      if (r.q.vue || r.q.fav !== undefined) state.filters.q = '';
      if (r.q.vue) state.filters.vue = r.q.vue;
      if (r.q.fav !== undefined) state.filters.fav = r.q.fav;
    }
    if (changed) renderScreen(r, prev);
    syncOverlays(r);
    syncPanel();
  }

  /* ================================================================
     Rendu des écrans
     ================================================================ */
  var VIEWS = {};

  function renderScreen(r, prev) {
    screen.className = 'screen is-' + r.name;
    screen.innerHTML = '<div class="view">' + VIEWS[r.name](r) + '</div>';
    screen.scrollTop = 0;
    if (MOUNT[r.name]) MOUNT[r.name](r);
    if (prev) wipe(); // le premier affichage n'a pas besoin de balayage
    document.title = TITLES[r.name] + ' · Kibôtos Arcade';
  }
  var TITLES = { accueil: 'Accueil', series: 'Mes séries', classeurs: 'Mes classeurs', classeur: 'Classeur', cartes: 'Mes cartes', carte: 'Fiche', ajout: 'Ajouter des cartes' };

  // Balayage du canon à électrons : le nouvel écran se dévoile de haut en bas.
  function wipe() {
    if (reduced()) return;
    var w = document.createElement('div');
    w.className = 'wipe';
    w.setAttribute('aria-hidden', 'true');
    $('#crt').appendChild(w);
    w.addEventListener('animationend', function (e) { if (e.target === w) w.remove(); });
    setTimeout(function () { w.remove(); }, 900);
  }

  /* ---------- Accueil : le tableau des scores ---------- */
  VIEWS.accueil = function () {
    var t = totals();
    var owned = CARDS.filter(function (c) { return c.qty > 0; });
    var priciest = owned.slice().sort(function (a, b) { return b.price - a.price || a.index - b.index; })[0];
    var most = owned.slice().sort(function (a, b) { return b.qty - a.qty || b.price - a.price || a.index - b.index; })[0];
    var last = owned.slice().sort(function (a, b) {
      return (b.lastAt || '').localeCompare(a.lastAt || '') || (b.firstAt || '').localeCompare(a.firstAt || '') || b.index - a.index;
    })[0];
    // Groupé par tranches au-delà de 8 exemplaires (KB.repartition) : une barre par quantité ne tient plus.
    var tranches = KB.repartition(owned);
    var maxN = Math.max.apply(null, [1].concat(tranches.map(function (x) { return x.n; })));
    var segs = 28, lit = Math.round(t.distinct / t.catalogue * segs);
    var nextP = nextMissing(0, 1) || 1;
    var nextInfo = pageInfo(nextP);

    var scoreRow = function (icon, label, val, fmt, extra) {
      return '<li class="score">' + ic(icon, 's-ic') + '<span class="s-lbl">' + label + '</span><span class="s-dots" aria-hidden="true"></span>' +
        '<b class="s-val" data-count="' + val + '" data-fmt="' + (fmt || 'int') + '">' + (fmt === 'eur' ? eur(val) : NF0.format(val)) + '</b>' + (extra || '') + '</li>';
    };
    var piece = function (tag, c, stat) {
      return '<a class="piece" href="#/carte/' + c.index + '">' +
        '<span class="p-tag">' + tag + '</span>' +
        '<span class="p-art"><img src="' + src(c) + '" alt="" width="63" height="88"></span>' +
        '<span class="p-name">' + esc(c.name) + '</span><b class="p-stat">' + stat + '</b></a>';
    };
    // Une case par carte tant que la plus longue barre en compte 24 au plus ; au-delà, une case
    // en vaut plusieurs, sinon les cases n'auraient plus un pixel.
    var unite = Math.max(1, Math.ceil(maxN / 24));
    var bars = '';
    tranches.forEach(function (x) {
      var cases = Math.ceil(x.n / unite);
      bars += '<li class="bar"><span class="b-k">×' + x.court + '</span><span class="b-track"><span class="b-fill" style="--n:' + Math.max(1, cases) + ';width:' + Math.min(100, cases * unite / maxN * 100) + '%"></span></span><b class="b-v">' + x.n + '</b></li>';
    });

    var ici = K.mesClasseurs.find(function (x) { return x.courant; }) || K.mesClasseurs[0];
    return '' +
      '<button class="classeur-affiche" type="button" data-kb="choisir-classeur" aria-haspopup="dialog">' +
        '<span class="ca-dos" aria-hidden="true" style="background:' + ici.fond + ';color:' + ici.couverture.ink + '">' + esc(SERIE.code) + '</span>' +
        '<span class="ca-txt"><small>Classeur affiché' + (SERIE.accueil === K.niveau ? ' · celui de l’accueil' : '') + '</small><b>' + esc(K.niveauTitre) + '</b></span>' +
        '<span class="ca-go">Changer' + ic('droite') + '</span></button>' +
      '<section class="hero" aria-labelledby="hero-t">' +
        '<p class="hud"><span class="chip-1p">1P</span><span class="hud-s">' + esc(SERIE.name) + '</span><span class="hud-c">' + esc(SERIE.code) + ' · ' + esc(SERIE.setNumber || SERIE.code) + '</span></p>' +
        '<h1 id="hero-t" class="hi-lbl">Cartes différentes</h1>' +
        '<p class="hi-num"><b data-count="' + t.distinct + '">' + t.distinct + '</b><span class="hi-of">/' + t.catalogue + '</span>' +
          '<span class="hi-pct"><b data-count="' + t.pct + '">' + t.pct + '</b> %</span></p>' +
        '<div class="meter" role="img" aria-label="Progression : ' + t.pct + ' %">' +
          Array.from({ length: segs }, function (_, i) { return '<i class="' + (i < lit ? 'on' : '') + '" style="--i:' + i + '"></i>'; }).join('') +
        '</div>' +
        '<p class="hero-foot">' + nums(plural(t.missing, 'manquante', 'manquantes')) + ' pour finir la série</p>' +
      '</section>' +

      '<section class="block" aria-labelledby="sc-t">' +
        '<h2 class="ttl" id="sc-t"><span>Meilleurs scores</span></h2>' +
        '<ul class="scores">' +
          scoreRow('pile', 'Exemplaires', t.qty) +
          scoreRow('doublons', 'Cartes en double', t.dupCards) +
          scoreRow('echange', 'Exemplaires en trop', t.extra) +
          scoreRow('question', 'Manquantes', t.missing) +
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
        '<span class="ct-t">' + nums('Page ' + nextP + ' sur ' + PAGES + ' · ' + plural(nextInfo.slots - nextInfo.owned, 'carte manquante', 'cartes manquantes')) + '</span></span>' +
        ic('droite', 'ct-ic') +
      '</a>';
  };

  function countUp(root) {
    var els = $$('[data-count]', root);
    if (reduced()) return;
    var t0 = performance.now(), dur = 900;
    els.forEach(function (el) { el.dataset.final = el.textContent; });
    function tick(now) {
      var p = Math.min(1, (now - t0) / dur);
      // Les chiffres défilent par paliers, comme un compteur de borne.
      var e = Math.floor((1 - Math.pow(1 - p, 3)) * 24) / 24;
      els.forEach(function (el) {
        var v = Number(el.dataset.count) * e;
        el.textContent = p >= 1 ? el.dataset.final : el.dataset.fmt === 'eur' ? eur(v) : NF0.format(Math.round(v));
      });
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* ---------- Mes séries : la salle des bornes ---------- */
  function lum(hex) {
    var h = hex.replace('#', '');
    return [0, 2, 4].map(function (i) {
      var c = parseInt(h.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    }).reduce(function (s, c, i) { return s + c * [0.2126, 0.7152, 0.0722][i]; }, 0);
  }
  function glowOf(t) { return lum(t.from) > lum(t.accent) ? t.from : t.accent; } // la plus lumineuse : lisible sur l'écran noir

  /* « Mes séries » (une borne par série) et « Mes classeurs » (une par fois) : la même salle. */
  function salle(liste, classeurs) {
    var cab = function (s) {
      var t = THEMES.get(s.theme) || THEMES.get('classique');
      var v = s.voir;
      var pct = Math.round(s.owned / s.total * 100);
      var segs = 10, lit = Math.round(pct / 100 * segs);
      return '<li><a class="cab" href="#/classeur/1"' + (s.kb ? ' data-kb="' + s.kb + '"' : '') + ' style="--from:' + t.from + ';--to:' + t.to + ';--cink:' + t.ink + ';--cacc:' + t.accent + ';--glow:' + glowOf(t) + ';--kb-matiere:' + s.matiere + '"' +
        ' aria-label="' + esc(KB.libelleClasseur(s)) + '">' +
        '<span class="cab-box" aria-hidden="true">' +
          '<span class="cab-marq"><span>' + (v.code ? esc(s.code) : '') + '</span></span>' +
          '<span class="cab-scr">' + (v.pourcentage ? '<b>' + pct + '<small>%</small></b>' : '<b></b>') + '<span class="cab-bar">' +
            Array.from({ length: segs }, function (_, i) { return '<i class="' + (i < lit ? 'on' : '') + '"></i>'; }).join('') +
          '</span></span>' +
          '<span class="cab-deck"><i class="st"></i><i class="b1"></i><i class="b2"></i></span>' +
          '<span class="cab-door"><i></i><i></i></span>' +
          (s.fois ? '<span class="cab-runs">' + s.fois + '</span>' : '') +
          (pct >= 100 ? '<span class="cab-clear">' + ic('etoile') + '</span>' : '') +
        '</span>' +
        '<span class="cab-name">' + esc(s.titre) + '</span>' +
        (s.sous ? '<span class="cab-alias">' + esc(s.sous) + '</span>' : '') +
        (v.cartes ? '<span class="cab-meta"><b>' + s.owned + '</b><span>/' + s.total + '</span></span>' : '') +
        (v.valeur ? '<span class="cab-meta"><span>' + KB.eur(s.valueEur || 0) + '</span></span>' : '') +
      '</a></li>';
    };
    var n = liste.length;
    var compte = classeurs ? KB.texteClasseurs() : '';
    return '' +
      '<header class="scr-head"><h1 class="ttl-xl">' + (classeurs ? 'Mes classeurs' : 'Mes séries') + '</h1>' +
        '<p class="sub">' + nums((classeurs ? 'La salle : une borne par classeur, à sa couverture. ' : 'La salle : une borne par série suivie, à sa couleur. ') + n + (n > 1 ? ' bornes.' : ' borne.')) + '</p>' +
        (classeurs ? (compte ? '<p class="sub">' + nums(esc(compte)) + '.</p>' : '') + '<p class="sub"><a class="lnk" href="#/classeurs" data-kb="couvertures">Choisir les couvertures</a></p>' : '') +
      '</header>' +
      '<ul class="hall">' + liste.map(cab).join('') + '</ul>';
  }
  VIEWS.series = function () { return salle(K.mesSeries, false); };
  VIEWS.classeurs = function () { return salle(K.mesClasseurs, true); };

  /* ---------- Classeur ---------- */
  VIEWS.classeur = function (r) {
    return '' +
      '<div class="binder">' +
        '<header class="b-head">' +
          '<div class="b-title"><p class="stage" id="stageNo"></p><p class="b-serie">' + SERIE.code + ' · ' + esc(SERIE.name) + '</p></div>' +
          '<span class="b-actions"><button class="svc carre" type="button" data-kb="reglages-classeur" aria-haspopup="dialog" aria-label="Ce classeur : couverture, format, pochettes vides">' + ic('palette') + '</button>' +
          '<button class="svc" type="button" data-act="reglages" aria-label="Les pages du classeur (mode service)">' + ic('dip') + '<span>Pages</span></button></span>' +
        '</header>' +
        '<div class="b-stage" id="bStage"><div class="pockets" id="pockets" style="--rows:' + ROWS + ';--cols:' + COLS + '"></div></div>' +
        '<footer class="b-foot">' +
          '<button class="pg" type="button" data-act="prev" aria-label="Page précédente">' + ic('gauche') + '</button>' +
          '<div class="pg-mid"><p class="pg-lbl" id="pgLbl" aria-live="polite"></p><div class="pg-dots" id="pgDots" aria-hidden="true"></div></div>' +
          '<button class="pg" type="button" data-act="next" aria-label="Page suivante">' + ic('droite') + '</button>' +
        '</footer>' +
      '</div>';
  };

  function pocketsHTML(n) {
    var cs = pageCards(n);
    var out = '';
    for (var i = 0; i < PER; i++) {
      var c = cs[i];
      if (!c) { out += '<span class="pk void" aria-hidden="true"></span>'; continue; }
      if (c.qty > 0) {
        out += '<a class="pk own" href="#/carte/' + c.index + '" aria-label="' + esc(c.name) + ', n° ' + c.index + (c.qty > 1 ? ', ' + c.qty + ' exemplaires' : '') + '">' +
          '<img src="' + src(c) + '" alt="" width="63" height="88">' +
          (c.qty > 1 ? '<span class="qty">×' + c.qty + '</span>' : '') + '</a>';
      } else {
        out += '<a class="pk miss" href="#/carte/' + c.index + '" data-kb-poche="' + c.index + '" aria-label="Pochette vide : n° ' + c.index + ', ' + esc(c.name) + ' (manquante)">' +
          ic('question', 'pk-q') + '<span class="pk-no">' + pad(c.index) + '</span></a>';
      }
    }
    return out;
  }

  function paintBinder(n, celebrate) {
    var info = pageInfo(n);
    var clear = state.mark && info.status === 'complete';
    var pk = $('#pockets');
    pk.innerHTML = pocketsHTML(n);
    pk.classList.toggle('clear', clear);
    var old = $('.plaque', $('#bStage'));
    if (old) old.remove();
    if (clear) {
      pk.insertAdjacentHTML('beforeend', '<p class="plaque' + (celebrate ? ' play' : '') + '">' + ic('etoile', 'pl-st') + '<span>Page complète</span>' + ic('etoile', 'pl-st') + '</p>');
    }
    $('#stageNo').innerHTML = 'Page ' + pad(n, 2);
    $('#pgLbl').innerHTML = nums('Page ' + n + ' sur ' + PAGES) + '<span class="pg-st">' + (info.owned + '/' + info.slots) + '</span>';
    var dots = '';
    for (var p = 1; p <= PAGES; p++) {
      dots += '<i class="' + pageInfo(p).status + (p === n ? ' now' : '') + '"></i>';
    }
    $('#pgDots').innerHTML = dots;
    if (layer.querySelector('.sheet')) paintMap();
  }

  // Tourner la page : l'image se défait en pixels dans le sens du geste,
  // une traînée de phosphore en tête, puis la nouvelle page se recompose.
  var turning = false;
  function turn(delta, target) {
    if (cur.name !== 'classeur' || turning) return;
    var n = target || cur.page + delta;
    if (n < 1 || n > PAGES) { bump(delta); return; }
    if (n === cur.page) return;
    var dir = n > cur.page ? 1 : -1;
    cur.page = n; state.lastPage = n;
    cur.key = 'classeur/' + n;
    history.replaceState(history.state, '', hashOf(cur, cur.q));
    KB.effet('page');
    var celebrate = state.mark && pageInfo(n).status === 'complete';
    var pk = $('#pockets');
    if (reduced() || !pk) { paintBinder(n, false); return; }
    turning = true;
    pixelWipe(pk, dir, function () { paintBinder(n, celebrate); }, function () { turning = false; });
  }
  function bump(delta) {
    var pk = $('#pockets');
    if (!pk || reduced()) return;
    pk.classList.remove('bump-l', 'bump-r');
    void pk.offsetWidth;
    pk.classList.add(delta > 0 ? 'bump-r' : 'bump-l');
    toast(delta > 0 ? 'Dernière page du classeur' : 'Première page du classeur');
  }

  function pixelWipe(el, dir, swap, done) {
    var rect = el.getBoundingClientRect();
    var cv = document.createElement('canvas');
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(rect.width * dpr); cv.height = Math.round(rect.height * dpr);
    cv.className = 'px-wipe';
    cv.setAttribute('aria-hidden', 'true');
    el.appendChild(cv);
    var ctx = cv.getContext('2d');
    var cell = 12, cols = Math.ceil(rect.width / cell), rows = Math.ceil(rect.height / cell);
    var order = [];
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
      var fx = x / Math.max(1, cols - 1);
      // Page suivante : la nouvelle page arrive par la droite, comme le doigt qui la pousse.
      order.push({ x: x, y: y, t: (dir > 0 ? 1 - fx : fx) * 0.72 + Math.random() * 0.28 });
    }
    var TRAIL = 0.1, D1 = 190, D2 = 230;
    function paint(p, covering) {
      ctx.clearRect(0, 0, cv.width, cv.height);
      order.forEach(function (o) {
        var inside = o.t < p;
        var edge = o.t >= p - TRAIL && o.t < p;
        var fill = null;
        if (covering) {
          if (edge) fill = o.y % 2 ? '#52e5ff' : '#ff5ccf';
          else if (inside) fill = o.y % 2 ? '#0b0e1d' : '#0e1226';
        } else {
          if (edge) fill = o.y % 2 ? '#ff5ccf' : '#52e5ff';
          else if (!inside) fill = o.y % 2 ? '#0b0e1d' : '#0e1226';
        }
        if (!fill) return;
        ctx.fillStyle = fill;
        ctx.fillRect(Math.floor(o.x * cell * dpr), Math.floor(o.y * cell * dpr), Math.ceil(cell * dpr), Math.ceil(cell * dpr));
      });
    }
    var t0 = performance.now(), phase = 1;
    function frame(now) {
      if (phase === 1) {
        var p = Math.min(1 + TRAIL, (now - t0) / D1 * (1 + TRAIL));
        paint(p, true);
        if (p >= 1 + TRAIL) { swap(); el.appendChild(cv); phase = 2; t0 = now; }
        requestAnimationFrame(frame);
      } else {
        var q = Math.min(1 + TRAIL, (now - t0) / D2 * (1 + TRAIL));
        paint(q, false);
        if (q >= 1 + TRAIL) { cv.remove(); done(); return; }
        requestAnimationFrame(frame);
      }
    }
    requestAnimationFrame(frame);
  }

  /* ---------- Mode service (réglages du classeur) ---------- */
  function sheetHTML() {
    return '' +
      '<div class="sheet-back" data-act="close-sheet"></div>' +
      '<section class="sheet" role="dialog" aria-modal="true" aria-labelledby="svc-t" tabindex="-1">' +
        '<header class="sh-head"><div><p class="sh-k">Test · réglages</p><h2 class="sh-t" id="svc-t">Service mode</h2></div>' +
          '<button class="x" type="button" data-act="close-sheet" aria-label="Fermer les réglages">' + ic('croix') + '</button></header>' +
        '<div class="sh-body">' +
          '<div class="dip-row">' +
            '<div class="dip-txt"><p class="dip-lbl" id="dip-l">Marquer les pages complètes</p><p class="dip-sub">Liseré doré et plaque « Page complète ».</p></div>' +
            '<button class="dip" type="button" role="switch" aria-labelledby="dip-l" aria-checked="' + state.mark + '" data-act="toggle-mark">' +
              '<span class="dip-slot"><span class="dip-knob"></span></span><span class="dip-state"></span></button>' +
          '</div>' +
          '<div class="map-head"><h3 class="sh-sub">Carte des pages</h3><p class="map-sum" id="mapSum"></p></div>' +
          '<div class="map" id="map"></div>' +
        '</div>' +
        '<footer class="sh-foot"><button class="btn btn-cyan wide" type="button" data-act="next-missing" id="nextMiss"></button></footer>' +
      '</section>';
  }
  function paintMap() {
    var s = pageStats();
    var plur = function (n, one, many) { return '<b>' + n + '</b> ' + (n > 1 ? many : one); };
    $('#mapSum').innerHTML = plur(s.complete, 'complète', 'complètes') + ' · ' + plur(s.partial, 'incomplète', 'incomplètes') + ' · ' + plur(s.empty, 'vide', 'vides');
    var html = '';
    for (var p = 1; p <= PAGES; p++) {
      var info = pageInfo(p), cs = pageCards(p);
      var gauge = cs.map(function (c) { return '<i class="' + (c.qty > 0 ? 'on' : '') + '"></i>'; }).join('');
      var st = info.status === 'complete' ? ic('etoile', 'mp-star') : '<span class="mp-f">' + info.owned + '/' + info.slots + '</span>';
      var lbl = { complete: 'complète', partial: 'incomplète', empty: 'vide' }[info.status];
      html += '<button type="button" class="mp ' + info.status + (p === cur.page ? ' here' : '') + '" data-page="' + p + '" aria-label="Page ' + p + ' : ' + info.owned + ' sur ' + info.slots + ', ' + lbl + '"' + (p === cur.page ? ' aria-current="page"' : '') + '>' +
        '<span class="mp-top"><span class="mp-n">' + pad(p, 2) + '</span>' + st + '</span><span class="mp-g">' + gauge + '</span></button>';
    }
    $('#map').innerHTML = html;
    var nm = nextMissing(cur.page, 1);
    var b = $('#nextMiss');
    b.innerHTML = ic('question') + '<span>Aller à la prochaine manquante</span>' + (nm ? '<small>Page ' + nm + '</small>' : '');
    b.disabled = !nm;
  }

  /* ---------- Mes cartes ---------- */
  var VUES = [
    { id: 'toutes', label: 'Toutes', icon: 'cartes', test: function () { return true; } },
    { id: 'possedees', label: 'Possédées', icon: 'coche', test: function (c) { return c.qty > 0; } },
    { id: 'manquantes', label: 'Manquantes', icon: 'question', test: function (c) { return c.qty === 0; } },
    { id: 'double', label: 'En double', icon: 'doublons', test: function (c) { return c.qty > 1; } },
  ];
  var TRIS = [
    { id: 'numero', label: 'Numéro', dir: 'asc' },
    { id: 'valeur', label: 'Valeur', dir: 'desc' },
    { id: 'quantite', label: 'Quantité', dir: 'desc' },
    { id: 'date', label: 'Date', dir: 'desc' },
  ];
  var FAVOPTS = [{ id: '', name: 'Toutes les cartes' }].concat(FAVS.map(function (f) { return { id: f.id, name: f.name }; }));

  function filtered() {
    var f = state.filters;
    var vue = VUES.find(function (v) { return v.id === f.vue; }) || VUES[0];
    var q = fold(f.q.trim());
    var qn = q.match(/^0*(\d+)(?:\s*\/\s*[A-Za-z0-9]*)?$/);
    var list = CARDS.filter(function (c) {
      if (!vue.test(c)) return false;
      if (f.fav && c.favorites.indexOf(f.fav) < 0) return false;
      if (!q) return true;
      if (qn) return String(c.index) === qn[1] || c.number.indexOf(q) === 0;
      return fold(c.name).indexOf(q) >= 0;
    });
    var key = {
      numero: function (c) { return c.index; },
      valeur: function (c) { return c.price; },
      quantite: function (c) { return c.qty; },
      date: function (c) { return c.lastAt ? Date.parse(c.lastAt) : -Infinity; },
    }[f.tri];
    var s = f.dir === 'asc' ? 1 : -1;
    list.sort(function (a, b) {
      var ka = key(a), kb = key(b);
      if (ka === kb) return a.index - b.index;
      if (f.tri === 'date' && (ka === -Infinity || kb === -Infinity)) return ka === -Infinity ? 1 : -1;
      return ka < kb ? -s : s;
    });
    return list;
  }
  function activeCheats() {
    var f = state.filters, n = 0;
    if (f.vue !== 'toutes') n++;
    if (f.tri !== 'numero' || f.dir !== 'asc') n++;
    if (f.fav) n++;
    return n;
  }

  VIEWS.cartes = function () {
    return '' +
      '<header class="scr-head row"><h1 class="ttl-xl">Mes cartes</h1><p class="count" aria-live="polite"><b id="nRes">0</b> <span id="nResL">cartes</span></p></header>' +
      '<label class="search">' + ic('loupe', 'se-ic') +
        '<input id="q" type="search" autocomplete="off" spellcheck="false" enterkeyhint="search" placeholder="Nom ou numéro (' + esc(K.exemple) + ')" aria-label="Rechercher une carte par nom ou numéro" value="' + esc(state.filters.q) + '">' +
        '<span class="caret" aria-hidden="true"></span></label>' +
      '<div class="cheatbar">' +
        '<button class="cheat-btn" type="button" data-act="cheats" aria-controls="cheats" aria-expanded="false">' + ic('manette') + '<span>Filtres et tri</span><b class="cheat-n" id="cheatN">0</b></button>' +
        '<p class="cheat-sum" id="cheatSum"></p>' +
      '</div>' +
      '<section class="cheats" id="cheats" aria-label="Codes de triche : filtres et tri" hidden></section>' +
      '<button class="lien-histo" type="button" data-kb="historique" aria-haspopup="dialog">' + ic('sablier') + '<span>Historique : ajouts, échanges, ventes</span></button>' +
      '<ul class="grid" id="grid"></ul>';
  };

  function cheatsHTML() {
    var f = state.filters;
    var t = totals();
    var counts = { toutes: t.catalogue, possedees: t.distinct, manquantes: t.missing, double: t.dupCards };
    var tri = TRIS.find(function (x) { return x.id === f.tri; });
    var fav = FAVOPTS.find(function (x) { return x.id === f.fav; }) || FAVOPTS[0];
    var favCount = f.fav ? CARDS.filter(function (c) { return c.favorites.indexOf(f.fav) >= 0; }).length : null;
    return '' +
      '<p class="ch-k">Vue · choisissez votre joueur</p>' +
      '<div class="roster" role="radiogroup" aria-label="Vue">' +
        VUES.map(function (v) {
          var on = v.id === f.vue;
          return '<button type="button" role="radio" aria-checked="' + on + '" class="fighter' + (on ? ' sel' : '') + '" data-vue="' + v.id + '">' +
            ic(v.icon, 'fg-ic') + '<span class="fg-t"><span class="fg-l">' + v.label + '</span><b class="fg-n">' + counts[v.id] + '</b></span></button>';
        }).join('') +
      '</div>' +
      '<div class="opt">' +
        '<button type="button" class="opt-a" data-act="tri" data-step="-1" aria-label="Tri précédent">' + ic('gauche') + '</button>' +
        '<button type="button" class="opt-v" data-act="tri" data-step="1" aria-label="Tri : ' + tri.label + ' (changer)"><span class="opt-k">Tri</span><span class="ov"><span>' + tri.label + '</span></span></button>' +
        '<button type="button" class="opt-a" data-act="tri" data-step="1" aria-label="Tri suivant">' + ic('droite') + '</button>' +
        '<button type="button" class="opt-d" data-act="dir" aria-label="' + (f.dir === 'asc' ? 'Ordre croissant (inverser)' : 'Ordre décroissant (inverser)') + '">' + ic(f.dir === 'asc' ? 'haut' : 'bas') + '</button>' +
      '</div>' +
      '<div class="opt opt-fav">' +
        '<button type="button" class="opt-a" data-act="fav" data-step="-1" aria-label="Liste précédente">' + ic('gauche') + '</button>' +
        '<button type="button" class="opt-v" data-act="fav" data-step="1" aria-label="Liste de favoris : ' + esc(fav.name) + ' (changer)"><span class="opt-k">Liste de favoris</span><span class="ov">' + (f.fav ? ic('coeur') : '') + '<span>' + esc(fav.name) + (favCount !== null ? ' · ' + nums(favCount) : '') + '</span></span></button>' +
        '<button type="button" class="opt-a" data-act="fav" data-step="1" aria-label="Liste suivante">' + ic('droite') + '</button>' +
      '</div>' +
      '<div class="ch-foot"><button type="button" class="btn btn-ghost" data-act="reset-cheats"' + (activeCheats() ? '' : ' disabled') + '>' + ic('croix') + 'Désactiver</button>' +
        '<button type="button" class="btn btn-mag" data-act="cheats">' + ic('coche') + 'Fermer</button></div>';
  }

  function paintGrid() {
    var list = filtered();
    var f = state.filters;
    $('#nRes').textContent = NF0.format(list.length);
    $('#nResL').textContent = list.length > 1 ? 'cartes' : 'carte';
    var vue = VUES.find(function (v) { return v.id === f.vue; });
    var tri = TRIS.find(function (x) { return x.id === f.tri; });
    var fav = FAVOPTS.find(function (x) { return x.id === f.fav; });
    $('#cheatSum').innerHTML = esc(vue.label) + ' · ' + esc(tri.label.toLowerCase()) + (f.dir === 'asc' ? ' croissant' : ' décroissant') + (f.fav ? ' · ' + esc(fav.name) : '');
    var n = activeCheats();
    $('#cheatN').textContent = n;
    $('#cheatN').classList.toggle('on', n > 0);
    var g = $('#grid');
    if (!list.length) {
      g.innerHTML = '<li class="empty-res">' + ic('question') + '<p><b>Game over.</b> Aucune carte ne répond à ces codes.</p></li>';
      return;
    }
    g.innerHTML = list.map(function (c) {
      var own = c.qty > 0;
      var stat = f.tri === 'valeur' ? eur(c.price) : f.tri === 'date' ? (c.lastAt ? dateFr(c.lastAt).slice(0, 5) : '—') : '';
      return '<li><a class="tc' + (own ? ' own' : ' miss') + '" href="#/carte/' + c.index + '" aria-label="' + esc(c.name) + ', n° ' + c.index + (own ? ', ' + c.qty + (c.qty > 1 ? ' exemplaires' : ' exemplaire') : ', manquante') + '">' +
        '<span class="tc-art">' + (own
          ? '<img src="' + src(c) + '" alt="" width="63" height="88" loading="lazy" decoding="async">' + (c.qty > 1 ? '<span class="qty">×' + c.qty + '</span>' : '')
          : ic('question', 'pk-q') + '<span class="pk-no">' + pad(c.index) + '</span>') +
          (c.favorites.length ? '<span class="tc-fav">' + ic('coeur') + '</span>' : '') +
        '</span>' +
        '<span class="tc-cap"><b>' + pad(c.index) + '</b><span>' + esc(c.name) + '</span></span>' +
        (stat ? '<span class="tc-stat">' + stat + '</span>' : '') +
      '</a></li>';
    }).join('');
  }

  /* ---------- Fiche carte : le profil du joueur ---------- */
  VIEWS.carte = function (r) {
    var c = BY.get(r.card);
    var prev = BY.get(c.index - 1), next = BY.get(c.index + 1);
    var own = c.qty > 0;
    var pips = '';
    for (var i = 0; i < Math.min(c.qty, 10); i++) pips += '<i></i>';
    var favNames = FAVS.filter(function (f) { return c.favorites.indexOf(f.id) >= 0; });
    var isFav = favNames.length > 0;
    return '' +
      '<nav class="f-nav" aria-label="Cartes voisines">' +
        (prev ? '<a class="f-step" data-replace data-kb-carte="precedente" href="#/carte/' + prev.index + '" aria-label="Carte précédente : n° ' + prev.index + '">' + ic('gauche') + '<span>' + pad(prev.index) + '</span></a>' : '<span class="f-step off"></span>') +
        '<p class="f-pos"><span class="f-k">Profil</span><span>' + nums('Carte ' + c.index + ' sur ' + CARDS.length) + '</span></p>' +
        (next ? '<a class="f-step" data-replace data-kb-carte="suivante" href="#/carte/' + next.index + '" aria-label="Carte suivante : n° ' + next.index + '"><span>' + pad(next.index) + '</span>' + ic('droite') + '</a>' : '<span class="f-step off"></span>') +
      '</nav>' +
      '<h1 class="f-name">' + esc(c.name) + '</h1>' +
      '<div class="f-top">' +
        '<figure class="f-art' + (own ? '' : ' locked') + '"><img src="' + src(c) + '" alt="' + esc(c.name) + ', carte n° ' + c.number + '" width="63" height="88">' +
          (own ? '' : '<figcaption class="lock">' + ic('question') + '<span>Manquante</span></figcaption>') + '</figure>' +
        '<dl class="f-stats">' +
          '<div class="st"><dt>Numéro</dt><dd class="num">' + c.number + '</dd></div>' +
          '<div class="st"><dt>Valeur</dt><dd class="num yel">' + eur(c.price) + '</dd></div>' +
          '<div class="st"><dt>Exemplaires</dt><dd class="num" id="fQty">' + (own ? '×' + c.qty : '0') + '</dd>' + (own ? '<dd class="pips" aria-hidden="true">' + pips + '</dd>' : '') + '</div>' +
          '<div class="st"><dt>Rareté</dt><dd class="rar">' + esc(c.rarity) + '</dd></div>' +
        '</dl>' +
      '</div>' +
      '<div class="f-actions">' +
        '<button type="button" class="btn btn-yel" data-act="add-copy">' + ic('plus') + '<span>Ajouter un exemplaire</span></button>' +
        '<button type="button" class="btn btn-fav' + (isFav ? ' on' : '') + '" data-act="fav-toggle" aria-pressed="' + isFav + '">' + ic('coeur') + '<span>Favori</span></button>' +
      '</div>' +
      ((c.qtyTotale || c.qty) ? '<div class="f-actions f-actions--seul"><button type="button" class="btn ceder" data-kb="ceder:' + c.index + '" aria-haspopup="dialog">' + ic('echange') + '<span>Échanger, donner, vendre…</span></button></div>' : '') +
      '<dl class="f-more">' +
        '<div><dt>Illustration</dt><dd>' + esc(c.illustrator) + '</dd></div>' +
        '<div><dt>Première arrivée</dt><dd>' + nums(dateFr(c.firstAt)) + '</dd></div>' +
        '<div><dt>Dernière arrivée</dt><dd>' + nums(dateFr(c.lastAt)) + '</dd></div>' +
        '<div><dt>Favoris</dt><dd>' + (favNames.length ? favNames.map(function (f) { return '<span class="chip">' + ic('coeur') + esc(f.name) + '</span>'; }).join(' ') : 'Dans aucune liste') + '</dd></div>' +
        '<div><dt>Classeur</dt><dd><a class="lnk" href="#/classeur/' + Math.ceil(c.index / PER) + '">' + nums('Page ' + Math.ceil(c.index / PER) + ' sur ' + PAGES + ', pochette ' + (((c.index - 1) % PER) + 1)) + '</a></dd></div>' +
      '</dl>';
  };

  /* ---------- Ajout : insert coin ---------- */
  VIEWS.ajout = function () {
    return '' +
      '<header class="a-head"><h1 class="coin-t">Insert coin</h1><p class="sub">Ajouter des cartes · ' + esc(SERIE.name) + ' (' + SERIE.code + ')</p></header>' +
      '<div class="entry">' +
        '<label class="a-lbl" for="addq">Numéro ou nom de la carte</label>' +
        '<div class="a-field" data-kb-champ>' + ic('piece', 'af-ic') +
          '<input id="addq" type="text" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="' + esc(K.exemple + ', ' + K.exempleIndex + ' ou ' + K.exempleNom) + '" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="sugg">' +
          '<button type="button" class="a-ok" data-act="add-first" aria-label="Ajouter la première suggestion au lot">' + ic('plus') + '</button>' +
          '<button type="button" class="a-cam" data-kb="camera" aria-label="Lire une carte avec la caméra">' + ic('camera') + '</button>' +
        '</div>' +
        '<ul class="sugg" id="sugg" role="listbox" aria-label="Suggestions" hidden></ul>' +
      '</div>' +
      '<div class="lot-head"><h2 class="ttl"><span>Le lot</span></h2><p class="lot-c" id="lotC"></p></div>' +
      '<ol class="lot" id="lot"></ol>' +
      '<div class="a-foot"><button type="button" class="btn btn-yel wide" data-act="validate" id="validate">' + ic('coche') + '<span>Valider le lot</span></button></div>';
  };

  function paintLot(flash) {
    var lot = state.lot;
    var total = lot.reduce(function (s, l) { return s + l.n; }, 0);
    var charge = KB.booster.charge(lot, 'n'), max = KB.booster.max();
    $('#lotC').innerHTML = KB.booster.repetitions()
      ? '<b>' + charge + '</b>/' + max + ' ' + KB.booster.unite(max) + ' · <b>' + lot.length + '</b> ' + (lot.length > 1 ? 'cartes' : 'carte')
      : '<b>' + charge + '</b>/' + max + ' ' + KB.booster.unite(max) + ' · <b>' + total + '</b> ' + (total > 1 ? 'exemplaires' : 'exemplaire');
    // Dix fentes au départ, une de plus à chaque carte, jamais au-delà du booster.
    var fentes = Math.min(max, Math.max(10, lot.length + (KB.booster.plein(lot, 'n') ? 0 : 1)));
    var html = '';
    for (var i = 0; i < Math.max(fentes, lot.length); i++) {
      var l = lot[i];
      if (!l) {
        html += '<li class="slot empty"><span class="sl-rk">' + pad(i + 1, 2) + '</span><span class="sl-dash">' + (i === lot.length ? 'Prochaine carte ici' : '— — —') + '</span></li>';
        continue;
      }
      var c = BY.get(l.index);
      html += '<li class="slot fill' + (i === 0 && flash ? ' flash' : '') + '">' +
        '<span class="sl-rk">' + pad(i + 1, 2) + '</span>' +
        '<img class="sl-img" src="' + src(c) + '" alt="" width="63" height="88">' +
        '<span class="sl-info"><b>' + esc(c.name) + '</b><span>' + c.number + ' · ' + (c.qty ? 'déjà ×' + c.qty : 'nouvelle') + '</span></span>' +
        '<span class="sl-q">' +
          '<button type="button" class="q-b" data-act="lot-minus" data-i="' + c.index + '" aria-label="' + (l.n > 1 ? 'Un de moins' : 'Retirer du lot') + ' : ' + esc(c.name) + '">' + ic(l.n > 1 ? 'moins' : 'croix') + '</button>' +
          '<b class="q-n" aria-label="' + l.n + ' exemplaires">' + l.n + '</b>' +
          '<button type="button" class="q-b" data-act="lot-plus" data-i="' + c.index + '" aria-label="Un de plus : ' + esc(c.name) + '">' + ic('plus') + '</button>' +
        '</span></li>';
    }
    $('#lot').innerHTML = html;
    $('#validate').disabled = !lot.length;
  }

  function addToLot(index) {
    var i = state.lot.findIndex(function (l) { return l.index === index; });
    var c = BY.get(index);
    if (!KB.booster.accepte(state.lot, 'n', i < 0)) { toast(KB.booster.refus()); return false; }
    if (i >= 0) {
      var l = state.lot.splice(i, 1)[0];
      l.n++;
      state.lot.unshift(l);
    } else {
      state.lot.unshift({ index: index, n: 1 });
    }
    KB.effet('ajout');
    paintLot(true);
    toast(c.name + ' · ' + c.number + ' entre dans le lot');
    return true;
  }

  function suggestions(q) {
    q = fold(q.trim());
    if (!q) return [];
    var m = q.match(/^0*(\d+)(?:\s*\/\s*[A-Za-z0-9]*)?$/);
    if (m) {
      var n = parseInt(m[1], 10);
      var exact = BY.get(n);
      var rest = CARDS.filter(function (c) { return c !== exact && String(c.index).indexOf(m[1]) === 0; });
      return (exact ? [exact] : []).concat(rest).slice(0, 6);
    }
    var starts = [], has = [];
    CARDS.forEach(function (c) {
      var nm = fold(c.name);
      if (nm.indexOf(q) === 0) starts.push(c); else if (nm.indexOf(q) > 0) has.push(c);
    });
    return starts.concat(has).slice(0, 6);
  }
  function paintSugg() {
    var input = $('#addq'), box = $('#sugg');
    var list = suggestions(input.value);
    if (!input.value.trim()) { box.hidden = true; input.setAttribute('aria-expanded', 'false'); return; }
    box.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    box.innerHTML = list.length ? list.map(function (c, i) {
      return '<li role="option" aria-selected="' + (i === 0) + '"><button type="button" class="sg' + (i === 0 ? ' first' : '') + '" data-act="sugg" data-i="' + c.index + '">' +
        '<img src="' + src(c) + '" alt="" width="63" height="88"><span class="sg-no">' + c.number + '</span><span class="sg-nm">' + esc(c.name) + '</span>' +
        '<span class="sg-q">' + (c.qty ? '×' + c.qty : 'nouvelle') + '</span></button></li>';
    }).join('') : '<li class="sg-none">' + nums('Aucune carte : essayez un numéro (1 à ' + CARDS.length + ') ou un autre nom.') + '</li>';
  }

  /* ================================================================
     Montage (événements propres à un écran)
     ================================================================ */
  var MOUNT = {};
  MOUNT.accueil = function () { countUp(screen); };
  MOUNT.classeur = function (r) {
    paintBinder(r.page, false);
    var stage = $('#bStage');
    var x0 = null, y0 = 0, moved = false;
    stage.addEventListener('pointerdown', function (e) { x0 = e.clientX; y0 = e.clientY; moved = false; });
    stage.addEventListener('pointermove', function (e) { if (x0 !== null && Math.abs(e.clientX - x0) > 10) moved = true; });
    stage.addEventListener('pointerup', function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = null;
      // Seuls les gestes franchement horizontaux tournent la page.
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) turn(dx < 0 ? 1 : -1);
    });
    stage.addEventListener('pointercancel', function () { x0 = null; });
    stage.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  };
  MOUNT.cartes = function () {
    paintGrid();
    var q = $('#q');
    q.addEventListener('input', function () { state.filters.q = q.value; paintGrid(); });
  };
  MOUNT.ajout = function () {
    paintLot(false);
    // La caméra remplit le même lot que la saisie.
    KB.lecteur.brancher({
      ajouter: function (c) { return addToLot(c.index) ? undefined : 'plein'; },
      retirer: function (c) { retirerDuLot(c.index); },
      valider: validerLot
    });
    var input = $('#addq');
    input.addEventListener('input', paintSugg);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); addFirst(); }
      if (e.key === 'Escape') { input.value = ''; paintSugg(); }
    });
  };
  function addFirst() {
    var input = $('#addq');
    var list = suggestions(input.value);
    if (!list.length) { toast(input.value.trim() ? 'Aucune carte ne correspond' : 'Tapez un numéro ou un nom'); return; }
    if (addToLot(list[0].index)) { input.value = ''; paintSugg(); input.focus(); }
  }

  /* ================================================================
     Calques : menu SELECT STAGE, mode service, codes de triche
     ================================================================ */
  function syncOverlays(r) {
    var wantMenu = r.q.menu === '1';
    var wantSheet = r.name === 'classeur' && r.q.reglages === '1';
    var hasMenu = !!layer.querySelector('.menu');
    var hasSheet = !!layer.querySelector('.sheet');
    if (!wantMenu && hasMenu) closeLayer('.menu');
    if (!wantSheet && hasSheet) closeLayer('.sheet, .sheet-back');
    if (wantSheet && !hasSheet) {
      layer.insertAdjacentHTML('beforeend', sheetHTML());
      paintMap();
      setTimeout(function () { var sh = $('.sheet'); if (sh) sh.focus({ preventScroll: true }); }, 30);
    }
    if (wantMenu && !hasMenu) openMenu();
    if (r.name === 'cartes') {
      var open = r.q.filtres === '1';
      var box = $('#cheats');
      var btn = $('.cheat-btn');
      if (box) {
        if (open && box.hidden) { box.innerHTML = cheatsHTML(); box.hidden = false; box.classList.add('enter'); }
        if (!open) box.hidden = true;
        btn.setAttribute('aria-expanded', String(open));
        btn.classList.toggle('on', open);
      }
    }
    screen.inert = wantMenu;
  }
  function closeLayer(sel) {
    $$(sel, layer).forEach(function (el) {
      if (reduced()) { el.remove(); return; }
      el.classList.add('leaving');
      setTimeout(function () { el.remove(); }, 200);
    });
  }
  function setFlag(flag, on) {
    var q = Object.assign({}, cur.q);
    if (on) { q[flag] = '1'; go(hashOf(cur, q), { overlay: flag }); return; }
    delete q[flag];
    if (history.state && history.state.overlay === flag) history.back();
    else replace(hashOf(cur, q));
  }

  /* ---------- SELECT STAGE ---------- */
  var MENU_MAIN = [
    { id: 'accueil', icon: 'borne', label: 'Accueil', meta: function (t) { return t.distinct + '/' + t.catalogue; }, go: function () { return '#/accueil'; } },
    { id: 'series', icon: 'etagere', label: 'Mes séries', meta: function () { return K.series.length + (K.series.length > 1 ? ' séries' : ' série'); }, go: function () { return '#/series'; } },
    { id: 'classeurs', icon: 'classeur', label: 'Mes classeurs', meta: function () { return K.mesClasseurs.length + (K.mesClasseurs.length > 1 ? ' classeurs' : ' classeur'); }, go: function () { return '#/classeurs'; } },
    { id: 'cartes', icon: 'cartes', label: 'Mes cartes', meta: function (t) { return t.catalogue + ' cartes'; }, go: function () { return '#/cartes'; } },
  ];
  // Doublons et favoris sont des filtres de « Mes cartes » ; échanges et historique vivent sur la fiche et dans « Mes cartes ».
  var MENU_BONUS = [
    { id: 'catalogue', icon: 'livre', label: 'Catalogue des séries', kb: 'catalogue' },
    { id: 'reglages', icon: 'dip', label: 'Réglages', kb: 'reglages' },
  ];
  function openMenu() {
    var t = totals();
    var here = cur.name === 'carte' ? 'cartes' : cur.name === 'classeur' ? 'classeurs' : cur.name;
    var html = '' +
      '<section class="menu" role="dialog" aria-modal="true" aria-labelledby="menu-t">' +
        '<header class="m-head"><h2 class="m-title" id="menu-t">Choisir un écran</h2>' +
          '<p class="m-help">Touchez un écran — ou la croix pour choisir, puis <b class="kA">A</b></p></header>' +
        '<div class="m-sec"><h3 class="m-k">Catalogue et réglages</h3><div class="m-bonus">' +
          MENU_BONUS.map(function (b) {
            return '<button type="button" class="tile sm" data-tile="' + b.id + '"' + (b.go ? ' data-go="' + b.go + '"' : ' data-k="' + esc(b.kb) + '"') + '>' + ic(b.icon, 't-ic') + '<span class="t-l">' + b.label + '</span></button>';
          }).join('') +
        '</div></div>' +
        '<div class="m-sec"><h3 class="m-k">Vos écrans</h3><div class="m-main">' +
          MENU_MAIN.map(function (m, i) {
            return '<button type="button" class="tile lg' + (m.id === here ? ' here' : '') + '" data-tile="' + m.id + '" data-go="' + m.go() + '">' +
              ic(m.icon, 't-ic') + '<span class="t-tx"><span class="t-l">' + m.label + '</span><span class="t-m">' + m.meta(t) + '</span></span>' +
              (m.id === here ? '<span class="t-here">Ici</span>' : '') + '</button>';
          }).join('') +
        '</div>' +
        '<button type="button" class="tile coin-tile' + (here === 'ajout' ? ' here' : '') + '" data-tile="ajout" data-go="#/ajout">' + ic('piece', 't-ic') +
          '<span class="t-tx"><span class="t-l">Insert coin</span><span class="t-m">Ajouter des cartes</span></span></button></div>' +
      '</section>';
    layer.insertAdjacentHTML('beforeend', html);
    var sel = here === 'ajout' ? 'ajout' : here;
    selectTile(sel);
  }
  function selectTile(id) {
    var tiles = $$('.menu [data-tile]');
    tiles.forEach(function (t) { t.classList.toggle('sel', t.dataset.tile === id); });
    state.menuSel = id;
    var el = $('.menu [data-tile="' + id + '"]');
    if (el) el.focus({ preventScroll: false });
  }
  function moveCursor(dir) {
    var tiles = $$('.menu [data-tile]');
    var from = $('.menu .sel') || tiles[0];
    var a = from.getBoundingClientRect();
    var ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    var best = null, bestD = Infinity;
    tiles.forEach(function (t) {
      if (t === from) return;
      var b = t.getBoundingClientRect();
      var bx = b.left + b.width / 2, by = b.top + b.height / 2;
      var dx = bx - ax, dy = by - ay;
      var ok = dir === 'left' ? dx < -4 : dir === 'right' ? dx > 4 : dir === 'up' ? dy < -4 : dy > 4;
      if (!ok) return;
      var main = dir === 'left' || dir === 'right' ? Math.abs(dx) : Math.abs(dy);
      var cross = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx);
      var d = main + cross * 2.2;
      if (d < bestD) { bestD = d; best = t; }
    });
    if (best) selectTile(best.dataset.tile);
  }
  function activateTile(el) {
    if (!el) return;
    // Le menu se referme d'abord : la feuille du noyau s'ouvre sur l'écran, pas sur le menu.
    if (el.dataset.k) { var k = el.dataset.k; setFlag('menu', false); KB.aller(k); return; }
    var target = el.dataset.go;
    // On ferme le menu en remplaçant son entrée d'historique par la destination.
    var d = depth();
    history.replaceState({ d: d }, '', target);
    route();
  }

  /* ================================================================
     Panneau de commande
     ================================================================ */
  var DPAD_LABEL = { accueil: 'Écrans', series: 'Écrans', classeurs: 'Écrans', classeur: 'Pages', cartes: 'Vues', carte: 'Cartes', ajout: 'Écrans' };
  var ORDER = ['accueil', 'series', 'classeurs', 'cartes'];

  function syncPanel() {
    var menu = cur.q.menu === '1';
    $('#lblDpad').textContent = menu ? 'Curseur' : DPAD_LABEL[cur.name];
    $('#lblA').textContent = menu ? 'OK' : 'Menu';
    $('#lblB').textContent = menu || cur.q.reglages || cur.q.filtres ? 'Fermer' : 'Retour';
    $('#btnA').setAttribute('aria-label', menu ? 'A — entrer dans l’écran choisi' : 'A — ouvrir le menu');
    $('#btnB').setAttribute('aria-label', menu ? 'B — fermer le menu' : 'B — retour');
    $('#btnA').setAttribute('aria-expanded', String(menu));
    document.body.classList.toggle('menu-open', menu);
    document.body.classList.toggle('on-ajout', cur.name === 'ajout');
    $('#credit').textContent = pad(Math.min(99, state.credits), 2);
  }

  function pressFx(el) {
    if (!el) return;
    el.classList.remove('hit');
    void el.offsetWidth;
    el.classList.add('hit');
    setTimeout(function () { el.classList.remove('hit'); }, 160);
  }

  function dpad(dir) {
    pressFx($('.dp.' + dir));
    if (cur.q.menu === '1') { moveCursor(dir); return; }
    var sheet = $('.sheet .sh-body');
    var h = dir === 'left' || dir === 'right';
    var step = dir === 'left' || dir === 'up' ? -1 : 1;
    if (cur.name === 'classeur') {
      if (h) { turn(step); return; }
      var p = nextMissing(cur.page, step);
      if (p) turn(0, p); else toast('Toutes les pages sont complètes');
      return;
    }
    if (!h) {
      var sc = sheet || screen;
      sc.scrollBy({ top: step * sc.clientHeight * 0.6, behavior: reduced() ? 'auto' : 'smooth' });
      return;
    }
    if (cur.name === 'carte') {
      var c = BY.get(cur.card + step);
      if (c) replace('#/carte/' + c.index); else toast(step > 0 ? 'Dernière carte de la série' : 'Première carte de la série');
      return;
    }
    if (cur.name === 'cartes') {
      var i = VUES.findIndex(function (v) { return v.id === state.filters.vue; });
      state.filters.vue = VUES[(i + step + VUES.length) % VUES.length].id;
      refreshCheats();
      toast('Vue : ' + VUES.find(function (v) { return v.id === state.filters.vue; }).label);
      return;
    }
    var k = ORDER.indexOf(cur.name);
    if (k < 0) k = 0;
    var nx = ORDER[(k + step + ORDER.length) % ORDER.length];
    replace('#/' + nx);
  }

  function btnA() {
    pressFx($('#btnA'));
    if (cur.q.menu === '1') { activateTile($('.menu .sel')); return; }
    setFlag('menu', true);
  }
  function back() {
    pressFx($('#btnB'));
    if (cur.q.menu === '1') return setFlag('menu', false);
    if (cur.q.reglages) return setFlag('reglages', false);
    if (cur.q.filtres) return setFlag('filtres', false);
    if (depth() > 0) { history.back(); return; }
    // Fiche ouverte directement (lien, rechargement) : on revient à la liste des cartes.
    if (cur.name === 'carte') { replace('#/cartes'); return; }
    if (cur.name !== 'accueil') { replace('#/accueil'); return; }
    toast('Vous êtes déjà à l’accueil');
  }
  function insertCoin() {
    var coin = $('#coin');
    if (!reduced()) {
      coin.classList.remove('drop');
      void coin.offsetWidth;
      coin.classList.add('drop');
    }
    if (cur.name === 'ajout' && cur.q.menu !== '1') { var i = $('#addq'); if (i) i.focus(); return; }
    setTimeout(function () { go('#/ajout'); }, reduced() ? 0 : 180);
  }

  function refreshCheats() {
    var box = $('#cheats');
    if (box && !box.hidden) {
      var focusKey = document.activeElement && (document.activeElement.dataset.act + ':' + (document.activeElement.dataset.step || document.activeElement.dataset.vue || ''));
      box.innerHTML = cheatsHTML();
      if (focusKey) {
        var again = $$('#cheats button').find(function (b) { return (b.dataset.act + ':' + (b.dataset.step || b.dataset.vue || '')) === focusKey; });
        if (again) again.focus({ preventScroll: true });
      }
    }
    paintGrid();
  }

  /* ================================================================
     Actions
     ================================================================ */
  var ACT = {
    reglages: function () { setFlag('reglages', true); },
    'close-sheet': function () { setFlag('reglages', false); },
    prev: function () { turn(-1); },
    next: function () { turn(1); },
    'toggle-mark': function (b) {
      state.mark = !state.mark;
      b.setAttribute('aria-checked', String(state.mark));
      paintBinder(cur.page, state.mark);
    },
    'next-missing': function () {
      var p = nextMissing(cur.page, 1);
      if (!p) return;
      setFlag('reglages', false);
      setTimeout(function () { turn(0, p); }, reduced() ? 0 : 60);
    },
    cheats: function () { setFlag('filtres', cur.q.filtres !== '1'); },
    tri: function (b) {
      var i = TRIS.findIndex(function (x) { return x.id === state.filters.tri; });
      var t = TRIS[(i + Number(b.dataset.step) + TRIS.length) % TRIS.length];
      state.filters.tri = t.id; state.filters.dir = t.dir;
      refreshCheats();
    },
    dir: function () { state.filters.dir = state.filters.dir === 'asc' ? 'desc' : 'asc'; refreshCheats(); },
    fav: function (b) {
      var i = FAVOPTS.findIndex(function (x) { return x.id === state.filters.fav; });
      state.filters.fav = FAVOPTS[(i + Number(b.dataset.step) + FAVOPTS.length) % FAVOPTS.length].id;
      refreshCheats();
    },
    'reset-cheats': function () {
      state.filters.vue = 'toutes'; state.filters.tri = 'numero'; state.filters.dir = 'asc'; state.filters.fav = '';
      refreshCheats();
      toast('Codes désactivés');
    },
    'add-copy': function () {
      var c = BY.get(cur.card);
      KB.ajouterExemplaire(c);
      c.qty++;
      c.firstAt = c.firstAt || TODAY;
      c.lastAt = TODAY;
      state.credits++;
      var y = screen.scrollTop;
      screen.innerHTML = '<div class="view">' + VIEWS.carte(cur) + '</div>';
      screen.scrollTop = y;
      var art = $('.f-art');
      if (art && !reduced()) art.insertAdjacentHTML('beforeend', '<span class="oneup" aria-hidden="true">1UP</span>');
      syncPanel();
      toast(c.name + ' : ×' + c.qty);
    },
    'fav-toggle': function () {
      var c = BY.get(cur.card), id = FAVS[0] && FAVS[0].id;
      if (!id) { toast('Créez d’abord une liste de favoris'); return; }
      if (!KB.peutFavori(c)) return;
      var i = c.favorites.indexOf(id);
      KB.favori(c, id, i < 0);
      if (i >= 0) c.favorites.splice(i, 1); else c.favorites.push(id);
      var y = screen.scrollTop;
      screen.innerHTML = '<div class="view">' + VIEWS.carte(cur) + '</div>';
      screen.scrollTop = y;
      var fb = $('.btn-fav'); if (fb) fb.focus({ preventScroll: true });
      toast(i >= 0 ? 'Retirée de « ' + FAVS[0].name + ' »' : 'Ajoutée à « ' + FAVS[0].name + ' »');
    },
    'add-first': addFirst,
    sugg: function (b) {
      if (addToLot(Number(b.dataset.i))) { var input = $('#addq'); input.value = ''; paintSugg(); input.focus(); }
    },
    'lot-plus': function (b) { addToLot(Number(b.dataset.i)); },
    'lot-minus': function (b) { retirerDuLot(Number(b.dataset.i)); },
    validate: function () { validerLot(); },
  };

  function retirerDuLot(index) {
    var i = state.lot.findIndex(function (l) { return l.index === index; });
    if (i < 0) return;
    if (state.lot[i].n > 1) state.lot[i].n--; else state.lot.splice(i, 1);
    paintLot(false);
  }
  function validerLot() {
    if (!state.lot.length) { toast('Le lot est vide'); return; }
    KB.ajouterLot(state.lot.map(function (l) { return { index: l.index, qty: l.n }; }));
    var n = 0, k = state.lot.length;
    state.lot.forEach(function (l) {
      var c = BY.get(l.index);
      c.qty += l.n; n += l.n;
      c.firstAt = c.firstAt || TODAY; c.lastAt = TODAY;
    });
    state.credits += n;
    state.lot = [];
    paintLot(false);
    syncPanel();
    celebrate('Lot validé', '+' + n + ' ' + (n > 1 ? 'exemplaires' : 'exemplaire') + ' · ' + k + ' ' + (k > 1 ? 'cartes' : 'carte'));
  }

  function celebrate(title, sub) {
    var el = document.createElement('div');
    el.className = 'bonus';
    el.setAttribute('role', 'status');
    el.innerHTML = '<p class="bn-t">' + title + '</p><p class="bn-s">' + sub + '</p>';
    $('#crt').appendChild(el);
    setTimeout(function () { el.classList.add('leaving'); }, 1700);
    setTimeout(function () { el.remove(); }, 1950);
  }

  var toastTimer = null;
  function toast(msg) {
    toastEl.innerHTML = nums(esc(msg));
    toastEl.classList.remove('show');
    void toastEl.offsetWidth;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  /* ================================================================
     Démarrage
     ================================================================ */
  function boot() {
    buildSprite();
    screen = $('#screen'); layer = $('#layer'); toastEl = $('#toast');
    $('#logo').innerHTML = logoSVG();
    $$('.dp').forEach(function (b) {
      b.innerHTML = ic({ up: 'haut', down: 'bas', left: 'gauche', right: 'droite' }[b.dataset.dir]);
      b.addEventListener('click', function () { dpad(b.dataset.dir); });
    });
    $('#btnA').addEventListener('click', btnA);
    $('#btnB').addEventListener('click', back);
    $('#coin').addEventListener('click', insertCoin);
    $('#coin').addEventListener('animationend', function () { $('#coin').classList.remove('drop'); });

    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#/"]');
      if (a) {
        e.preventDefault();
        if (a.hasAttribute('data-replace')) replace(a.getAttribute('href')); else go(a.getAttribute('href'));
        return;
      }
      var t = e.target.closest('[data-act],[data-go],[data-vue],[data-page],[data-tile]');
      if (!t) return;
      if (t.dataset.tile) { activateTile(t); return; }
      if (t.dataset.vue) { state.filters.vue = t.dataset.vue; refreshCheats(); return; }
      if (t.dataset.page) {
        var p = Number(t.dataset.page);
        setFlag('reglages', false);
        setTimeout(function () { turn(0, p); }, reduced() ? 0 : 60);
        return;
      }
      if (t.dataset.go) { go(t.dataset.go); return; }
      if (ACT[t.dataset.act]) ACT[t.dataset.act](t, e);
    });

    document.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      var map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
      if (map[e.key] && !typing) {
        // Dans la page, ↑ ↓ font défiler normalement ; dans le menu et le classeur, ils pilotent.
        if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && cur.q.menu !== '1' && cur.name !== 'classeur') return;
        e.preventDefault();
        dpad(map[e.key]);
        return;
      }
      if (e.key === 'Escape') { e.preventDefault(); back(); return; }
      if (cur.q.menu === '1' && (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('.menu')) {
        e.preventDefault();
        activateTile(e.target.closest('[data-tile]') || $('.menu .sel'));
      }
    });

    layer.addEventListener('focusin', function (e) {
      var t = e.target.closest && e.target.closest('.menu [data-tile]');
      if (t && !t.classList.contains('sel')) selectTile(t.dataset.tile);
    });
    window.addEventListener('popstate', route);
    window.addEventListener('hashchange', route);
    if (!history.state) history.replaceState({ d: 0 }, '', location.hash || '#/accueil');
    route();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
