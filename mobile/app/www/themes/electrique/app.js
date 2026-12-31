/* Kibôtos · HAUTE TENSION — thème de l'application mobile.
   L'écran répond tout de suite ; ajouts, favoris et lots partent au serveur par window.KB.
   Script classique (pas de module) pour que la page s'ouvre aussi en file://. */
(function () {
  'use strict';

  var K = window.KIBOTOS;
  if (!K) { document.body.textContent = 'Données introuvables : ../_shared/data.js'; return; }

  /* ---------- outils ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = new Intl.NumberFormat('fr-FR');
  const nf2 = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const eur = (n) => nf2.format(n) + ' €';
  const int = (n) => nf.format(n);
  const pad = (n, w) => String(n).padStart(w || 3, '0');
  const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const plural = (n, one, many) => (n > 1 ? many : one);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const motion = () => !reduced.matches;
  const TODAY = K.generatedAt;
  const shortDate = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  const icon = (id, cls) => `<svg class="ic${cls ? ' ' + cls : ''}" aria-hidden="true"><use href="#${id}"/></svg>`;

  /* ---------- données ----------
     Les cartes du noyau, pas une copie : KB.objectifs compte dessus, un ajout doit s'y voir aussitôt. */
  const cards = K.cards;
  cards.forEach((c) => { c.seq = 0; });
  const byIdx = new Map(cards.map((c) => [c.index, c]));
  const S = K.series.find((s) => s.id === K.currentSeriesId) || K.series[0];
  const THEMES = {};
  K.binderThemes.forEach((t) => { THEMES[t.key] = t; });
  const ROWS = S.binder.rows, COLS = S.binder.cols;
  const FAVS = K.favorites;
  const FAV_MAIN = FAVS[0];
  const src = (c) => K.imageBase + c.image;

  const store = {
    get(k, d) { try { const v = localStorage.getItem('kibotos-electrique-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('kibotos-electrique-' + k, JSON.stringify(v)); } catch (e) { /* stockage refusé : tant pis */ } },
  };

  const DEFAULT_F = () => ({ state: 'all', sort: 'number', dir: 'asc', favs: [], q: '' });
  const state = {
    page: 1,
    markComplete: store.get('markComplete', true),
    f: DEFAULT_F(),
    lot: [],
    flash: null,
    seq: 0,
    sel: 0,
    sugg: [],
    nav: 0,
  };

  function totals() {
    let distinct = 0, qty = 0, dupCards = 0, dupCopies = 0, value = 0;
    for (const c of cards) {
      if (c.qty > 0) {
        distinct++; qty += c.qty; value += c.qty * c.price;
        if (c.qty > 1) { dupCards++; dupCopies += c.qty; }
      }
    }
    const catalogue = cards.length;
    return {
      catalogue, distinct, qty, dupCards, dupCopies,
      singles: distinct - dupCards, extra: qty - distinct, missing: catalogue - distinct,
      value: Math.round(value * 100) / 100,
    };
  }
  // L'objectif poursuivi, ou null si la série n'en propose pas : aucun contrôle alors.
  const but = () => (KB.objectifs.liste().length ? KB.objectifs.actif() : null);
  const pct = (o) => Math.floor(o.pct);
  // Le classeur suit l'objectif et le vrai rangement (KB.classeur) : une pochette peut rester vide.
  const pages = () => KB.classeur.pages();
  function pageInfo(p) {
    const { cartes: list, garnies: owned, reste, statut } = KB.classeur.etat(p);
    const status = { complete: 'complete', partielle: 'partial', vide: 'empty' }[statut];
    // Une carte garnie dont un tirage manque compte pour moitié dans la charge de la page.
    return { p, list, owned, slots: list.length, status, charge: (owned + list.length - reste) / 2 / (list.length || 1) };
  }
  // La dernière arrivée : d'abord ce qui a été ajouté pendant la visite, puis la date de première acquisition.
  function lastArrival() {
    return cards.filter((c) => c.qty > 0).sort((a, b) => (b.seq - a.seq) || b.firstAt.localeCompare(a.firstAt) || (b.index - a.index))[0];
  }
  const favCount = () => (FAV_MAIN ? cards.filter((c) => c.favorites.includes(FAV_MAIN.id)).length : 0);

  /* ---------- le mot-symbole ---------- */
  const WORDMARK = 'KIB<svg class="wm-o" viewBox="0 0 100 100" aria-hidden="true"><path class="ring" d="M30.4 26.8A35 35 0 1 0 69.6 26.8"/><path class="bar" d="M50 4V50"/></svg>TOS';

  function topbar() {
    const o = KB.objectifs.actif();
    const lit = Math.round(o.pct / 10);
    let cells = '';
    for (let i = 0; i < 10; i++) cells += `<i class="${i < lit ? 'on' : ''}"></i>`;
    return `<header class="top">
      <a class="brand" href="#/accueil" aria-label="Kibôtos, tableau de bord">${WORDMARK}</a>
      <div class="pill" role="img" aria-label="${esc(o.nom)} : ${pct(o)} %"><span class="pill-cells">${cells}</span><b>${pct(o)} %</b></div>
    </header>`;
  }
  const head = (q, title, sub) => `<div class="head">
      <div class="head-row"><span class="q">${q}</span><span class="mono sub">${sub}</span></div>
      <h1>${title}</h1>
      <div class="trace" aria-hidden="true"><i></i></div>
    </div>`;

  /* ======================================================================
     ÉCRANS
     ====================================================================== */

  /* ---------- accueil ---------- */
  const lcd = (v, unit) => `<span class="lcd"><span class="digits"><span class="ghost" aria-hidden="true">${v.replace(/\d/g, '8')}</span><span class="val">${v}</span></span>${unit ? `<span class="unit"> ${unit}</span>` : ''}</span>`;
  function vAccueil() {
    const t = totals();
    const o = KB.objectifs.actif(), vise = but();
    const SEG = 28;
    const lit = Math.round((o.pct / 100) * SEG);
    const unites = o.total > o.cartes ? 'cartes et tirages' : 'cartes différentes';
    let seg = '';
    for (let i = 0; i < SEG; i++) seg += `<i class="${i < lit - 1 ? 'on' : i === lit - 1 ? 'edge' : ''}"></i>`;

    const owned = cards.filter((c) => c.qty > 0);
    const dear = owned.slice().sort((a, b) => b.price - a.price || a.index - b.index)[0];
    const rep = owned.slice().sort((a, b) => b.qty - a.qty || a.index - b.index)[0];
    const last = lastArrival();

    // Groupé par tranches au-delà de 8 exemplaires (KB.repartition) : une barre par quantité ne tient plus.
    const dist = KB.repartition(cards).map((d) => ({ n: d.court, long: d.long, count: d.n, min: d.min, max: d.max }));
    const maxC = Math.max(...dist.map((d) => d.count), 1);
    const cols = `style="grid-template-columns:repeat(${dist.length},1fr)"` + (dist.length > 8 ? ' data-dense' : '');
    // Une tranche s'écrit sur deux lignes, coupée avant le tiret : « ×10 / –19 ».
    const axe = (d) => (d.min === d.max ? '×' + d.min : d.max === Infinity ? '×' + d.min + '+' : `×${d.min}<br>–${d.max}`);

    const mod = (label, v, note, preset, cls) => `<a class="mod ${cls || ''}" href="#/cartes" data-preset="${preset}">
        <span class="mod-label">${label}</span>${lcd(v)}<span class="mod-note">${note}</span></a>`;
    const pick = (k, c, v) => `<a class="pick" href="#/carte/${c.index}">
        <img src="${src(c)}" alt="" width="444" height="620" loading="lazy" decoding="async">
        <span><span class="pick-k">${k}</span><span class="pick-n">${esc(c.name)}</span></span>
        <span class="pick-v">${v}</span></a>`;

    return `${topbar()}
    <section class="screen accueil">
      ${head('Q1', 'Tableau de bord', `Série ${S.code} · ${esc(S.name)}`)}
      <button class="bin-switch" type="button" data-kb="choisir-classeur" aria-haspopup="dialog">
        <span class="bs-code" aria-hidden="true" style="background:${(K.mesClasseurs.find((x) => x.courant) || { fond: 'none' }).fond};color:${THEMES[(K.mesClasseurs.find((x) => x.courant) || S).theme].ink}">${S.code}</span>
        <span class="bs-t"><small>Classeur affiché${S.accueil === K.niveau ? ' · accueil' : ''}</small><b>${esc(K.niveauTitre)}</b></span>
        <span class="bs-go">${icon('i-switch')}Changer</span>
      </button>
      <div class="hero">
        <div class="hero-top">${vise
          ? `<button class="hero-but" type="button" data-kb="objectifs" aria-haspopup="dialog" aria-label="Objectif : ${esc(vise.nom)}, ${pct(vise)} %. En changer">${icon('i-objectif')}<span class="tagline">${esc(vise.nom)}</span></button><span class="hero-u">${unites}</span>`
          : `<span class="tagline">${unites}</span><span class="hero-u">${o.total} au catalogue</span>`}</div>
        <div class="hero-num">
          <span><span class="big">${o.owned}</span><span class="of">/ ${o.total}</span></span>
          <span class="hero-pct"><b>${pct(o)} %</b><span>progression</span></span>
        </div>
        <div class="charge" role="img" aria-label="Progression : ${pct(o)} %, ${o.owned} ${unites} sur ${o.total}">${seg}</div>
        <div class="hero-foot"><span>${vise && vise.cle ? 'Progression de l’objectif' : 'Progression de la série'}</span><a href="#/cartes" data-preset="missing">${o.manque} ${o.cle ? 'à trouver' : 'manquantes'} →</a></div>
      </div>

      <h2 class="sec-h">Compteurs <small>ce que vous détenez</small></h2>
      <div class="mods">
        ${mod('exemplaires', int(t.qty), 'doublons compris', 'owned')}
        ${mod('cartes en double', int(t.dupCards), 'au moins 2 fois', 'dup')}
        ${mod('exemplaires en trop', int(t.extra), 'au-delà du premier', 'dup', 'warn')}
        ${o.cle ? mod('à trouver', int(o.manque), unites, 'missing', 'warn') : mod('manquantes', int(o.manque), 'pochettes vides', 'missing', 'warn')}
        <a class="mod wide" href="#/cartes" data-preset="value" aria-label="valeur : ${eur(t.value)}">
          <span class="mod-l"><span class="mod-label">valeur</span><span class="mod-note">exemplaires compris</span></span>
          ${lcd(nf2.format(t.value), '€')}
        </a>
      </div>

      ${dear ? `<h2 class="sec-h">Relevés <small>pièces remarquables</small></h2>
      <div class="picks">
        ${pick('la plus chère possédée', dear, eur(dear.price))}
        ${pick('la plus répétée', rep, '×' + rep.qty)}
        ${pick('la dernière arrivée', last, last.seq ? 'auj.' : shortDate(last.firstAt))}
      </div>` : ''}

      <h2 class="sec-h">Répartition <small>par nombre d’exemplaires</small></h2>
      <figure class="scope" style="margin:0 16px">
        <div class="bars" ${cols} role="img" aria-label="Cartes détenues : ${dist.map((d) => `${d.count} à ${d.long}`).join(', ')}">
          ${dist.map((d) => `<div class="bar"><b>${d.count}</b><i style="height:calc((100% - 20px) * ${(d.count / maxC).toFixed(3)})"></i></div>`).join('')}
        </div>
        <div class="bars-x" ${cols} aria-hidden="true">${dist.map((d) => `<span>${axe(d)}</span>`).join('')}</div>
        <figcaption>Nombre de cartes détenues ×1, ×2… ×${dist[dist.length - 1].n}. Les ${t.missing} manquantes n’y figurent pas.</figcaption>
      </figure>
    </section>`;
  }
  // Mise sous tension des afficheurs : tous les segments s'allument, puis la mesure.
  function lcdSelfTest() {
    if (!motion()) return;
    $$('.lcd .val').forEach((v) => {
      const real = v.textContent;
      v.textContent = real.replace(/\d/g, '8');
      v.style.opacity = '.55';
      setTimeout(() => { v.textContent = real; v.style.opacity = ''; }, 380 + Math.random() * 160);
    });
  }

  /* ---------- mes séries, mes classeurs : la baie ----------
     Chaque classeur est une lame enfichée dans une baie. De chant, elle montre son repère, son nom et sa
     colonne de segments ; au centre elle sort de la baie, pivote et présente sa façade, contacts allumés.
     Le noyau (KB.rayon) écrit --d et --a sur chaque lame, styles.css en tire tout le mouvement. */
  const SEG_LAME = 16;
  const baie = { quoi: 'classeurs', liste: [], rayon: null };

  const etatLame = (c) => (!c.owned ? 'empty' : c.owned >= c.total ? 'complete' : 'partial');
  // Un segment dès la première carte ; le dernier ne s'allume que lorsque tout y est.
  const segments = (c) => ({ empty: 0, complete: SEG_LAME, partial: Math.min(SEG_LAME - 1, Math.max(1, Math.round(c.owned / c.total * SEG_LAME))) }[etatLame(c)]);
  const ouvre = (c) => c.kb || `classeur:${c.id}:${c.niveau || 1}`;

  function lameHTML(c) {
    const th = c.couverture;
    const code = c.voir.code ? esc(c.code) : '';
    const fois = c.fois ? `<span class="b-runs">${esc(c.fois)}</span>` : '';
    const coeur = icon('i-coeur', 'coeur');
    return `<div class="lame ${etatLame(c)}${c.favori ? ' aimee' : ''}" data-kb-livre="${esc(c.cle)}" style="--b-from:${th.from};--b-to:${th.to};--b-ink:${th.ink};--kb-matiere:${c.matiere};--lit:${segments(c)}">
      <button class="lame-bloc" type="button" data-kb="${esc(ouvre(c))}" aria-label="${esc(KB.libelleClasseur(c))}">
        <span class="lame-dos">
          <span class="dos-code">${code}</span>
          <span class="dos-nom"><span>${esc(c.titre)}</span></span>
          <i class="dos-vu"></i>
          <span class="dos-bas">${coeur}${fois}</span>
        </span>
        <span class="lame-face">
          <span class="spine"><i></i><i></i><i></i></span>
          <span class="cover">
            <span class="lbl">
              <span class="lbl-top"><span class="b-code">${code}</span>${fois}</span>
              <span class="b-name">${esc(c.titre)}</span>
              ${c.sous ? `<span class="b-alias">${esc(c.sous)}</span>` : ''}
            </span>
            <span class="face-vide">${coeur}</span>
            <span class="face-lcd">
              <span class="fl-t">${c.objectif ? esc(c.objectif.nom) : c.voir.valeur ? KB.eur(c.valueEur) : 'complété'}</span>
              <span class="fl-n"><b>${c.pct}<small> %</small></b><span>${c.owned} / ${c.total}</span></span>
              <i class="fl-vu"></i>
            </span>
          </span>
          <i class="face-contacts"></i>
        </span>
      </button></div>`;
  }

  // Une seule ligne : les filtres sur un bornier qui défile, le tri, et la recherche qui prend toute la place.
  function commandeHTML() {
    const { q } = KB.bibliotheque.etat();
    return `<div class="bb" id="bb"${q ? ' data-cherche' : ''}>
      <div class="bb-filtres" id="bb-filtres" role="group" aria-label="Classeurs à montrer">${filtresHTML()}</div>
      <button class="bb-btn bb-tri" type="button" data-biblio-tri></button>
      <button class="bb-btn" type="button" data-biblio-chercher aria-controls="bb-q" aria-label="Chercher un classeur">${icon('i-search')}</button>${KB.mur.bouton('bb-btn', 'ic')}
      <label class="search bb-q" id="bb-q">${icon('i-search')}<span class="sr">Chercher un classeur</span>
        <input type="search" data-biblio-q enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Nom ou code" value="${esc(q)}">
        <button class="clear-q" type="button" data-act="biblio-fermer" aria-label="Fermer la recherche">${icon('i-close', 'ic-s')}</button>
      </label>
    </div>`;
  }
  const filtresHTML = () => KB.bibliotheque.filtres(baie.quoi).map((f) => `<button type="button" data-biblio-filtre="${f.cle}" aria-pressed="${f.actif}">${f.nom}<b>${f.n}</b></button>`).join('');
  function direTri() {
    const t = KB.bibliotheque.tris().find((x) => x.actif);
    const b = $('[data-biblio-tri]');
    b.innerHTML = `${icon('i-sort-desc')}<span>${t.nom}</span>`;
    b.setAttribute('aria-label', `Tri : ${t.nom}. Passer au suivant`);
  }

  // « Mes séries » : une lame par série ; « Mes classeurs » : une par fois, chacune à sa couverture.
  function vBaie(quoi) {
    baie.quoi = quoi;
    const tous = quoi === 'series' ? K.mesSeries : K.mesClasseurs;
    const full = tous.filter((c) => etatLame(c) === 'complete').length;
    const classeurs = quoi === 'classeurs';
    const note = classeurs ? esc(KB.texteClasseurs()) : 'Suivre une autre série : <a href="#/series" data-kb="catalogue">catalogue</a>';
    return `${topbar()}
    <section class="screen biblio">
      ${head(classeurs ? 'Q3' : 'Q2', classeurs ? 'Mes classeurs' : 'Mes séries', `${tous.length} ${classeurs ? plural(tous.length, 'classeur', 'classeurs') : plural(tous.length, 'série', 'séries')} · ${full || 'aucun'} ${plural(full, 'complet', 'complets')}`)}
      ${tous.length > 1 ? commandeHTML() : ''}
      <div class="baie" id="baie">
        <div class="baie-voyants" id="baie-voyants" aria-hidden="true"></div>
        <span class="baie-tension" aria-hidden="true"></span>
        <div class="baie-rayon" id="baie-rayon" role="group" aria-label="${classeurs ? 'Mes classeurs' : 'Mes séries'}"></div>
        <p class="baie-vide" id="baie-vide"></p>
      </div>
      <div class="baie-cmd" id="baie-cmd"></div>
      <div class="mods" id="baie-releve"></div>
      ${note ? `<p class="shelf-note">${note}</p>` : ''}
      <p class="sr" id="baie-dit" aria-live="polite"></p>
    </section>`;
  }
  function bindBaie() {
    baie.rayon = KB.rayon($('#baie-rayon'), { centre: presenter, memoire: baie.quoi });
    remplirBaie();
    if (!$('#bb')) return;
    direTri();
    const q = $('[data-biblio-q]');
    q.addEventListener('input', () => reglerBaie({ q: q.value }));
  }
  function reglerBaie(choix) {
    KB.bibliotheque.regler(choix, baie.quoi);
    remplirBaie(!!choix.tri);
    const n = baie.liste.length;
    $('#baie-dit').textContent = n ? `${n} ${plural(n, 'classeur', 'classeurs')}` : '';
  }

  // Remplit la baie et anime le rangement ; `enTete` : on se place sur la première lame (un autre tri).
  function remplirBaie(enTete) {
    const r = $('#baie-rayon'), avant = new Map(lamesVues().map((v) => [v.cle, v.x]));
    const list = baie.liste = KB.bibliotheque.liste(baie.quoi);
    r.innerHTML = list.map(lameHTML).join('');
    $('#baie-voyants').innerHTML = list.map((c) => `<i class="${etatLame(c)}"></i>`).join('');
    $('#baie-voyants').classList.toggle('dense', list.length > 40);
    $('.biblio').classList.toggle('vide', !list.length);
    $('#baie-vide').textContent = list.length ? '' : KB.bibliotheque.vide(baie.quoi);
    baie.rayon.maj();
    const x = r.scrollLeft;
    if (enTete && list.length) baie.rayon.aller(list[0].cle, 'auto');
    // Le noyau replace les lames à l'image qui suit un défilement : on mesure après lui, avant de peindre.
    if (r.scrollLeft === x) rangerLames(avant);
    else r.addEventListener('scroll', () => requestAnimationFrame(() => rangerLames(avant)), { once: true });
  }
  const lamesVues = () => $$('.lame-bloc').map((bloc) => {
    const b = bloc.getBoundingClientRect();
    return { bloc, cle: bloc.parentNode.dataset.kbLivre, x: b.left + b.width / 2 };
  }).filter((v) => v.x > -60 && v.x < window.innerWidth + 60);
  // Une lame déjà vue glisse à sa nouvelle place ; une nouvelle s'enfiche par le haut, du centre vers les bords.
  function rangerLames(avant) {
    if (!motion()) return;
    const milieu = window.innerWidth / 2;
    lamesVues().forEach(({ bloc, cle, x }) => {
      if (avant.has(cle)) {
        const dx = avant.get(cle) - x;
        if (dx) bloc.animate([{ translate: `${dx}px 0` }, { translate: '0 0' }], { duration: 300, easing: 'cubic-bezier(.2, .9, .2, 1)' });
      } else {
        bloc.parentNode.animate([{ transform: 'translateY(-26px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
          { duration: 260, delay: Math.abs(x - milieu) * 0.7, easing: 'cubic-bezier(.3, 1.3, .5, 1)', fill: 'backwards' });
      }
    });
  }

  function commanderBaie(el) {
    if (el.dataset.biblioFiltre) {
      $$('[data-biblio-filtre]').forEach((b) => b.setAttribute('aria-pressed', String(b === el)));
      el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: motion() ? 'smooth' : 'auto' });
      reglerBaie({ filtre: el.dataset.biblioFiltre });
    } else if ('biblioTri' in el.dataset) {
      const t = KB.bibliotheque.tris();
      reglerBaie({ tri: t[(t.findIndex((x) => x.actif) + 1) % t.length].cle });
      direTri();
    } else {
      $('#bb').setAttribute('data-cherche', '');
      $('[data-biblio-q]').focus();
    }
  }

  // La lame du centre : son voyant, ses commandes, son relevé.
  function presenter(cle) {
    const i = baie.liste.findIndex((c) => c.cle === cle), c = baie.liste[i];
    $$('#baie-voyants .cur').forEach((v) => v.classList.remove('cur'));
    $('#baie-voyants').children[i].classList.add('cur');
    $('#baie-cmd').innerHTML = `
      <button class="btn-volt" type="button" data-kb="${esc(ouvre(c))}" aria-label="Ouvrir ${esc(c.titre)}">Ouvrir${icon('i-next')}</button>
      <button class="btn-set" type="button" data-kb="couverture:${esc(c.id)}:${c.niveau || 1}" aria-haspopup="dialog">${icon('i-palette')}Couverture</button>
      <button class="btn-set carre" type="button" data-kb="favori:${esc(cle)}" aria-pressed="${c.favori}" aria-label="Favori">${icon('i-coeur', 'coeur')}</button>`;
    const releve = (nom, v, unit) => `<div class="mod"><span class="mod-label">${nom}</span>${lcd(v, unit)}</div>`;
    $('#baie-releve').innerHTML = releve('exemplaires', int(c.ownedQty)) + releve('valeur', nf2.format(c.valueEur || 0), '€');
  }

  // Un cœur : la lame le porte aussitôt, sans changer de place ; elle ne sort que du filtre des favoris.
  KB.bibliotheque.quandChange((cle, favori) => {
    const lame = $$('.lame').find((l) => l.dataset.kbLivre === cle);
    if (!lame) return;
    if (!favori && KB.bibliotheque.etat().filtre === 'favoris') remplirBaie();
    else {
      lame.classList.toggle('aimee', favori);
      lame.firstElementChild.setAttribute('aria-label', KB.libelleClasseur(baie.liste.find((c) => c.cle === cle)));
    }
    if ($('#bb')) $('#bb-filtres').innerHTML = filtresHTML();
  });

  /* ---------- classeur ---------- */
  // Un tirage manque à une carte déjà garnie : une plaquette soudée sur la piste, sous la pochette.
  // Une initiale dans une petite pochette, le mot entier dans une grande (styles.css).
  function tirageHTML(c) {
    const m = KB.objectifs.manque(c);
    if (!m.length) return '';
    const dit = `Il manque : ${esc(m.join(', '))}`;
    const [court, long] = m.length > 1 ? [m.length, m.length + ' tirages'] : [m[0].charAt(0), m[0]];
    return `<span class="tirage" role="img" data-kb-manque="${c.index}" title="${dit}" aria-label="${dit}">+<i>${esc(court)}</i><b> ${esc(long)}</b></span>`;
  }
  function cellHTML(c, eager, poche) {
    const load = eager ? 'eager' : 'lazy';
    if (c.qty > 0) {
      return `<a class="cell on" href="#/carte/${c.index}" draggable="false" aria-label="${esc(c.name)}, n° ${c.number}, ${c.qty} ${plural(c.qty, 'exemplaire', 'exemplaires')}"><img src="${src(c)}" alt="" width="444" height="620" draggable="false" loading="${load}" decoding="async">${c.qty > 1 ? `<span class="qty">×${c.qty}</span>` : ''}${KB.classeur.marque(c)}</a>`;
    }
    return `<a class="cell off" href="#/carte/${c.index}"${poche || ''} draggable="false" aria-label="${esc(c.name)}, n° ${c.number}, manquante"><span class="led"></span><span class="num">${pad(c.index)}</span><span class="nm">${esc(c.name)}</span>${KB.classeur.marque(c)}</a>`;
  }
  function layerHTML(p) {
    return KB.classeur.pochettes(p).map((c, i) => `<div class="slot">${c
      ? cellHTML(c, true, KB.classeur.poche(p, i)) + tirageHTML(c)
      : `<span class="cell void" aria-hidden="true"${KB.classeur.poche(p, i)}></span>`}</div>`).join('');
  }
  function stripHTML() {
    let h = '';
    for (let p = 1; p <= pages(); p++) {
      const i = pageInfo(p);
      h += `<i class="${i.status}${p === state.page ? ' cur' : ''}" style="--p:${i.charge.toFixed(2)}"></i>`;
    }
    return h;
  }
  function vClasseur(page) {
    state.page = page;
    const th = THEMES[S.theme], vise = but();
    const ident = `<span class="bh-code" aria-hidden="true">${S.code}</span>
          <span class="bh-t"><b>${esc(S.name)}</b><span>${vise
            ? `${icon('i-objectif')}<i class="long">${esc(vise.nom)}</i><i class="court">${esc(vise.court)}</i> · ${pct(vise)} %`
            : `Q3 · classeur ${ROWS} × ${COLS}`}</span></span>`;
    let vias = '';
    for (let x = 1; x < COLS; x++) for (let y = 1; y < ROWS; y++) vias += `<span class="via" style="--x:${x};--y:${y}"></span>`;
    let bars = '';
    for (let i = 0; i < 5; i++) bars += '<b></b>';
    const pistes = [];
    for (let y = 1; y < ROWS; y++) pistes.push(`linear-gradient(var(--trace), var(--trace)) 0 calc(var(--o) + var(--ch) * ${y} + var(--gap) * ${y - 0.5} - 1px) / 100% 2px no-repeat`);
    for (let x = 1; x < COLS; x++) pistes.push(`linear-gradient(var(--trace), var(--trace)) calc(var(--o) + var(--cw) * ${x} + var(--gap) * ${x - 0.5} - 1px) 0 / 2px 100% no-repeat`);
    return `<section class="screen bscreen" data-cols="${KB.classeur.colonnes()}" style="--b-from:${th.from};--b-to:${th.to};--b-ink:${th.ink};--cols:${COLS};--rows:${ROWS}">
      <header class="bhead">
        ${vise
          ? `<button class="bh-id" type="button" data-kb="objectifs" aria-haspopup="dialog" aria-label="${esc(S.name)}. Objectif : ${esc(vise.nom)}, ${pct(vise)} %. En changer">${ident}</button>`
          : `<div class="bh-id">${ident}</div>`}
        <span class="bh-actions">
          <button class="btn-set carre" type="button" data-kb="livre" aria-label="Grand classeur : deux pages, téléphone couché">${icon('i-couche')}</button>
          <button class="btn-set carre" type="button" data-kb="reglages-classeur" aria-haspopup="dialog" aria-label="Ce classeur : couverture, format, pochettes vides">${icon('i-palette')}</button>
          <button class="btn-set" type="button" data-act="settings" aria-haspopup="dialog">${icon('i-sliders')}Pages</button>
        </span>
      </header>
      <div class="pstrip${pages() > 40 ? ' dense' : ''}" id="pstrip" aria-hidden="true">${stripHTML()}</div>
      <div class="pcb" id="pcb" role="group" aria-label="Page du classeur">
        <span class="lattice" aria-hidden="true" style="background:${pistes.join(',') || 'none'}"></span>${vias}
        <span class="hole a"></span><span class="hole b"></span><span class="hole c"></span><span class="hole d"></span>
        <span class="ch-plate" aria-hidden="true"><i>${bars}</i>Page complète</span>
        <div class="layer">${layerHTML(page)}</div>
      </div>
      <nav class="pager" aria-label="Pages du classeur">
        <button class="pg" type="button" data-act="prev" aria-label="Page précédente">${icon('i-prev')}</button>
        <div class="pg-lcd" id="pg-lcd" aria-live="polite"></div>
        <button class="pg" type="button" data-act="next" aria-label="Page suivante">${icon('i-next')}</button>
      </nav>
      <p class="pg-read mono" id="pg-read" aria-hidden="true"></p>
    </section>`;
  }
  function binderChrome(surge) {
    const pcb = $('#pcb');
    if (!pcb) return;
    const info = pageInfo(state.page), n = pages();
    $('#pg-lcd').innerHTML = KB.classeur.repere(state.page);
    const [prev, next] = $$('.pager .pg');
    prev.disabled = state.page <= 1;
    next.disabled = state.page >= n;
    $('#pstrip').innerHTML = stripHTML();
    const plage = KB.classeur.plage(state.page);
    const tirages = info.list.reduce((n, c) => n + KB.objectifs.manque(c).length, 0);
    $('#pg-read').innerHTML = `<span>${plage ? `cartes ${pad(plage.de)} → ${pad(plage.a)}` : 'aucune carte'}</span><span><b class="${info.status}">${info.owned}/${info.slots}</b> garnies</span><span>${tirages ? `<b>${tirages}</b> ${plural(tirages, 'tirage manque', 'tirages manquent')}` : '← balayer →'}</span>`;
    const charged = state.markComplete && info.status === 'complete';
    const was = pcb.classList.contains('charged');
    pcb.classList.toggle('charged', charged);
    pcb.setAttribute('aria-label', `Page ${state.page} sur ${n} : ${info.owned} pochettes garnies sur ${info.slots}${charged ? ', page complète' : ''}`);
    if (charged && surge && motion()) {
      pcb.classList.remove('surge');
      void pcb.offsetWidth;
      pcb.classList.add('surge');
    } else if (!charged || was) pcb.classList.remove('surge');
  }
  // Tourner la page : un arc balaie la planche, la nouvelle page s'allume derrière lui, colonne par colonne.
  function swapLayer(dir) {
    const pcb = $('#pcb');
    if (!pcb) return;
    $$('.layer.old, .arcline', pcb).forEach((n) => n.remove());
    const old = $('.layer', pcb);
    const nu = document.createElement('div');
    nu.className = 'layer';
    nu.innerHTML = layerHTML(state.page);
    if (!motion() || !old) {
      if (old) old.remove();
      pcb.appendChild(nu);
      return;
    }
    old.classList.add('old');
    pcb.appendChild(nu);
    const D = 480, E = 'cubic-bezier(.6,.04,.3,1)';
    const w = nu.offsetWidth;
    const line = document.createElement('span');
    line.className = 'arcline';
    line.setAttribute('aria-hidden', 'true');
    pcb.appendChild(line);
    nu.animate([{ clipPath: dir > 0 ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: D, easing: E });
    const a = line.animate([
      { transform: `translateX(${dir > 0 ? 0 : w}px)`, opacity: 0 },
      { opacity: 1, offset: 0.08 },
      { opacity: 1, offset: 0.85 },
      { transform: `translateX(${dir > 0 ? w : 0}px)`, opacity: 0 },
    ], { duration: D, easing: E });
    a.onfinish = () => line.remove();
    old.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(.3)' }], { duration: D, easing: E, fill: 'forwards' });
    setTimeout(() => old.remove(), D + 30);
    $$('.slot', nu).forEach((s, i) => {
      const col = i % COLS;
      const k = dir > 0 ? col : COLS - 1 - col;
      s.style.animationDelay = Math.round(40 + (k + 0.4) * (D / COLS) * 0.8) + 'ms';
      s.classList.add('ignite');
    });
  }
  function goPage(p, dir) {
    const pcb = $('#pcb');
    if (p < 1 || p > pages()) {
      if (pcb && motion()) { pcb.classList.remove('bump'); void pcb.offsetWidth; pcb.classList.add('bump'); }
      return;
    }
    if (p === state.page) return;
    dir = dir || (p > state.page ? 1 : -1);
    state.page = p;
    cur.key = 'classeur/' + p;
    history.replaceState(null, '', '#/classeur/' + p);
    KB.effet('page');
    swapLayer(dir);
    binderChrome(true);
  }
  function bindPcb() {
    const pcb = $('#pcb');
    if (!pcb) return;
    let sw = null, swallow = false;
    pcb.addEventListener('pointerdown', (e) => { sw = { x: e.clientX, y: e.clientY }; });
    pcb.addEventListener('pointercancel', () => { sw = null; });
    pcb.addEventListener('pointerup', (e) => {
      if (!sw) return;
      const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
      sw = null;
      if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        swallow = true;
        setTimeout(() => { swallow = false; }, 400);
        goPage(state.page + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
      }
    });
    pcb.addEventListener('click', (e) => { if (swallow) { e.preventDefault(); e.stopPropagation(); swallow = false; } }, true);
    pcb.addEventListener('dragstart', (e) => e.preventDefault());
  }

  /* ---------- coffret de réglages ---------- */
  let sheetOpen = false;
  function nextMissingPage(from) {
    const n = pages();
    for (let k = 1; k <= n; k++) {
      const p = ((from - 1 + k) % n) + 1;
      if (pageInfo(p).list.some((c) => KB.objectifs.aTrouver(c))) return p;
    }
    return null;
  }
  function sheetHTML() {
    const infos = [];
    for (let p = 1; p <= pages(); p++) infos.push(pageInfo(p));
    const vise = KB.objectifs.actif().cle;
    const n = { complete: 0, partial: 0, empty: 0 };
    infos.forEach((i) => { n[i.status]++; });
    const word = { complete: 'complète', partial: 'incomplète', empty: 'vide' };
    const nm = nextMissingPage(state.page);
    const pm = (i) => {
      let g = '';
      for (const c of KB.classeur.pochettes(i.p)) {
        g += c ? `<i class="${c.qty > 0 ? (KB.objectifs.aTrouver(c) ? 'mi' : 'on') : ''}"></i>` : '<i style="opacity:0"></i>';
      }
      return `<button class="pm ${i.status}" type="button" data-act="goto" data-page="${i.p}"${i.p === state.page ? ' aria-current="page"' : ''} aria-label="Page ${i.p} : ${i.owned} sur ${i.slots}, ${word[i.status]}">
        <span class="pm-t">${pad(i.p, 2)}<small>${i.owned}/${i.slots}</small></span><span class="pm-g" aria-hidden="true">${g}</span></button>`;
    };
    return `<div class="sh-head">
        <div><h2 id="sheet-title">Réglages du classeur</h2><small class="mono">${S.code} · ${esc(S.name)} · page ${state.page} sur ${infos.length}</small></div>
        <button class="btn-x" type="button" data-act="settings-close" aria-label="Fermer les réglages">${icon('i-close')}</button>
      </div>
      <button class="row-switch" type="button" role="switch" aria-checked="${state.markComplete}" data-act="mark">
        <span><b>Marquer les pages complètes</b><small>${vise ? 'Plus rien à trouver' : 'Toutes les pochettes garnies'} : la page s’allume, « chargée à 100 % ».</small></span>
        <span class="rocker" aria-hidden="true"><i></i></span>
      </button>
      <div class="pm-h"><h3>Carte des pages</h3><span class="mono" style="font-size:12px;color:var(--tx3)">un toucher y mène</span></div>
      <p class="pm-sum"><span style="--k:var(--arc)">${n.complete} ${plural(n.complete, 'complète', 'complètes')}</span> · <span style="--k:var(--volt)">${n.partial} ${plural(n.partial, 'incomplète', 'incomplètes')}</span> · <span style="--k:#3A4450">${n.empty} ${plural(n.empty, 'vide', 'vides')}</span></p>
      <div class="pmap">${infos.map(pm).join('')}</div>
      <button class="btn-wide" type="button" data-act="next-missing"${nm ? '' : ' disabled'}>${icon('i-skip')}<span>Aller à la prochaine ${vise ? 'à trouver' : 'manquante'}</span><small>${nm ? 'p. ' + pad(nm, 2) : '—'}</small></button>`;
  }
  function openSheet(fromHash) {
    if (sheetOpen) return;
    sheetOpen = true;
    $('#sheet-in').innerHTML = sheetHTML();
    const sh = $('#sheet');
    sh.classList.remove('closing');
    sh.classList.add('open');
    sh.setAttribute('aria-hidden', 'false');
    document.body.classList.add('locked');
    if (!fromHash) setParam('reglages', '1');
    setTimeout(() => { const b = $('.sheet-box', sh); if (b) b.focus({ preventScroll: true }); }, 60);
  }
  function closeSheet(fromHash) {
    if (!sheetOpen) return;
    sheetOpen = false;
    const sh = $('#sheet');
    sh.classList.remove('open');
    sh.classList.add('closing');
    sh.setAttribute('aria-hidden', 'true');
    if (!menu.open) document.body.classList.remove('locked');
    setTimeout(() => sh.classList.remove('closing'), 360);
    if (!fromHash) setParam('reglages', null);
  }

  /* ---------- mes cartes ---------- */
  const SORTS = [['number', 'Numéro', 'asc'], ['value', 'Valeur', 'desc'], ['qty', 'Quantité', 'desc'], ['date', 'Date', 'desc']];
  // Un objectif poursuivi demande aussi des tirages : on ne cherche plus des « manquantes ».
  const etats = () => [['all', 'Toutes'], ['owned', 'Possédées'], ['missing', KB.objectifs.actif().cle ? 'À trouver' : 'Manquantes'], ['dup', 'En double']];
  function matchQ(c, q) {
    const m = q.match(/^0*(\d+)\s*(\/\s*[A-Za-z0-9]*)?$/);
    if (m) {
      const n = parseInt(m[1], 10);
      return m[2] ? c.index === n : c.index === n || String(c.index).startsWith(String(n));
    }
    return norm(c.name).includes(norm(q));
  }
  const dateKey = (c) => (c.qty ? Number(c.lastAt.replace(/-/g, '')) * 1000 + c.seq : 0);
  function filtered() {
    const f = state.f;
    const q = f.q.trim();
    let list = cards;
    if (f.state === 'owned') list = list.filter((c) => c.qty > 0);
    else if (f.state === 'missing') list = list.filter((c) => KB.objectifs.aTrouver(c));
    else if (f.state === 'dup') list = list.filter((c) => c.qty > 1);
    if (f.favs.length) list = list.filter((c) => c.favorites.some((id) => f.favs.includes(id)));
    if (q) list = list.filter((c) => matchQ(c, q));
    const key = { number: (c) => c.index, value: (c) => c.price, qty: (c) => c.qty, date: dateKey }[f.sort];
    const d = f.dir === 'asc' ? 1 : -1;
    return list.slice().sort((a, b) => (key(a) - key(b)) * d || a.index - b.index);
  }
  function stateCount(k) {
    const t = totals();
    return { all: t.catalogue, owned: t.distinct, missing: cards.filter((c) => KB.objectifs.aTrouver(c)).length, dup: t.dupCards }[k];
  }
  function cmdHTML() {
    const f = state.f;
    const si = SORTS.findIndex((s) => s[0] === f.sort);
    return `<div class="cmd-in">
      <div class="hazard" aria-hidden="true"></div>
      <div class="cmd-sec">
        <h3 class="cmd-h">État <b>un seul à la fois</b></h3>
        <div class="brk-row" role="radiogroup" aria-label="État des cartes">
          ${etats().map(([k, l]) => `<button class="mbrk" type="button" role="radio" aria-checked="${f.state === k}" data-act="f-state" data-v="${k}">
            <span class="mbrk-slot" aria-hidden="true"><span class="mbrk-lever"></span></span><span class="mbrk-l">${l}</span><span class="mbrk-n">${stateCount(k)}</span></button>`).join('')}
        </div>
      </div>
      <div class="cmd-sec">
        <h3 class="cmd-h">Tri <b>commutateur à curseur</b></h3>
        <div class="sortrow">
          <div class="slide" role="radiogroup" aria-label="Trier par" style="--i:${si}">
            <span class="slide-knob" aria-hidden="true"></span>
            ${SORTS.map(([k, l]) => `<button type="button" role="radio" aria-checked="${f.sort === k}" data-act="f-sort" data-v="${k}">${l}</button>`).join('')}
          </div>
          <button class="dir" type="button" data-act="f-dir" aria-label="Sens du tri : ${f.dir === 'asc' ? 'croissant' : 'décroissant'}">${icon(f.dir === 'asc' ? 'i-sort-asc' : 'i-sort-desc')}</button>
        </div>
      </div>
      <div class="cmd-sec">
        <h3 class="cmd-h">Listes de favoris <b>interrupteurs DIP</b></h3>
        <div class="dip">
          ${FAVS.map((fv, i) => {
            const n = cards.filter((c) => c.favorites.includes(fv.id)).length;
            return `<button class="dip-sw" type="button" role="switch" aria-checked="${f.favs.includes(fv.id)}" data-act="f-fav" data-v="${fv.id}" aria-label="${esc(fv.name)}, ${n} ${plural(n, 'carte', 'cartes')}">
              <span class="dip-house" aria-hidden="true">${i === 0 ? '<em>ON</em>' : ''}<span class="dip-slot"><span class="dip-knob"></span></span><span class="dip-n">${i + 1}</span></span>
              <span class="dip-l" aria-hidden="true"><span class="dip-name"><i style="--k:${fv.color}"></i>${esc(fv.name)}</span><b>${n} ${plural(n, 'carte', 'cartes')}</b></span></button>`;
          }).join('')}
        </div>
      </div>
      <div class="cmd-foot">
        <button class="btn-ghost" type="button" data-act="f-reset">Tout remettre à zéro</button>
        <button class="btn-ghost" type="button" data-act="filters-close">Refermer</button>
      </div>
    </div>`;
  }
  function activeCount() {
    const f = state.f;
    return (f.state !== 'all' ? 1 : 0) + f.favs.length + (f.sort !== 'number' || f.dir !== 'asc' ? 1 : 0);
  }
  function tileHTML(c) {
    const inner = c.qty > 0
      ? `<span class="cell on"><img src="${src(c)}" alt="" width="444" height="620" loading="lazy" decoding="async"></span>`
      : `<span class="cell off"><span class="led"></span><span class="num">${pad(c.index)}</span><span class="nm">${esc(c.name)}</span></span>`;
    // Parmi les cartes à trouver, une carte déjà possédée dit le tirage qu'on lui cherche.
    const m = state.f.state === 'missing' ? KB.objectifs.manque(c) : [];
    return `<a class="tile" href="#/carte/${c.index}" aria-label="${esc(c.name)}, n° ${c.number}, ${c.qty > 0 ? c.qty + ' ' + plural(c.qty, 'exemplaire', 'exemplaires') : 'manquante'}${m.length ? `, il manque : ${esc(m.join(', '))}` : ''}">${inner}
      <span class="tile-f" aria-hidden="true"><span>${pad(c.index)}</span>${state.f.sort === 'value' ? `<span class="eur">${eur(c.price)}</span>` : m.length ? `<b>+ ${m.length > 1 ? m.length : esc(m[0])}</b>` : c.qty > 0 ? `<b>×${c.qty}</b>` : '<span class="zero">manque</span>'}</span></a>`;
  }
  function renderGrid() {
    const g = $('#grid');
    if (!g) return;
    const list = filtered();
    g.innerHTML = list.length ? list.map(tileHTML).join('') : '<p class="empty-grid">Aucune carte sur ce circuit.<br>Changez un interrupteur ou la recherche.</p>';
    const sort = SORTS.find((s) => s[0] === state.f.sort)[1].toLowerCase();
    $('#result').innerHTML = `<span><b>${list.length}</b> ${plural(list.length, 'carte', 'cartes')}</span><span>tri : ${sort} ${state.f.dir === 'asc' ? '↑' : '↓'}</span>`;
    const cnt = $('#cmd-btn .cnt');
    if (cnt) cnt.textContent = activeCount() || '';
  }
  function syncCmd() {
    const f = state.f;
    $$('[data-act="f-state"]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === f.state)));
    $$('[data-act="f-sort"]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === f.sort)));
    const slide = $('.slide');
    if (slide) slide.style.setProperty('--i', SORTS.findIndex((s) => s[0] === f.sort));
    const dir = $('[data-act="f-dir"]');
    if (dir) { dir.innerHTML = icon(f.dir === 'asc' ? 'i-sort-asc' : 'i-sort-desc'); dir.setAttribute('aria-label', 'Sens du tri : ' + (f.dir === 'asc' ? 'croissant' : 'décroissant')); }
    $$('[data-act="f-fav"]').forEach((b) => b.setAttribute('aria-checked', String(f.favs.includes(b.dataset.v))));
    renderGrid();
  }
  let cmdOpen = false;
  function setCmd(open, fromHash) {
    const cmd = $('#cmd'), btn = $('#cmd-btn');
    if (!cmd) return;
    cmdOpen = open;
    cmd.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    if (!fromHash) setParam('filtres', open ? '1' : null);
  }
  function vCartes() {
    const t = totals();
    return `${topbar()}
    <section class="screen">
      ${head('Q4', 'Mes cartes', `${t.catalogue} au catalogue · ${t.distinct} possédées`)}
      <div class="ctrl" id="ctrl">
        <div class="searchrow">
          <label class="search">${icon('i-search')}<span class="sr">Rechercher une carte</span>
            <input id="q" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Nom ou ${esc(K.exemple)}" value="${esc(state.f.q)}">
            <button class="clear-q" type="button" data-act="q-clear" aria-label="Effacer la recherche"${state.f.q ? '' : ' hidden'}>${icon('i-close', 'ic-s')}</button>
          </label>
          <button class="cmd-btn" id="cmd-btn" type="button" aria-expanded="false" aria-controls="cmd">${icon('i-dip')}Filtres<span class="cnt"></span></button>
        </div>
        <div class="cmd" id="cmd"><div class="cmd-clip">${cmdHTML()}</div></div>
        <p class="result" id="result" aria-live="polite"></p>
        <button class="histo" type="button" data-kb="historique" aria-haspopup="dialog">${icon('i-clock')}Historique : ajouts, échanges, ventes</button>
      </div>
      <div class="grid" id="grid"></div>
    </section>`;
  }
  function bindCartes() {
    const q = $('#q');
    q.addEventListener('input', () => {
      state.f.q = q.value;
      $('.clear-q').hidden = !q.value;
      renderGrid();
    });
    $('#cmd-btn').addEventListener('click', () => setCmd(!cmdOpen));
    renderGrid();
  }
  function applyPreset(p) {
    const f = DEFAULT_F();
    if (p === 'owned') f.state = 'owned';
    else if (p === 'missing') f.state = 'missing';
    else if (p === 'dup') { f.state = 'dup'; f.sort = 'qty'; f.dir = 'desc'; }
    else if (p === 'value') { f.state = 'owned'; f.sort = 'value'; f.dir = 'desc'; }
    else if (p === 'fav') f.favs = [FAV_MAIN.id];
    state.f = f;
    if (cur.name === 'cartes') { const q = $('#q'); if (q) q.value = ''; syncCmd(); }
  }

  /* ---------- fiche carte ---------- */
  function vCarte(i) {
    const c = byIdx.get(i);
    const prev = KB.objectifs.voisine(c, -1), next = KB.objectifs.voisine(c, 1);
    const tirages = KB.objectifs.tirages(c);
    const isFav = c.favorites.includes(FAV_MAIN.id);
    const favs = FAVS.filter((f) => c.favorites.includes(f.id));
    let pips = '';
    // Dix diodes au plus : le nombre écrit à côté dit le reste (×180).
    const nP = Math.min(10, Math.max(7, c.qty));
    for (let k = 0; k < nP; k++) pips += `<i class="${k < c.qty ? 'on' : ''}"></i>`;
    const nav = (x, dir) => (x
      ? `<a href="#/carte/${x.index}" data-kb-carte="${dir === 'précédente' ? 'precedente' : 'suivante'}" aria-label="Carte ${dir} : ${esc(x.name)}, n° ${x.number}">${icon(dir === 'précédente' ? 'i-prev' : 'i-next')}</a>`
      : `<span aria-hidden="true">${icon(dir === 'précédente' ? 'i-prev' : 'i-next')}</span>`);
    return `<section class="screen fiche">
      <header class="subhead">
        <a class="back" href="${KB.retourFiche().hash}" data-kb="retour">${icon('i-back')}${esc(KB.retourFiche().libelle)}</a>
        <span class="mono">Q4 · fiche ${pad(c.index)}</span>
        <span class="cnav">${nav(prev, 'précédente')}${nav(next, 'suivante')}</span>
      </header>
      <div class="stage">
        <span class="via-pin l" aria-hidden="true"></span><span class="via-pin r" aria-hidden="true"></span>
        <div class="stage-frame${c.qty ? '' : ' missing'}">
          <img src="${src(c)}" alt="${esc(c.name)}, carte n° ${c.number}" width="444" height="620" decoding="async">
          ${c.qty > 1 ? `<span class="stage-qty" aria-hidden="true">×${c.qty}</span>` : ''}
          ${c.qty ? '' : `<span class="stage-off">${icon('i-warn')}Manquante</span>`}
        </div>
      </div>
      <div class="actions">
        <button class="btn-volt" type="button" data-act="add-one" data-i="${c.index}">${icon('i-plus')}Ajouter un exemplaire</button>
        <button class="btn-fav" type="button" data-act="fav" data-i="${c.index}" aria-pressed="${isFav}">${icon(isFav ? 'i-flag-on' : 'i-flag')}Favori</button>
      </div>
      ${tirages.length ? `<button class="tirages" type="button" data-kb="tirages:${c.index}" aria-haspopup="dialog">
        <span class="tr-l">${tirages.map((t) => `<span class="tr${t.manque ? ' manque' : t.n ? ' on' : ''}">${esc(t.nom)} <b>${t.manque ? 'à trouver' : t.n ? '×' + t.n : '0'}</b></span>`).join('')}</span>${icon('i-next')}</button>` : ''}
      ${(c.qtyTotale || c.qty) ? `<div class="actions"><button class="btn-fav btn-cede" type="button" data-kb="ceder:${c.index}" aria-haspopup="dialog">${icon('i-trade')}Échanger, donner, vendre…</button></div>` : ''}
      <article class="nameplate">
        <div class="np-top"><span>Fiche de la carte</span><span>${S.code} · ${pad(c.index)}</span></div>
        <h1 class="np-name">${esc(c.name)}</h1>
        <dl class="np-grid">
          <dt>Numéro</dt><dd>${c.number}</dd>
          <dt>Rareté</dt><dd>${esc(c.rarity)}</dd>
          <dt>Illustrateur</dt><dd>${esc(c.illustrator)}</dd>
          <dt>Valeur</dt><dd>${eur(c.price)}</dd>
          <dt>Exemplaires</dt><dd class="np-qty"><span>${c.qty ? '×' + c.qty : '0 · manquante'}</span><span class="pips" aria-hidden="true">${pips}</span></dd>
          <dt>Favoris</dt><dd>${favs.length ? `<span class="chips">${favs.map((f) => `<span class="chip-fav" style="--k:${f.color}">${esc(f.name)}</span>`).join('')}</span>` : '—'}</dd>
        </dl>
      </article>
    </section>`;
  }

  /* ---------- ajout ---------- */
  function suggest(q) {
    q = q.trim();
    if (!q) return [];
    const m = q.match(/^0*(\d+)\s*(\/\s*[A-Za-z0-9]*)?$/);
    if (m) {
      const n = parseInt(m[1], 10);
      const exact = byIdx.get(n);
      const out = exact ? [exact] : [];
      if (!m[2]) cards.forEach((c) => { if (c !== exact && String(c.index).startsWith(String(n)) && out.length < 6) out.push(c); });
      return out;
    }
    const nq = norm(q);
    const starts = [], has = [];
    cards.forEach((c) => {
      const nn = norm(c.name);
      if (nn.startsWith(nq)) starts.push(c);
      else if (nn.includes(nq)) has.push(c);
    });
    return starts.concat(has).slice(0, 6);
  }
  function renderSugg() {
    const ul = $('#sugg'), input = $('#add-in');
    if (!ul) return;
    const q = input.value.trim();
    state.sugg = suggest(q);
    if (!q) { ul.hidden = true; input.setAttribute('aria-expanded', 'false'); return; }
    if (state.sel >= state.sugg.length) state.sel = 0;
    ul.innerHTML = state.sugg.length
      ? state.sugg.map((c, k) => `<li id="sg-${c.index}" role="option" aria-selected="${k === state.sel}" data-i="${c.index}">
          <img src="${src(c)}" alt="" width="444" height="620" loading="lazy">
          <span><span class="sg-n">${esc(c.name)}</span><span class="sg-k">${c.number} · ${esc(c.rarity)}</span></span>
          <span class="sg-q">${c.qty ? '×' + c.qty : 'nouvelle'}</span></li>`).join('')
      : '<li role="option" aria-disabled="true" aria-selected="false"><span class="sg-none">Aucune carte ne répond à « ' + esc(q) + ' ».</span></li>';
    ul.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    const act = state.sugg[state.sel];
    if (act) input.setAttribute('aria-activedescendant', 'sg-' + act.index); else input.removeAttribute('aria-activedescendant');
  }
  function lotHTML() {
    const L = state.lot;
    const charge = KB.booster.charge(L, 'n'), max = KB.booster.max();
    // Dix bornes au plus : au-delà, chacune vaut une part du booster.
    const nb = Math.min(10, max), allumees = charge ? Math.max(1, Math.round(charge / max * nb)) : 0;
    let strip = '';
    for (let k = 0; k < nb; k++) strip += `<i class="${k < allumees ? 'on' : ''}"></i>`;
    let body;
    if (!L.length) {
      let terms = '';
      for (let k = 0; k < 10; k++) terms += `<rect x="${178 + k * 12}" y="22" width="10" height="22" rx="1.5" fill="${k === 0 ? '#FFD60A' : '#1A2027'}" stroke="${k === 0 ? '#FFD60A' : '#3A4450'}"/><circle cx="${183 + k * 12}" cy="33" r="2.4" fill="${k === 0 ? '#6E5700' : '#3A4450'}"/>`;
      body = `<div class="lot-empty">
        <svg class="diag" viewBox="0 0 300 66" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
          <rect x="1" y="18" width="104" height="30" rx="4" fill="#071218" stroke="#66727F"/>
          <text x="11" y="38" font-family="JetBrains Mono, monospace" font-weight="800" font-size="14" fill="#FFD60A">›</text>
          <text x="26" y="38" font-family="JetBrains Mono, monospace" font-weight="600" font-size="13" fill="#D5F1FF">${esc(K.exemple)}</text>
          <path d="M105 33H138V12H158V33H172" fill="none" stroke="#C9803F" stroke-width="2"/>
          <circle cx="138" cy="33" r="3.2" fill="#C9803F"/><rect x="143" y="9" width="10" height="6" fill="#0A0E12" stroke="#C9803F" stroke-width="1.5"/>
          ${terms}
        </svg>
        <p>Saisissez <kbd>${esc(K.exemple)}</kbd>, <kbd>${esc(K.exempleIndex)}</kbd> ou un nom, puis Entrée\u00a0: la carte entre en tête du lot.</p>
        <p>${max} ${KB.booster.unite(max)} au plus par lot. Une carte saisie deux fois monte à ×2 et remonte en tête.</p>
      </div>`;
    } else {
      body = `<ol class="lot" aria-label="Lot en cours, la dernière saisie en tête">${L.map((l, k) => {
        const c = byIdx.get(l.i);
        return `<li class="lot-row${state.flash === l.i ? ' flash' : ''}">
          <span class="lot-th"><img src="${src(c)}" alt="" width="444" height="620"><span class="lot-pos" aria-hidden="true">${pad(k + 1, 2)}</span></span>
          <span class="lot-t"><b>${esc(c.name)}</b><span>${c.number} · ${c.qty ? 'déjà ×' + c.qty : 'nouvelle'}</span>${KB.lot.puce(l)}</span>
          <span class="stepper">
            <button type="button" data-act="lot-dec" data-i="${c.index}" aria-label="${l.n === 1 ? 'Retirer du lot' : 'Un exemplaire de moins'} : ${esc(c.name)}">${icon('i-minus')}</button>
            <output aria-label="${l.n} ${plural(l.n, 'exemplaire', 'exemplaires')}">${l.n}</output>
            <button class="add" type="button" data-act="lot-inc" data-i="${c.index}" aria-label="Un exemplaire de plus : ${esc(c.name)}">${icon('i-plus')}</button>
          </span></li>`;
      }).join('')}</ol>${KB.booster.plein(L, 'n') ? `<p class="lot-full">${icon('i-warn')}Lot plein : ${max} ${KB.booster.unite(max)}. Validez le lot pour en ouvrir un autre.</p>` : ''}`;
    }
    return `<div class="cap"><h2>Le lot à valider</h2><span class="cap-strip" role="img" aria-label="${charge} ${KB.booster.unite(charge)} sur ${max}">${strip}</span></div>${body}`;
  }
  // Raccourcis au pouce : les cartes arrivées en dernier, à rebrancher d'un toucher.
  function quickHTML() {
    const recent = cards.filter((c) => c.qty > 0).sort((a, b) => (b.seq - a.seq) || b.lastAt.localeCompare(a.lastAt) || (b.index - a.index)).slice(0, 8);
    return `<div class="quick"><h2 class="cmd-h">Dernières arrivées <b>un toucher = +1</b></h2>
      <div class="quick-row">${recent.map((c) => `<button class="qk" type="button" data-act="lot-inc" data-i="${c.index}" aria-label="Ajouter au lot : ${esc(c.name)}, n° ${c.number}">
        <img src="${src(c)}" alt="" width="444" height="620" loading="lazy"><span>${pad(c.index)}</span></button>`).join('')}</div></div>`;
  }
  function renderLot() {
    const z = $('#lotzone');
    if (!z) return;
    z.innerHTML = lotHTML();
    const qz = $('#quick');
    const L = state.lot;
    const plein = KB.booster.plein(L, 'n');
    if (qz) qz.innerHTML = plein ? '' : quickHTML();
    const copies = L.reduce((s, l) => s + l.n, 0);
    $('#lotcount').innerHTML = `Lot <b>${KB.booster.charge(L, 'n')}</b>/${KB.booster.max()}`;
    const v = $('#validate');
    v.disabled = !L.length;
    v.innerHTML = `${icon('i-add')}<span>Valider le lot</span><small>${L.length ? `+${copies} ${plural(copies, 'exemplaire', 'exemplaires')} · ${L.length} ${plural(L.length, 'carte', 'cartes')}` : 'lot vide'}</small>`;
    const input = $('#add-in');
    if (input) {
      input.placeholder = plein ? `Lot plein (${KB.booster.max()} ${KB.booster.unite(KB.booster.max())})` : K.exemple + ', ' + K.exempleIndex + ' ou un nom';
    }
    state.flash = null;
  }
  function addToLot(index) {
    const L = state.lot;
    const at = L.findIndex((l) => l.i === index);
    const c = byIdx.get(index);
    if (!KB.booster.accepte(L, 'n', at < 0)) { toast(KB.booster.refus(), true); return false; }
    if (at >= 0) {
      const [l] = L.splice(at, 1);
      l.n++;
      L.unshift(l);
    } else {
      L.unshift({ i: index, n: 1 });
    }
    state.flash = index;
    KB.effet('ajout');
    renderLot();
    const a = $('#ajout-live');
    if (a) a.textContent = `${c.name} ajoutée en tête du lot.`;
    return true;
  }
  function validateLot() {
    if (!state.lot.length) return;
    KB.ajouterLot(state.lot.map((l) => ({ index: l.i, qty: l.n, tirages: l.tirages })));
    let copies = 0, fresh = 0;
    const lines = state.lot.length;
    state.lot.slice().reverse().forEach((l) => {
      const c = byIdx.get(l.i);
      if (!c.qty) { fresh++; c.firstAt = TODAY; }
      c.qty += l.n;
      c.lastAt = TODAY;
      c.seq = ++state.seq;
      copies += l.n;
    });
    state.lot = [];
    renderLot();
    toast(`Lot validé : +${copies} ${plural(copies, 'exemplaire', 'exemplaires')} · ${lines} ${plural(lines, 'carte', 'cartes')}${fresh ? `, dont ${fresh} ${plural(fresh, 'nouvelle', 'nouvelles')}` : ''}.`);
  }
  function vAjout() {
    const th = THEMES[S.theme];
    return `<section class="screen ajout">
      <header class="subhead">
        <a class="back" href="#/accueil" data-act="back" aria-label="Fermer l’ajout">${icon('i-close')}</a>
        <h1>Ajouter des cartes</h1>
        <span class="lotcount" id="lotcount">Lot <b>0</b>/${KB.booster.max()}</span>
      </header>
      <div class="ctx"><span style="--b-from:${th.from};--b-to:${th.to}"><i class="sw"></i>Série ${S.code} · ${esc(S.name)}</span><span>Date · ${TODAY.split('-').reverse().join('/')}</span></div>
      <div class="entry">
        <label class="entry-l" for="add-in"><span>Numéro ou nom</span><span>Entrée = ajouter</span></label>
        <div class="entry-f" data-kb-champ><span class="prompt" aria-hidden="true">›</span>
          <input id="add-in" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="enter"
            placeholder="${esc(K.exemple)}, ${esc(K.exempleIndex)} ou un nom" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="sugg">
          <button class="entry-cam" type="button" data-kb="camera" aria-label="Lire une carte avec la caméra">${icon('i-camera')}</button></div>
        <ul class="sugg" id="sugg" role="listbox" aria-label="Suggestions" hidden></ul>
      </div>
      <p class="sr" id="ajout-live" aria-live="polite"></p>
      <div id="lotzone"></div>
      <div id="quick"></div>
      <div class="validate-bar"><button class="btn-volt" id="validate" type="button" data-act="validate" disabled></button></div>
    </section>`;
  }
  function bindAjout() {
    const input = $('#add-in'), ul = $('#sugg');
    renderLot();
    // La caméra branche sur le même bornier que la saisie.
    KB.lecteur.brancher({
      ajouter: (c) => (addToLot(c.index) ? undefined : 'plein'),
      retirer: (c) => {
        const at = state.lot.findIndex((l) => l.i === c.index);
        if (at >= 0) { state.lot[at].n--; if (!state.lot[at].n) state.lot.splice(at, 1); }
        renderLot();
      },
      ligne: (c) => state.lot.find((l) => l.i === c.index),
      valider: validateLot,
    });
    input.addEventListener('input', () => { state.sel = 0; renderSugg(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!state.sugg.length) return;
        e.preventDefault();
        state.sel = (state.sel + (e.key === 'ArrowDown' ? 1 : -1) + state.sugg.length) % state.sugg.length;
        renderSugg();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const c = state.sugg[state.sel] || state.sugg[0];
        if (c && addToLot(c.index)) { input.value = ''; state.sel = 0; renderSugg(); }
      } else if (e.key === 'Escape' && input.value) {
        e.stopPropagation();
        input.value = '';
        renderSugg();
      }
    });
    ul.addEventListener('pointerdown', (e) => e.preventDefault()); // garder le clavier ouvert
    ul.addEventListener('click', (e) => {
      const li = e.target.closest('li[data-i]');
      if (!li) return;
      if (addToLot(Number(li.dataset.i))) { input.value = ''; state.sel = 0; renderSugg(); input.focus(); }
    });
    document.addEventListener('pointerdown', function off(e) {
      if (!document.body.contains(input)) { document.removeEventListener('pointerdown', off); return; }
      if (!e.target.closest('.entry')) { ul.hidden = true; input.setAttribute('aria-expanded', 'false'); }
    });
    setTimeout(() => input.focus({ preventScroll: true }), 80);
  }

  /* ======================================================================
     LE DISJONCTEUR ET LE SCHÉMA
     ====================================================================== */
  const menu = { open: false, energized: false, timers: [], wiring: null };
  const $menu = $('#menu'), breaker = $('#breaker'), lever = $('#lever');

  function buildMenu() {
    const t = totals(), o = KB.objectifs.actif();
    const r = cur.name;
    const mains = [
      { key: 'accueil', q: 'Q1', href: '#/accueil', ic: 'i-home', label: 'Accueil', meta: `${o.owned} / ${o.total}`, side: 'left' },
      { key: 'series', q: 'Q2', href: '#/series', ic: 'i-series', label: 'Mes séries', meta: `${K.mesSeries.length} ${plural(K.mesSeries.length, 'série', 'séries')}`, side: 'right' },
      { key: 'classeurs', q: 'Q3', href: '#/classeurs', ic: 'i-binder', label: 'Mes classeurs', meta: `${K.mesClasseurs.length} ${plural(K.mesClasseurs.length, 'classeur', 'classeurs')}`, side: 'left' },
      { key: 'cartes', q: 'Q4', href: '#/cartes', ic: 'i-cards', label: 'Mes cartes', meta: `${int(t.qty)} exemplaires`, side: 'right' },
    ];
    $('#mains').innerHTML = mains.map((m) => `<a class="node" href="${m.href}" data-node="${m.key}" data-side="${m.side}"${r === m.key || (m.key === 'cartes' && r === 'carte') || (m.key === 'classeurs' && r === 'classeur') ? ' aria-current="page"' : ''}>
      <span class="nd-top"><span class="nd-code">${m.q}</span><span class="nd-led" aria-hidden="true"></span></span>
      <span class="nd-row">${icon(m.ic)}<b>${m.label}</b></span>
      <span class="nd-meta">${m.meta}</span></a>`).join('');
    const sec = [
      { label: 'Vérifier une carte', ic: 'i-verifier', kb: 'verifier', meta: 'l’ai-je déjà' },
      { label: 'Carnet d’échange', ic: 'i-echange', kb: 'carnet', meta: 'je cherche, j’échange' },
      { label: 'Catalogue des séries', ic: 'i-layers', kb: 'catalogue', meta: 'suivre une série' },
      { label: 'Réglages', ic: 'i-sliders', kb: 'reglages', meta: 'thème, compte' },
    ];
    $('#bn-grid').innerHTML = sec.map((s) => (s.preset
      ? `<a class="term-btn" href="#/cartes" data-preset="${s.preset}">${icon(s.ic)}<span>${s.label}<small>${s.meta}</small></span></a>`
      : `<button class="term-btn" type="button" data-act="kb" data-k="${s.kb}">${icon(s.ic)}<span>${s.label}<small>${s.meta}</small></span></button>`)).join('');
  }

  // Le câblage se mesure sur la page réelle : les pistes suivent les nœuds quelle que soit la largeur.
  function drawWires() {
    const board = $('#board'), svg = $('#wires');
    const B = board.getBoundingClientRect();
    const W = Math.round(B.width), H = Math.round(B.height);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const R = (el) => {
      const r = el.getBoundingClientRect();
      return { l: r.left - B.left, r: r.right - B.left, t: r.top - B.top, b: r.bottom - B.top, cx: r.left + r.width / 2 - B.left, cy: r.top + r.height / 2 - B.top };
    };
    const brk = R(breaker), add = R($('.node-add', board)), bn = R($('.bornier', board));
    const nodes = $$('#mains .node').map((el) => Object.assign({ el, side: el.dataset.side }, R(el)));
    const xL = 13, xR = W - 13;
    const yBus = Math.round((Math.max(...nodes.map((n) => n.b)) + add.t) / 2);
    const bx = Math.round(brk.cx);
    const segs = [], arrivals = [], dots = [], fuses = [];
    const seg = (d, len, at, main) => segs.push({ d, len: Math.max(1, Math.abs(len)), at, main });
    const S0 = brk.t - yBus;
    seg(`M${bx} ${brk.t}V${yBus}`, S0, 0);
    seg(`M${bx} ${yBus}H${xL}`, bx - xL, S0);
    seg(`M${bx} ${yBus}H${xR}`, xR - bx, S0);
    const atL = S0 + (bx - xL), atR = S0 + (xR - bx);
    const top = Math.round(bn.cy);
    seg(`M${xL} ${yBus}V${top}`, yBus - top, atL);
    seg(`M${xR} ${yBus}V${top}`, yBus - top, atR);
    dots.push([bx, yBus], [xL, yBus], [xR, yBus], [xL, top], [xR, top]);
    nodes.forEach((n) => {
      const left = n.side === 'left';
      const x0 = left ? xL : xR, x1 = left ? n.l : n.r, y = Math.round(n.cy);
      const at = (left ? atL : atR) + (yBus - y);
      seg(`M${x0} ${y}H${x1}`, x1 - x0, at);
      dots.push([x0, y]);
      fuses.push([(x0 + x1) / 2, y]);
      arrivals.push({ el: n.el, at: at + Math.abs(x1 - x0) });
    });
    seg(`M${xL} ${top}H${bn.l}`, bn.l - xL, atL + (yBus - top));
    seg(`M${xR} ${top}H${bn.r}`, xR - bn.r, atR + (yBus - top));
    arrivals.push({ el: $('.bornier', board), at: atL + (yBus - top) + (bn.l - xL) });
    const ay = Math.round(add.cy);
    seg(`M${brk.l} ${ay}H${add.r}`, brk.l - add.r, 0, true);
    arrivals.push({ el: $('.node-add', board), at: brk.l - add.r });
    const paths = (cls) => segs.map((s) => `<path class="${cls}${s.main ? ' w-main' : ''}" d="${s.d}"/>`).join('');
    svg.innerHTML = paths('w-base') + paths('w-live') + segs.filter((s) => !s.main).map((s) => `<path class="w-flow" d="${s.d}"/>`).join('')
      + fuses.map(([x, y]) => `<rect class="w-fuse" x="${x - 5}" y="${y - 3}" width="10" height="6"/>`).join('')
      + dots.map(([x, y]) => `<circle class="w-node" cx="${x}" cy="${y}" r="3.6"/>`).join('')
      + `<circle class="w-node" cx="${add.r}" cy="${ay}" r="4.5" style="fill:var(--volt)"/>`;
    menu.wiring = { segs, arrivals };
  }
  function energize(animated) {
    const { segs, arrivals } = menu.wiring;
    const lives = $$('#wires .w-live');
    const V = 1.05, D0 = 150;
    menu.timers.forEach(clearTimeout);
    menu.timers = [];
    if (!animated || !motion()) {
      lives.forEach((p) => { p.style.strokeDasharray = 'none'; });
      arrivals.forEach((a) => a.el.classList.add('live'));
      $menu.classList.add('live');
      menu.energized = true;
      return;
    }
    lives.forEach((p, k) => {
      const s = segs[k];
      p.style.strokeDasharray = `${s.len} ${s.len}`;
      p.animate([{ strokeDashoffset: s.len }, { strokeDashoffset: 0 }], { duration: s.len / V, delay: D0 + s.at / V, easing: 'linear', fill: 'both' });
    });
    let last = 0;
    arrivals.forEach((a) => {
      const t = D0 + a.at / V;
      last = Math.max(last, t);
      menu.timers.push(setTimeout(() => a.el.classList.add('live'), t));
    });
    menu.timers.push(setTimeout(() => { $menu.classList.add('live'); menu.energized = true; }, last + 60));
  }
  function openMenu(fromHash) {
    if (menu.open) return;
    if (sheetOpen) closeSheet();
    menu.open = true;
    menu.energized = false;
    buildMenu();
    document.body.classList.add('menu-open', 'locked');
    breaker.classList.add('on');
    breaker.setAttribute('aria-expanded', 'true');
    breaker.setAttribute('aria-label', 'Fermer le menu');
    $menu.classList.remove('closing', 'live');
    $menu.classList.add('open');
    $menu.setAttribute('aria-hidden', 'false');
    $$('.live', $menu).forEach((n) => n.classList.remove('live'));
    if (motion()) { $menu.classList.remove('flash'); void $menu.offsetWidth; $menu.classList.add('flash'); }
    if (!fromHash) setParam('menu', '1');
    const go = () => {
      if (!menu.open) return;
      drawWires();
      energize(true);
    };
    (document.fonts && document.fonts.status !== 'loaded' ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(go));
    setTimeout(() => { if (menu.open && document.activeElement !== breaker) { const a = $('.node-add'); if (a) a.focus({ preventScroll: true }); } }, 60);
  }
  function closeMenu(fromHash) {
    if (!menu.open) return;
    menu.open = false;
    menu.timers.forEach(clearTimeout);
    menu.timers = [];
    document.body.classList.remove('menu-open');
    if (!sheetOpen) document.body.classList.remove('locked');
    breaker.classList.remove('on');
    breaker.setAttribute('aria-expanded', 'false');
    breaker.setAttribute('aria-label', 'Ouvrir le menu');
    $menu.classList.remove('open', 'live', 'flash');
    $menu.classList.add('closing');
    $menu.setAttribute('aria-hidden', 'true');
    setTimeout(() => { if (!menu.open) $menu.classList.remove('closing'); }, 260);
    if (!fromHash) setParam('menu', null);
  }

  // Le geste : relever le levier au pouce (ou le toucher, ou Entrée).
  (function bindBreaker() {
    let drag = null, swallow = false;
    const TRAVEL = 21;
    breaker.addEventListener('pointerdown', (e) => {
      drag = { y0: e.clientY, on: menu.open, moved: false };
      try { breaker.setPointerCapture(e.pointerId); } catch (err) { /* rien */ }
    });
    breaker.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dy = e.clientY - drag.y0;
      if (Math.abs(dy) > 5) drag.moved = true;
      if (!drag.moved) return;
      const y = Math.max(-TRAVEL, Math.min(0, (drag.on ? -TRAVEL : 0) + dy));
      lever.style.transition = 'none';
      lever.style.transform = `translateY(${y}px)`;
    });
    const end = (e) => {
      if (!drag) return;
      const dy = e.clientY - drag.y0;
      lever.style.transition = '';
      lever.style.transform = '';
      if (drag.moved) {
        swallow = true;
        setTimeout(() => { swallow = false; }, 350);
        if (!drag.on && dy < -10) openMenu();
        else if (drag.on && dy > 10) closeMenu();
      }
      drag = null;
    };
    breaker.addEventListener('pointerup', end);
    breaker.addEventListener('pointercancel', () => { drag = null; lever.style.transition = ''; lever.style.transform = ''; });
    breaker.addEventListener('click', () => {
      if (swallow) { swallow = false; return; }
      if (menu.open) closeMenu(); else openMenu();
    });
  })();

  /* ======================================================================
     ROUTEUR
     ====================================================================== */
  const ROUTES = ['accueil', 'series', 'classeurs', 'classeur', 'cartes', 'carte', 'ajout'];
  const cur = { key: null, name: null };
  function parse() {
    const raw = location.hash.replace(/^#\/?/, '');
    const qi = raw.indexOf('?');
    const path = qi >= 0 ? raw.slice(0, qi) : raw;
    const params = new URLSearchParams(qi >= 0 ? raw.slice(qi + 1) : '');
    const parts = path.split('/').filter(Boolean);
    const name = parts[0] || '';
    let arg = parts[1];
    if (!ROUTES.includes(name)) return null;
    if (name === 'classeur') {
      let n = parseInt(arg, 10);
      if (!(n >= 1)) n = state.page || 1;
      arg = Math.min(pages(), Math.max(1, n));
    } else if (name === 'carte') {
      const n = parseInt(arg, 10);
      if (!byIdx.has(n)) return null;
      arg = n;
    } else arg = undefined;
    return { name, arg, params };
  }
  function setParam(k, v) {
    const raw = location.hash.replace(/^#/, '');
    const qi = raw.indexOf('?');
    const path = qi >= 0 ? raw.slice(0, qi) : raw;
    const p = new URLSearchParams(qi >= 0 ? raw.slice(qi + 1) : '');
    if (v == null) p.delete(k); else p.set(k, v);
    const q = p.toString();
    history.replaceState(null, '', '#' + path + (q ? '?' + q : ''));
  }
  function go(hash) {
    if (location.hash === hash) onRoute(); else location.hash = hash;
  }
  // `surPlace` : on refait l'écran sous les yeux, sans remonter en haut ni prendre le focus.
  function render(r, surPlace) {
    document.body.classList.forEach((c) => { if (c.indexOf('route-') === 0) document.body.classList.remove(c); });
    document.body.classList.add('route-' + r.name);
    if (cmdOpen) cmdOpen = false;
    const v = $('#view');
    const html = { accueil: vAccueil, series: () => vBaie('series'), classeurs: () => vBaie('classeurs'), classeur: () => vClasseur(r.arg), cartes: vCartes, carte: () => vCarte(r.arg), ajout: vAjout }[r.name]();
    v.innerHTML = html;
    if (!surPlace) window.scrollTo(0, 0);
    if (r.name === 'accueil') lcdSelfTest();
    else if (r.name === 'series' || r.name === 'classeurs') bindBaie();
    else if (r.name === 'classeur') { binderChrome(false); bindPcb(); }
    else if (r.name === 'cartes') bindCartes();
    else if (r.name === 'ajout') bindAjout();
    const titles = { accueil: 'Tableau de bord', series: 'Mes séries', classeurs: 'Mes classeurs', classeur: 'Classeur · page ' + r.arg, cartes: 'Mes cartes', carte: 'Fiche carte', ajout: 'Ajouter des cartes' };
    document.title = `${titles[r.name]} · Kibôtos`;
    if (surPlace) return;
    if (state.nav > 0 && r.name !== 'ajout') v.focus({ preventScroll: true });
    state.nav++;
  }
  function syncOverlays(r) {
    const wantMenu = r.params.get('menu') === '1';
    if (wantMenu && !menu.open) openMenu(true);
    else if (!wantMenu && menu.open) closeMenu(true);
    const wantSheet = r.name === 'classeur' && r.params.get('reglages') === '1';
    if (wantSheet && !sheetOpen) openSheet(true);
    else if (!wantSheet && sheetOpen) closeSheet(true);
    if (r.name === 'cartes') setCmd(r.params.get('filtres') === '1', true);
  }
  function onRoute() {
    const r = parse();
    if (!r) { history.replaceState(null, '', '#/accueil'); onRoute(); return; }
    const q = r.params.toString();
    const want = '#/' + r.name + (r.arg != null ? '/' + r.arg : '') + (q ? '?' + q : '');
    if (location.hash !== want) history.replaceState(null, '', want);
    const key = r.name + '/' + (r.arg != null ? r.arg : '');
    if (key !== cur.key) {
      cur.key = key;
      cur.name = r.name;
      render(r);
    }
    syncOverlays(r);
  }

  // Un autre objectif, un tirage déclaré : le même écran, au même endroit, sans entrée d'historique.
  KB.objectifs.quandChange(({ page }) => {
    if (cur.name === 'classeur') history.replaceState(null, '', location.hash.replace(/^#\/classeur(\/\d+)?/, '#/classeur/' + page));
    const r = parse(), y = window.scrollY;
    cur.key = r.name + '/' + (r.arg != null ? r.arg : '');
    render(r, true);
    syncOverlays(r);
    if (sheetOpen) $('#sheet-in').innerHTML = sheetHTML();
    window.scrollTo(0, y);
  });

  /* ---------- message ---------- */
  let toastT;
  function toast(msg, warn) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.toggle('warn', !!warn);
    t.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('show'), 2800);
  }

  /* ---------- événements ---------- */
  document.addEventListener('click', (e) => {
    const biblio = e.target.closest('[data-biblio-filtre], [data-biblio-tri], [data-biblio-chercher]');
    if (biblio) { commanderBaie(biblio); return; }
    const el = e.target.closest('[data-act], [data-preset], a[href^="#/"]');
    if (!el) return;
    const inMenu = !!el.closest('#menu');
    if (el.dataset.preset) applyPreset(el.dataset.preset);

    // Dans le schéma : le courant file vers le nœud choisi, le disjoncteur retombe, on y va.
    if (inMenu && el.tagName === 'A') {
      e.preventDefault();
      const href = el.getAttribute('href');
      el.classList.add('chosen');
      setTimeout(() => go(href), motion() ? 190 : 0);
      return;
    }
    const act = el.dataset.act;
    if (!act) return;
    switch (act) {
      case 'menu-close': closeMenu(); break;
      case 'kb': closeMenu(); KB.aller(el.dataset.k); break;
      case 'settings': openSheet(); break;
      case 'settings-close': closeSheet(); break;
      case 'prev': goPage(state.page - 1, -1); break;
      case 'next': goPage(state.page + 1, 1); break;
      case 'mark': {
        state.markComplete = !state.markComplete;
        store.set('markComplete', state.markComplete);
        el.setAttribute('aria-checked', String(state.markComplete));
        binderChrome(true);
        break;
      }
      case 'goto': {
        const p = Number(el.dataset.page);
        closeSheet();
        goPage(p);
        break;
      }
      case 'next-missing': {
        const p = nextMissingPage(state.page);
        closeSheet();
        if (p) goPage(p, p > state.page ? 1 : -1);
        else toast('Plus rien à trouver : le classeur est complet.');
        break;
      }
      case 'f-state': state.f.state = el.dataset.v; syncCmd(); break;
      case 'f-sort': {
        const s = SORTS.find((x) => x[0] === el.dataset.v);
        if (state.f.sort !== s[0]) { state.f.sort = s[0]; state.f.dir = s[2]; }
        syncCmd();
        break;
      }
      case 'f-dir': state.f.dir = state.f.dir === 'asc' ? 'desc' : 'asc'; syncCmd(); break;
      case 'f-fav': {
        const id = el.dataset.v;
        const i = state.f.favs.indexOf(id);
        if (i >= 0) state.f.favs.splice(i, 1); else state.f.favs.push(id);
        syncCmd();
        break;
      }
      case 'f-reset': {
        const q = state.f.q;
        state.f = DEFAULT_F();
        state.f.q = q;
        syncCmd();
        break;
      }
      case 'filters-close': setCmd(false); $('#cmd-btn').focus(); break;
      case 'q-clear': { const q = $('#q'); q.value = ''; state.f.q = ''; el.hidden = true; renderGrid(); q.focus(); break; }
      case 'biblio-fermer': {
        e.preventDefault();
        $('#bb').removeAttribute('data-cherche');
        if ($('[data-biblio-q]').value) { $('[data-biblio-q]').value = ''; reglerBaie({ q: '' }); }
        $('[data-biblio-chercher]').focus();
        break;
      }
      case 'back':
        if (state.nav > 1) { e.preventDefault(); history.back(); }
        break;
      case 'add-one': {
        const c = byIdx.get(Number(el.dataset.i));
        KB.ajouterExemplaire(c);
        if (!c.qty) c.firstAt = TODAY;
        c.qty++;
        c.lastAt = TODAY;
        c.seq = ++state.seq;
        cur.key = null;
        onRoute();
        toast(`${c.name} : un exemplaire de plus, ×${c.qty}.`);
        break;
      }
      case 'fav': {
        const c = byIdx.get(Number(el.dataset.i));
        if (!KB.peutFavori(c)) break;
        const i = c.favorites.indexOf(FAV_MAIN.id);
        KB.favori(c, FAV_MAIN.id, i < 0);
        if (i >= 0) c.favorites.splice(i, 1); else c.favorites.push(FAV_MAIN.id);
        cur.key = null;
        onRoute();
        const b = $('.btn-fav');
        if (b) b.focus({ preventScroll: true });
        toast(i >= 0 ? `Retirée de « ${FAV_MAIN.name} ».` : `Ajoutée à « ${FAV_MAIN.name} ».`);
        break;
      }
      case 'lot-inc': addToLot(Number(el.dataset.i)); break;
      case 'lot-dec': {
        const idx = Number(el.dataset.i);
        const at = state.lot.findIndex((l) => l.i === idx);
        if (at >= 0) { state.lot[at].n--; if (!state.lot[at].n) state.lot.splice(at, 1); }
        renderLot();
        break;
      }
      case 'validate': validateLot(); break;
      default: break;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (menu.open) { closeMenu(); breaker.focus(); } else if (sheetOpen) closeSheet(); else if (cmdOpen) setCmd(false);
      return;
    }
    if (cur.name !== 'classeur' || menu.open || sheetOpen) return;
    const tag = (e.target && e.target.tagName ? e.target.tagName : '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); goPage(state.page + 1, 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); goPage(state.page - 1, -1); }
  });

  let rz;
  window.addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout(() => { if (menu.open) { drawWires(); energize(false); } }, 120);
  });
  window.addEventListener('hashchange', onRoute);
  if (!location.hash || location.hash === '#' || location.hash === '#/') history.replaceState(null, '', '#/accueil');
  onRoute();
})();
