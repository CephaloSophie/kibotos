/* Kibôtos mobile — le classeur affiché : quelle carte dans quelle pochette.
   Chargé par le noyau avant le thème. Les règles sont celles du serveur (kb/regles.js, généré) :
   le téléphone range les mêmes cartes aux mêmes places que le web, donc que le vrai classeur.

   Une pochette est un nombre qui part de 0 et court d'une page à l'autre. Un thème dessine
     KB.classeur.pochettes(p) : autant d'entrées que la page a de pochettes, une carte ou null ;
     KB.classeur.cartes(p)    : les seules cartes de la page, pour les compter ;
     KB.classeur.poche(p, i)  : l'attribut à poser sur une pochette sans carte, garnie ou non d'un nom ;
     KB.classeur.marque(c)    : le nom du tirage, quand une reverse a sa pochette à elle.
   Une telle carte est une vue de la vraie : même index, mais `qty` ne compte que ce tirage. */
(function () {
  'use strict';
  var KB = window.KB, R = window.KBRegles, esc = KB.esc;

  function serie() { return window.KIBOTOS.series[0]; }

  /** Les tirages qui ont chacun leur pochette : ceux que l'objectif demande, tous ceux de la carte sans objectif. */
  function tiragesRanges(c, but) {
    if (!but) return c.versions || [];
    var b = (c.buts || []).find(function (g) { return g.k === but; });
    var demandes = (b && b.v) || [];
    return (c.versions || []).filter(function (v) { return demandes.indexOf(v) >= 0; });
  }

  /** Ce qui se range : une entrée par carte, ou par tirage quand `printings` leur donne une pochette. */
  function entrees(printings) {
    var but = serie().but || null;
    return R.pocketEntries(KB.objectifs.cartes(), printings, function (c) { return tiragesRanges(c, but); });
  }

  var garde = null;
  /** Le rangement, recalculé quand la série, l'objectif ou le classeur change. */
  function plan() {
    var s = serie(), liste = KB.objectifs.cartes(), but = s.but || null;
    if (garde && garde.liste === liste && garde.binder === s.binder && garde.but === but) return garde;
    var rangees = entrees(s.binder.printings);
    var p = R.planPockets(rangees, R.arrangedFor(s.binder, but)), places = {};
    p.pockets.forEach(function (e, poche) { if (e >= 0 && places[rangees[e].index] === undefined) places[rangees[e].index] = poche; });
    garde = { liste: liste, binder: s.binder, but: but, entrees: rangees, plan: p, places: places, taille: s.binder.rows * s.binder.cols };
    // Cinq ou six cartes de front sur un téléphone : chaque thème retire alors ses mots des pochettes.
    document.documentElement.toggleAttribute('data-kb-serre', s.binder.cols > 4);
    return garde;
  }

  function tenus(c, version) {
    var t = KB.objectifs.tirages(c).find(function (x) { return x.nom === version; });
    return t ? t.n : 0;
  }
  /** Ce que tient une pochette : une carte (ou l'un de ses tirages), null si rien n'y est rangé. */
  function carteEn(poche) {
    var g = plan(), e = g.entrees[g.plan.pockets[poche]];
    if (!e) return null;
    var c = g.liste[e.at];
    if (!e.version) return c;
    var vue = Object.create(c);
    vue.tirage = e.version;
    vue.qty = tenus(c, e.version);
    return vue;
  }
  function cle(poche) { var g = plan(), e = g.entrees[g.plan.pockets[poche]]; return e ? e.key : null; }

  function pages() { return plan().plan.pages; }
  function pochettes(p) {
    var n = plan().taille, l = [];
    for (var i = 0; i < n; i += 1) l.push(carteEn((p - 1) * n + i));
    return l;
  }
  function tome(p) {
    var v = R.volumeOf(p, plan().plan.volumePages);
    return { tome: v.volume, page: v.page, premiere: v.first, derniere: v.last };
  }
  /** « Page 3 », ou « Tome 2 · page 3 » quand la série tient en plusieurs classeurs. */
  function etiquette(p) {
    if (plan().plan.volumes < 2) return 'Page ' + p;
    var t = tome(p);
    return 'Tome ' + t.tome + ' · page ' + t.page;
  }
  /** Le même repère, compté : « Page <b>3</b> sur 16 », « Tome 2 · page <b>3</b> sur 40 ». */
  function repere(p) {
    var t = tome(p);
    return (plan().plan.volumes < 2 ? 'Page <b>' : 'Tome ' + t.tome + ' · page <b>') + t.page + '</b> sur ' + (t.derniere - t.premiere + 1);
  }
  /** Où se range une carte : { page, pochette (à partir de 1), poche } ; null si l'objectif ne la demande pas. */
  function place(ref) {
    var g = plan(), poche = g.places[Number(ref && typeof ref === 'object' ? ref.index : ref)];
    if (poche === undefined) return null;
    return { page: Math.floor(poche / g.taille) + 1, pochette: poche % g.taille + 1, poche: poche };
  }
  /** Du plus petit au plus grand numéro d'une page, même rangée à la main ; null si rien n'y est. */
  function plage(p) {
    var l = pochettes(p).filter(Boolean).map(function (c) { return c.index; });
    return l.length ? { de: Math.min.apply(null, l), a: Math.max.apply(null, l) } : null;
  }
  /** Où en est une page : { page, cartes, garnies, reste, statut: 'complete' | 'partielle' | 'vide' }. */
  function etat(p) {
    var cs = pochettes(p).filter(Boolean);
    var garnies = cs.filter(function (c) { return c.qty > 0; }).length, reste = cs.filter(KB.objectifs.aTrouver).length;
    return { page: p, cartes: cs, garnies: garnies, reste: reste, statut: cs.length && !reste ? 'complete' : garnies ? 'partielle' : 'vide' };
  }

  /* ───────── Pochettes transparentes ─────────
     Ce qu'une pochette vide laisse voir : la même règle que seeThroughPosition (server/). */
  function auTravers(poche) {
    var g = plan(), b = g.binder;
    if (!b.transparent) return null;
    var c = carteEn(poche);
    if (c && c.qty > 0) return null;
    var p = Math.floor(poche / g.taille) + 1, t = tome(p);
    var vu = R.seeThroughPosition(p, poche % g.taille, b, function (x) { var y = carteEn(x); return !!y && y.qty > 0; }, t.premiere, t.derniere);
    return vu && { carte: carteEn(vu.pos), profondeur: vu.depth, face: vu.depth % 2 === 1 ? 'dos' : 'recto', page: vu.page };
  }

  // Le dos dessiné, sans aucun visuel venu d'ailleurs (même tracé que CardBack.jsx du web).
  var DOS_SVG = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice">' +
    '<defs><linearGradient id="f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e3a8a"/><stop offset=".55" stop-color="#172554"/><stop offset="1" stop-color="#0f172a"/></linearGradient>' +
    '<radialGradient id="g" cx="50%" cy="46%" r="52%"><stop offset="0" stop-color="#60a5fa" stop-opacity=".5"/><stop offset="1" stop-color="#60a5fa" stop-opacity="0"/></radialGradient></defs>' +
    '<rect width="100" height="140" fill="url(#f)"/><rect x="3" y="3" width="94" height="134" rx="6" fill="none" stroke="#fcd34d" stroke-width="2.5" opacity=".85"/>' +
    '<rect x="7.5" y="7.5" width="85" height="125" rx="4" fill="url(#g)"/><circle cx="50" cy="66" r="25" fill="#0b1220" stroke="#fcd34d" stroke-width="1.6"/>' +
    '<path d="M25 66a25 25 0 0 1 50 0z" fill="#38bdf8" opacity=".9"/><path d="M25 66a25 25 0 0 0 50 0z" fill="#e2e8f0" opacity=".92"/>' +
    '<rect x="25" y="64.4" width="50" height="3.2" fill="#0b1220"/><circle cx="50" cy="66" r="8.4" fill="#0b1220"/><circle cx="50" cy="66" r="5.4" fill="#f8fafc"/></svg>');
  var FONDU = [0.5, 0.36, 0.26, 0.2, 0.16];
  var FLOU = [0.4, 1.2, 2, 2.8, 3.4];

  /** Le dos des cartes de la série : le sien, sinon celui que Kibôtos dessine. */
  function dos() { return serie().dos || DOS_SVG; }

  function htmlAuTravers(poche) {
    var f = auTravers(poche);
    if (!f) return '';
    var pas = Math.min(f.profondeur, FONDU.length) - 1, points = '';
    for (var i = 0; i < Math.min(f.profondeur, 4); i += 1) points += '<i></i>';
    return '<span class="kb-fantome kb-fantome--' + f.face + '" aria-hidden="true" style="--kb-fondu:' + FONDU[pas] + ';--kb-flou:' + FLOU[pas] + 'px">' +
      '<img src="' + esc(f.face === 'dos' ? dos() : f.carte.image) + '" alt="" loading="lazy" decoding="async">' +
      '<span class="kb-fantome__points">' + points + '</span>' +
      '<span class="kb-fantome__source">' + (f.face === 'dos' ? 'dos' : 'recto') + ' · ' + esc(f.carte.number || f.carte.index) + ' · p. ' + f.page + '</span></span>';
  }

  /* Ces marques vivent dans la page du thème, pas dans l'ombre du noyau : leur style s'y pose. */
  var STYLE = '.kb-fantome{position:absolute;inset:0;z-index:2;overflow:hidden;border-radius:inherit;pointer-events:none;background:rgba(8,10,16,.28)}' +
    '.kb-fantome img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:var(--kb-fondu);filter:blur(var(--kb-flou)) saturate(.6)}' +
    '.kb-fantome--dos img{object-fit:fill}' +
    '.kb-fantome__points{position:absolute;top:4px;right:4px;display:flex;gap:2px}' +
    '.kb-fantome__points i{width:4px;height:4px;border-radius:50%;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.6)}' +
    '.kb-fantome__source{position:absolute;left:0;right:0;bottom:0;padding:1px 3px;font:600 9px/1.3 system-ui,sans-serif;color:#fff;text-align:center;' +
    'background:rgba(0,0,0,.62);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.kb-tirage-poche~.kb-fantome .kb-fantome__source,[data-kb-serre] .kb-fantome__source{display:none}' +
    '.kb-tirage-poche{position:absolute;left:50%;bottom:4px;transform:translateX(-50%);z-index:3;max-width:calc(100% - 6px);padding:2px 7px;border-radius:99px;' +
    'font:700 11px/1.3 "KB Inter",system-ui,sans-serif;letter-spacing:0;text-transform:none;color:#fff;background:rgba(12,14,22,.86);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}' +
    // Sur une carte, en haut à gauche : le bas est au nombre d'exemplaires.
    '.kb-tirage-poche--garnie{left:3px;top:3px;bottom:auto;transform:none}';
  var style = document.createElement('style');
  style.textContent = STYLE;
  document.head.appendChild(style);

  var enAttente = false;
  function poserFantomes() {
    enAttente = false;
    if (!window.KIBOTOS || !serie().binder.transparent) return;
    [].forEach.call(document.querySelectorAll('[data-kb-poche]:not([data-kb-vu])'), function (p) {
      p.setAttribute('data-kb-vu', '');
      var h = htmlAuTravers(Number(p.getAttribute('data-kb-poche')));
      if (!h) return;
      if (getComputedStyle(p).position === 'static') p.style.position = 'relative';
      p.insertAdjacentHTML('beforeend', h);
    });
  }
  new MutationObserver(function () {
    if (enAttente) return;
    enAttente = true;
    requestAnimationFrame(poserFantomes);
  }).observe(document.documentElement, { childList: true, subtree: true });

  KB.classeur = {
    reglages: function () { return serie().binder; },
    pages: pages,
    tomes: function () { return plan().plan.volumes; },
    tome: tome,
    etiquette: etiquette,
    repere: repere,
    pochettes: pochettes,
    cartes: function (p) { return pochettes(p).filter(Boolean); },
    carteEn: carteEn,
    entrees: entrees,
    cle: cle,
    place: place,
    plage: plage,
    etat: etat,
    dos: dos,
    auTravers: auTravers,
    htmlAuTravers: htmlAuTravers,
    /** Le style de ce qu'on voit au travers, pour qui le dessine dans son propre Shadow DOM. */
    style: STYLE,
    /** À poser sur une pochette où il n'y a pas de carte à montrer : le noyau y glisse ce qu'on voit au travers. */
    poche: function (p, i) { return ' data-kb-poche="' + ((p - 1) * plan().taille + i) + '"'; },
    /** « Reverse », sur une pochette qui ne tient que ce tirage ; '' sinon. */
    marque: function (c) { return c && c.tirage ? '<span class="kb-tirage-poche' + (c.qty > 0 ? ' kb-tirage-poche--garnie' : '') + '">' + esc(c.tirage.split(' (')[0]) + '</span>' : ''; },
    /** Combien de colonnes au plus pour ce qui se règle en CSS : au-delà de 4, tout se serre pareil. */
    colonnes: function () { return Math.min(4, serie().binder.cols); }
  };
})();
