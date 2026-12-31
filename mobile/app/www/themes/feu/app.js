/* Kibôtos · La forge — thème feu de l'application mobile.
   Pas de module ni de framework.
   L'écran répond tout de suite ; ajouts, favoris et lots partent au serveur par window.KB. */
(() => {
  'use strict';

  const K = window.KIBOTOS;
  const IMG = K.imageBase;
  const SERIE = K.series.find((s) => s.id === K.currentSeriesId) || K.series[0];
  const BUT = KB.objectifs;
  const BIBLIO = KB.bibliotheque;
  // Les cartes du noyau, sans copie : ses objectifs se recomptent dès qu'une quantité change ici.
  const cards = K.cards;
  for (const c of cards) c.seq = 0;
  const byIndex = new Map(cards.map((c) => [c.index, c]));
  const TODAY = K.today;
  const AN = TODAY.slice(0, 4);
  const FAVS = K.favorites;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const calm = () => motion.matches;
  let SEQ = 0;

  const app = document.getElementById('app');
  const hub = document.getElementById('foyer');
  const forge = document.getElementById('forge');
  const flamesSvg = forge.querySelector('.forge-flames');
  const navEl = forge.querySelector('.forge-nav');
  const atelierEl = forge.querySelector('.forge-atelier');

  /* ---------- outils ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const pad = (n, w = 3) => String(n).padStart(w, '0');
  const grp = (s) => s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const num = (n) => grp(String(Math.round(n)));
  const eur = (n) => { const [a, b] = n.toFixed(2).split('.'); return `${grp(a)},${b} €`; };
  const plural = (n, one, many) => `${num(n)} ${n > 1 ? many : one}`;
  const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const jour = (d) => { if (!d) return '—'; const [, m, j] = d.split('-'); return `${+j} ${MOIS[+m - 1]}`; };
  const fold = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const icon = (id, cls = '') => `<svg class="ic ${cls}" aria-hidden="true" focusable="false"><use href="#${id}"/></svg>`;
  const pic = (c, { cls = '', lazy = false, alt = '' } = {}) =>
    `<img class="${cls}" src="${IMG}${c.image}" alt="${esc(alt)}" width="63" height="88" decoding="async" draggable="false"${lazy ? ' loading="lazy"' : ''}>`;

  const store = {
    get(k, d) { try { const v = localStorage.getItem(`kibotos-feu:${k}`); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(`kibotos-feu:${k}`, v); } catch (e) { /* stockage refusé : tant pis, on garde en mémoire */ } },
  };

  const TOUTES = [1, 1, 1, 1, 1, 1, 1, 1];
  // Pour un objectif, une carte possédée peut encore manquer d'un tirage : « À trouver » ne se lit pas sur
  // la seule quantité, et laisse donc toute la jauge ouverte.
  const PRESETS = [
    { id: 'toutes', label: () => 'Toutes', levels: () => TOUTES },
    { id: 'manquantes', label: () => (BUT.actif().cle ? 'À trouver' : 'Manquantes'), levels: () => (BUT.actif().cle ? TOUTES : [1, 0, 0, 0, 0, 0, 0, 0]), garde: BUT.aTrouver },
    { id: 'possedees', label: () => 'Possédées', levels: () => [0, 1, 1, 1, 1, 1, 1, 1] },
    { id: 'double', label: () => 'En double', levels: () => [0, 0, 1, 1, 1, 1, 1, 1] },
  ];
  const TRIS = [
    { id: 'numero', label: 'Numéro', sens: 1 },
    { id: 'valeur', label: 'Valeur', sens: -1 },
    { id: 'quantite', label: 'Quantité', sens: -1 },
    { id: 'date', label: 'Date', sens: -1 },
  ];
  // Chaleur d'une carte = son nombre d'exemplaires : de la cendre froide (0) au blanc (7 et plus).
  const HEAT = ['#8fa3b3', '#e0502b', '#f2632a', '#ff7a1f', '#ff982e', '#ffb340', '#ffd06a', '#fff0c2'];

  const S = {
    hand: store.get('main', 'droite') === 'gauche' ? 'gauche' : 'droite',
    mark: store.get('marque', '1') === '1',
    view: '', page: 1, reglages: false, drawer: false,
    f: { preset: 'toutes', levels: TOUTES.slice(), q: '', tri: 'numero', sens: 1, fav: '' },
    lot: [], hot: 0,
    quoi: 'classeurs', livres: [], rayon: null, cherche: false,
    forge: false, geo: null,
  };

  /* ---------- calculs ---------- */
  function totals() {
    const t = { catalogue: cards.length, distinct: 0, qty: 0, singles: 0, dupCards: 0, dupCopies: 0, value: 0, catalogValue: 0 };
    for (const c of cards) {
      t.catalogValue += c.price;
      if (!c.qty) continue;
      t.distinct++; t.qty += c.qty; t.value += c.qty * c.price;
      if (c.qty === 1) t.singles++; else { t.dupCards++; t.dupCopies += c.qty; }
    }
    t.extra = t.qty - t.distinct;
    return t;
  }
  // Le classeur range les cartes de l'objectif poursuivi comme sur l'étagère (KB.classeur) : une pochette peut rester vide.
  const pages = () => KB.classeur.pages();
  const pageCards = (p) => KB.classeur.cartes(p);
  /** Une page : pochettes garnies, cartes encore à trouver (absentes, ou un tirage en moins), état. */
  function pageInfo(p) {
    const { garnies: owned, reste, cartes, statut: status } = KB.classeur.etat(p);
    return { page: p, owned, reste, slots: cartes.length, status };
  }
  function pageStats() {
    const s = { complete: 0, partielle: 0, vide: 0 };
    for (let p = 1, n = pages(); p <= n; p++) s[pageInfo(p).status]++;
    return s;
  }
  function nextMissing(from) {
    const n = pages();
    for (let k = 1; k <= n; k++) {
      const p = ((from - 1 + k) % n) + 1;
      const c = pageCards(p).find(BUT.aTrouver);
      if (c) return { page: p, card: c };
    }
    return null;
  }
  const lastArrivals = () => cards.filter((c) => c.qty > 0)
    .sort((a, b) => (b.lastAt || '').localeCompare(a.lastAt || '') || b.seq - a.seq || b.index - a.index);

  /* ---------- routeur ---------- */
  const TITLES = { accueil: 'Accueil', series: 'Mes séries', classeurs: 'Mes classeurs', classeur: 'Classeur', cartes: 'Mes cartes', carte: 'Fiche carte', ajout: 'Ajouter des cartes' };
  const VIEWS = { accueil: viewAccueil, series: () => viewRatelier('series'), classeurs: () => viewRatelier('classeurs'), classeur: viewClasseur, cartes: viewCartes, carte: viewCarte, ajout: viewAjout };
  const MOUNTS = { series: mountRatelier, classeurs: mountRatelier, classeur: mountClasseur, cartes: mountCartes, ajout: mountAjout };

  function parse() {
    const h = location.hash.replace(/^#\/?/, '');
    const i = h.indexOf('?');
    const path = (i < 0 ? h : h.slice(0, i)).split('/').filter(Boolean);
    return { name: path[0] || '', arg: path[1], q: new URLSearchParams(i < 0 ? '' : h.slice(i + 1)) };
  }
  const setHash = (h) => { if (location.hash !== h) history.replaceState(null, '', h); };
  const go = (h) => { if (location.hash === h) route(); else location.hash = h; };

  function route() {
    const r = parse();
    if (!VIEWS[r.name]) { location.replace('#/accueil'); return; }
    if (r.name === 'carte' && !byIndex.has(+r.arg)) { location.replace('#/cartes'); return; }
    if (r.name === 'classeur') {
      const p = parseInt(r.arg, 10);
      const juste = Math.min(Math.max(p || 1, 1), pages());
      if (p !== juste) { location.replace(`#/classeur/${juste}${r.q.toString() ? `?${r.q}` : ''}`); return; }
      if (S.view === 'classeur' && $('#frame')) {
        // Même écran : on tourne la page au lieu de tout redessiner.
        if (p !== S.page) turnTo(p, p > S.page ? 1 : -1, true);
        setReglages(r.q.get('reglages') === '1', true);
        syncForge(r.q);
        return;
      }
      S.page = p;
      S.reglages = r.q.get('reglages') === '1';
    }
    if (r.name === 'cartes') S.drawer = r.q.get('filtres') === '1';
    const before = S.view;
    dessiner(r);
    if (before !== r.name || r.name === 'carte') window.scrollTo(0, 0);
    syncForge(r.q);
  }

  function dessiner(r) {
    S.view = r.name;
    clearTimeout(S.turnTimer);
    app.className = `view view--${r.name}`;
    app.innerHTML = VIEWS[r.name](r);
    document.title = `${TITLES[r.name]} · Kibôtos`;
    if (MOUNTS[r.name]) MOUNTS[r.name](r);
  }

  /** Un autre objectif, ou un tirage de plus : le même écran, à la même place, avec les nouveaux comptes. */
  function redessiner({ page }) {
    if (S.f.preset) applyPreset(S.f.preset);
    if (S.view === 'classeur') {
      S.page = page;
      setHash(`#/classeur/${page}${S.reglages ? '?reglages=1' : ''}`);
    }
    const y = window.scrollY;
    dessiner(parse());
    window.scrollTo(0, y);
  }

  /* ---------- l'objectif poursuivi ---------- */
  /** L'objectif, sa mesure en un filet de métal, et le moyen d'en changer. Rien si la série n'en propose pas. */
  function butHTML(avecPart) {
    if (!BUT.liste().length) return '';
    const a = BUT.actif(), part = `${Math.floor(a.pct)} %`;
    return `<button type="button" class="but" data-kb="objectifs" aria-haspopup="dialog" aria-label="Objectif : ${esc(a.nom)}, ${part}. En changer" style="--p:${a.pct}%">
      <span class="but-t">${esc(a.nom)}${avecPart ? ` · <b>${part}</b>` : ''}</span>${icon('i-suiv')}</button>`;
  }
  /** « + Reverse » au coin d'une carte qu'on a déjà, tant qu'un tirage de l'objectif lui manque. */
  function tirageFroid(c) {
    const m = BUT.manque(c);
    if (!m.length) return '';
    const mots = `À trouver : ${esc(m.join(', '))}`;
    return `<span class="tirage-froid" data-kb-manque="${c.index}" role="img" title="${mots}" aria-label="${mots}">+<b>${m.length > 1 ? `${m.length} tirages` : esc(m[0])}</b></span>`;
  }

  /* ---------- accueil ---------- */
  function crucible(pct) {
    const top = 126 - 104 * (pct / 100);
    return `<svg class="crucible" viewBox="0 0 120 150" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="cr-molten" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff4dc"/><stop offset=".08" stop-color="#ffd06a"/>
          <stop offset=".45" stop-color="#ff7a1f"/><stop offset="1" stop-color="#9c1f14"/>
        </linearGradient>
        <linearGradient id="cr-iron" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#4a382e"/><stop offset=".35" stop-color="#2e231d"/><stop offset="1" stop-color="#1a1310"/>
        </linearGradient>
        <clipPath id="cr-cavity"><path d="M20 22h80l-9 104H29z"/></clipPath>
      </defs>
      <path d="M6 12h108l-4 10-10 114-6 6H26l-6-6L10 22z" fill="url(#cr-iron)" stroke="#6b5244" stroke-width="1.5"/>
      <path d="M20 22h80l-9 104H29z" fill="#0b0706"/>
      <g clip-path="url(#cr-cavity)">
        <rect x="0" y="${top.toFixed(1)}" width="120" height="140" fill="url(#cr-molten)"/>
        <rect x="0" y="${top.toFixed(1)}" width="120" height="2.5" fill="#fff4dc"/>
        <circle class="bubble b1" cx="46" cy="${(top + 30).toFixed(1)}" r="2.6" fill="#ffd06a"/>
        <circle class="bubble b2" cx="70" cy="${(top + 52).toFixed(1)}" r="1.8" fill="#fff0c2"/>
        <circle class="bubble b3" cx="58" cy="${(top + 74).toFixed(1)}" r="2.2" fill="#ffd06a"/>
      </g>
      <path d="M2 9h116v6H2z" fill="#5a4236"/>
      <path d="M2 9h116" stroke="#a08070" stroke-width="1"/>
      <g stroke="#a08070" stroke-width="1.5">
        <path d="M104 48h7M106 74h5M101 100h7"/>
      </g>
    </svg>`;
  }

  /** Le classeur que montre l'accueil, et le moyen d'en changer (noyau : data-kb="choisir-classeur"). */
  function choixClasseur() {
    const ici = K.mesClasseurs.find((x) => x.courant) || K.mesClasseurs[0];
    return `<button type="button" class="classeur-affiche btn-iron ch" data-kb="choisir-classeur" aria-haspopup="dialog">
        <span class="ca-dos" aria-hidden="true" style="background:${ici.fond};color:${ici.couverture.ink}">${esc(SERIE.code)}</span>
        <span class="ca-txt"><small>Classeur affiché${SERIE.accueil === K.niveau ? ' · celui de l’accueil' : ''}</small><b>${esc(K.niveauTitre)}</b></span>
        <span class="ca-go">Changer${icon('i-suiv')}</span></button>`;
  }

  function viewAccueil() {
    const t = totals();
    const but = BUT.actif();
    const choixBut = butHTML(false);
    const owned = cards.filter((c) => c.qty > 0);
    const cher = owned.reduce((a, b) => (!a || b.price > a.price ? b : a), null);
    const rep = owned.reduce((a, b) => (!a || b.qty > a.qty ? b : a), null);
    const der = lastArrivals()[0];
    const hist = [0, 0, 0, 0, 0, 0, 0];
    owned.forEach((c) => { hist[Math.min(c.qty, 7) - 1]++; });
    const max = Math.max(...hist);
    const piece = (c, k, v) => `<a class="piece" href="#/carte/${c.index}">
        <span class="piece-k">${k}</span>
        <span class="piece-img">${pic(c)}</span>
        <span class="piece-n">${esc(c.name)}</span>
        <span class="piece-v">${v}</span>
      </a>`;
    return `<section class="screen accueil">
      <header class="mast">
        <h1 class="wordmark">Kibôtos</h1>
        <p class="mast-sub"><span>Forge de collection</span><span>${jour(TODAY)} ${AN}</span></p>
      </header>
      ${choixClasseur()}

      <section class="creuset" aria-labelledby="cr-t">
        <div class="creuset-tete"><h2 id="cr-t" class="kicker">Le creuset${choixBut ? '' : ` · ${esc(SERIE.name)}`}</h2>${choixBut}</div>
        <div class="creuset-body">
          ${crucible(but.pct)}
          <div class="creuset-read">
            <p class="creuset-pct"><span class="hot-num">${Math.floor(but.pct)}</span><span class="creuset-unit">%</span></p>
            <p class="creuset-frac"><b>${num(but.owned)} / ${num(but.total)}</b> ${but.total > but.cartes ? 'cartes et tirages' : 'cartes différentes'}</p>
            <p class="creuset-note">${but.manque ? `Encore ${num(but.manque)} à trouver.` : 'Il ne manque plus rien.'}</p>
          </div>
        </div>
      </section>

      <section class="lingots" aria-label="Les compteurs">
        <div class="lingot"><b>${num(t.qty)}</b><span>exemplaires</span><small>doublons compris</small></div>
        <div class="lingot"><b>${num(t.dupCards)}</b><span>cartes en double</span><small>${t.singles} en un seul exemplaire</small></div>
        <div class="lingot"><b>${num(t.extra)}</b><span>exemplaires en trop</span><small>au-delà du premier</small></div>
        <div class="lingot lingot--froid"><b>${num(but.manque)}</b><span>${but.cle ? 'à trouver' : 'manquantes'}</span><small>${but.cle ? `pour « ${esc(but.nom)} »` : `sur ${t.catalogue} au catalogue`}</small></div>
        <div class="lingot lingot--or"><span>valeur</span><b>${eur(t.value)}</b><small>catalogue entier : ${eur(t.catalogValue)}</small></div>
      </section>

      ${cher ? `<section class="pieces" aria-labelledby="pc-t">
        <h2 id="pc-t" class="sec-t">Pièces de la forge</h2>
        <div class="pieces-row">
          ${piece(cher, 'la plus chère', eur(cher.price))}
          ${piece(rep, 'la plus répétée', `×${rep.qty}`)}
          ${piece(der, 'la dernière arrivée', jour(der.lastAt))}
        </div>
      </section>` : ''}

      <section class="chaleur" aria-labelledby="ch-t">
        <h2 id="ch-t" class="sec-t">Par nombre d’exemplaires</h2>
        <p class="sec-sub">Combien de cartes sont détenues 1, 2… 7 fois.</p>
        <div class="bars" role="img" aria-label="${hist.map((v, i) => `${v} cartes détenues ${i + 1} fois`).join(', ')}">
          ${hist.map((v, i) => `<div class="col"><span class="bar-v">${v}</span><span class="bar-b" style="--h:${(v / max).toFixed(3)}"></span><span class="bar-l">×${i + 1}${i === 6 ? '+' : ''}</span></div>`).join('')}
        </div>
      </section>
    </section>`;
  }

  /* ---------- mes séries et mes classeurs : le râtelier ---------- */
  // Des livres ferrés, froids sur les côtés, qui passent un à un devant la gueule du four. « Mes séries » en
  // range un par série, « Mes classeurs » un par fois. Le noyau fait défiler (KB.rayon) et écrit --d et --a
  // sur chaque livre ; la chaleur, le pivot et l'écart s'en déduisent dans styles.css.
  const codeLivre = (c) => c.kb || `classeur:${c.id}:${c.niveau || 1}`;

  function livreHTML(c) {
    const t = c.couverture, v = c.voir;
    const plein = c.total > 0 && c.owned >= c.total;
    // Le plus long mot règle le corps du titre : « Crépusculaire » tient sur une ligne, sans césure.
    const mot = Math.max(...c.titre.split(/\s+/).map((m) => m.length));
    const coeur = icon('i-coeur', 'lv-coeur');
    return `<button type="button" class="livre${c.favori ? ' is-favori' : ''}" data-kb-livre="${c.cle}" data-kb="${codeLivre(c)}" aria-label="${esc(KB.libelleClasseur(c))}"
        style="--from:${t.from};--to:${t.to};--ink:${t.ink};--accent:${t.accent};--matiere:${c.matiere};--fond:${c.fond};--p:${c.total ? Math.min(1, c.owned / c.total).toFixed(3) : 0};--mot:${mot}">
      <span class="lv-corps">
        <span class="lv-dos">
          <span class="lv-code">${v.code ? esc(c.code) : ''}</span>
          <span class="lv-nom">${esc(c.titre)}</span>
          <span class="lv-pied">${coeur}<b>${c.fois}</b></span>
          <i class="lv-coulee"></i>
        </span>
        <span class="lv-plat">
          ${icon('i-flamme', 'lv-sceau')}
          <span class="lv-tete">${v.code ? `<b class="lv-sigle">${esc(c.code)}</b>` : ''}${coeur}${c.fois ? `<b class="lv-fois">${c.fois}</b>` : ''}</span>
          <span class="lv-titre">${esc(c.titre)}</span>
          ${c.sous ? `<span class="lv-sous">${esc(c.sous)}</span>` : ''}
          ${plein ? `<span class="brand">${icon('i-marteau')}<span>Complet</span></span>` : ''}
          <span class="lv-mesure">
            ${v.pourcentage ? `<b class="lv-part">${c.pct}<small>%</small></b>` : ''}
            <span class="lv-compte">${c.objectif ? `<i>${esc(c.objectif.nom)}</i>` : ''}${v.cartes ? `<b>${num(c.owned)} / ${num(c.total)}</b>` : ''}${v.valeur ? `<b>${KB.eur(c.valueEur || 0)}</b>` : ''}</span>
          </span>
        </span>
      </span>
    </button>`;
  }

  /** Les flammes du four, taillées comme les lames du menu : [place, part de la hotte, largeur, sorte]. */
  const FEU = [
    [22, 0.55, 25, 'froide'], [79, 0.62, 25, 'froide'], [51, 0.86, 26, 'froide'],
    [2, -0.6, 17, 'std'], [98, -0.8, 17, 'std'], [15, 0.14, 20, 'std'], [87, 0.22, 20, 'std'], [35, 0.62, 21, 'std'], [68, 0.5, 21, 'std'], [51, 0.72, 17, 'vive'],
  ];
  const feuHTML = () => FEU.map(([x, h, w, k], i) => `<svg class="lame" viewBox="-22 -100 44 100" preserveAspectRatio="none" style="--x:${x}%;--t:${h};--i:${i}"><g transform="rotate(-90)">${bladePaths(100, w, k)}</g></svg>`).join('');

  function viewRatelier(quoi) {
    S.quoi = quoi;
    const n = (quoi === 'series' ? K.mesSeries : K.mesClasseurs).length;
    const l = quoi === 'classeurs' && K.limiteClasseurs;
    S.cherche = n > 1 && !!BIBLIO.etat().q;
    return `<section class="screen ratelier">
      <header class="rt-head">
        <div>
          <p class="kicker">${quoi === 'series' ? plural(n, 'série', 'séries') : plural(n, 'classeur', 'classeurs')}${l ? ` sur ${num(l.max)}` : ''}</p>
          <h1 class="title">${TITLES[quoi]}</h1>
        </div>
        <button type="button" class="thermo-btn ch" data-kb="catalogue" aria-haspopup="dialog" aria-label="Suivre une autre série">${icon('i-plus')}<span>Série</span></button>
      </header>
      ${n > 1 ? tamisHTML() : ''}
      <div class="rt-scene" id="rt-scene">
        <div class="four" aria-hidden="true"><div class="four-gueule"><div class="four-feu" id="four-feu">${feuHTML()}</div></div></div>
        <div class="rayon" id="rayon" role="group" aria-label="${TITLES[quoi]}, à faire glisser"></div>
        <div class="rayon-vide" id="rayon-vide" role="status"></div>
        <div class="shelf" aria-hidden="true"><span></span><span></span></div>
      </div>
      <div class="rt-gestes sole" id="rt-gestes"></div>
    </section>`;
  }

  /** Filtrer, trier, chercher : une ligne. Chercher la recouvre, le temps d'écrire. */
  function tamisHTML() {
    const e = BIBLIO.etat();
    return `<div class="tamis${S.cherche ? ' is-cherche' : ''}" id="tamis">
      <div class="tamis-rail"><div class="rail" role="group" aria-label="Quels classeurs montrer">
        ${BIBLIO.filtres(S.quoi).map((f) => `<button type="button" class="seg" data-act="biblio-filtre" data-biblio-filtre="${f.cle}" aria-pressed="${f.actif}"><b>${f.nom}</b><small>${f.n}</small></button>`).join('')}
      </div></div>
      <button type="button" class="thermo-btn ch" data-act="biblio-tri" data-biblio-tri>${triHTML()}</button>
      <button type="button" class="icon-btn ch" data-act="biblio-chercher" data-biblio-chercher aria-label="Chercher un classeur">${icon('i-chercher')}</button>${KB.mur.bouton('icon-btn ch', 'ic')}
      <label class="search ch">${icon('i-chercher')}<span class="vh">Chercher un classeur par titre, série ou code</span>
        <input type="search" data-biblio-q placeholder="Titre, série ou code" value="${esc(e.q)}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></label>
      <button type="button" class="icon-btn ch tamis-fermer" data-act="biblio-fermer" aria-label="Fermer la recherche">${icon('i-fermer')}</button>
    </div>`;
  }
  const triHTML = () => `${icon('i-trier')}<span><span class="vh">Trier par : </span>${BIBLIO.tris().find((t) => t.actif).nom}</span>`;

  /** Les livres seuls : le champ de recherche garde le doigt et le clavier. */
  function dessinerRayon() {
    const liste = S.livres = BIBLIO.liste(S.quoi);
    const r = $('#rayon');
    r.innerHTML = liste.map(livreHTML).join('');
    r.classList.add('se-range');
    clearTimeout(S.rangeTimer);
    S.rangeTimer = setTimeout(() => r.classList.remove('se-range'), 700);
    $('#rt-scene').classList.toggle('is-froid', !liste.length);
    $('#rayon-vide').innerHTML = liste.length ? '' : `${EMBER}<p>${esc(BIBLIO.vide(S.quoi))}</p>`;
    if (!liste.length) $('#rt-gestes').innerHTML = '';
    S.rayon.maj();
  }

  /** Un livre entre devant le four : ses gestes passent sous le pouce, et le soufflet donne. */
  function auFour(cle) {
    const c = S.livres.find((x) => x.cle === cle);
    if (!c) return;
    $('#rt-gestes').innerHTML = `<button type="button" class="icon-btn ch rt-coeur" data-kb="favori:${c.cle}" aria-pressed="${c.favori}" aria-label="Favori : ${esc(c.titre)}">${icon('i-favori')}${icon('i-coeur')}</button>
      <button type="button" class="thermo-btn ch" data-kb="couverture:${c.cle}" aria-haspopup="dialog">${icon('i-palette')}<span>Couverture</span></button>
      <button type="button" class="btn-molten ch" data-kb="${codeLivre(c)}"><span>Ouvrir</span>${icon('i-suiv')}</button>`;
    if (!calm()) $('#four-feu').animate([{ transform: 'none' }, { transform: 'scaleY(1.16)', offset: .3 }, { transform: 'none' }], { duration: 460, easing: 'ease-out' });
  }

  function mountRatelier() {
    S.rayon = KB.rayon($('#rayon'), { centre: auFour, memoire: S.quoi });
    // Un seul classeur : pas de tamis, donc aucun moyen de défaire un filtre retenu d'avant.
    if (!$('#tamis')) BIBLIO.regler({ filtre: 'tous', q: '' });
    dessinerRayon();
    const q = $('[data-biblio-q]');
    if (q) q.addEventListener('input', () => { BIBLIO.regler({ q: q.value }); dessinerRayon(); });
  }

  function filtrerRatelier(bouton) {
    BIBLIO.regler({ filtre: bouton.dataset.biblioFiltre });
    majTamis();
    bouton.scrollIntoView({ inline: 'center', block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
    dessinerRayon();
  }
  function trierRatelier(bouton) {
    const tris = BIBLIO.tris();
    const i = tris.findIndex((t) => t.actif);
    BIBLIO.regler({ tri: tris[(i + 1) % tris.length].cle });
    bouton.innerHTML = triHTML();
    dessinerRayon();
  }
  function chercherRatelier(ouvre) {
    const t = $('#tamis'), q = $('[data-biblio-q]');
    S.cherche = ouvre;
    t.classList.toggle('is-cherche', ouvre);
    if (ouvre) { q.focus(); return; }
    if (q.value) { q.value = ''; BIBLIO.regler({ q: '' }); dessinerRayon(); }
    $('[data-biblio-chercher]').focus({ preventScroll: true });
  }
  function majTamis() {
    for (const f of BIBLIO.filtres(S.quoi)) {
      const b = $(`[data-biblio-filtre="${f.cle}"]`);
      if (!b) continue;
      b.setAttribute('aria-pressed', String(f.actif));
      b.lastElementChild.textContent = f.n;
    }
  }
  /** Un cœur posé ou retiré : le livre le porte, mais reste à sa place jusqu'au prochain tri. */
  function coeurChange(cle, oui) {
    const l = $(`[data-kb-livre="${cle}"]`);
    if (!l) return;
    l.classList.toggle('is-favori', oui);
    majTamis();
  }

  /* ---------- classeur ---------- */
  const EMBER = '<svg class="ember" viewBox="0 0 63 88" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M6 1.5h51l4.5 4.5v76l-4.5 4.5H6L1.5 82V6z"/></svg>';

  function sheetHTML(p) {
    const info = pageInfo(p);
    const slots = [];
    for (const [i, c] of KB.classeur.pochettes(p).entries()) {
      const poche = KB.classeur.poche(p, i), marque = KB.classeur.marque(c);
      if (!c) { slots.push(`<span class="pocket is-void" aria-hidden="true"${poche}></span>`); continue; }
      if (c.qty > 0) {
        slots.push(`<a class="pocket is-owned" href="#/carte/${c.index}" aria-label="N° ${c.index}, ${esc(c.name)}${c.qty > 1 ? `, ${c.qty} exemplaires` : ''}">${pic(c, { cls: 'pocket-img' })}${c.qty > 1 ? `<span class="qty">×${c.qty}</span>` : ''}${tirageFroid(c)}${marque}</a>`);
      } else {
        slots.push(`<a class="pocket is-missing" href="#/carte/${c.index}"${poche} aria-label="N° ${c.index}, ${esc(c.name)}, manquante">${EMBER}<span class="pocket-num">${pad(c.index)}</span><span class="pocket-name">${esc(c.name)}</span>${marque}</a>`);
      }
    }
    const done = info.status === 'complete' && S.mark;
    // Toutes les pochettes garnies et la page pas finie : ce sont des tirages qui manquent.
    const compte = !info.slots ? 'Page vide' : info.reste && info.owned === info.slots
      ? `${plural(info.reste, 'carte', 'cartes')} à compléter` : `${info.owned} / ${info.slots} garnies`;
    return `<div class="sheet${done ? ' is-complete' : ''}" data-page="${p}">
      <div class="sheet-band">
        <span class="sheet-no">${KB.classeur.tomes() > 1 ? KB.classeur.etiquette(p) : `Page ${pad(p, 2)}`}</span>
        ${done ? `<span class="brand" role="img" aria-label="Page complète">${icon('i-marteau')}<span>Complète</span></span>` : `<span class="sheet-count">${compte}</span>`}
      </div>
      <div class="pockets" style="--cols:${SERIE.binder.cols}" data-cols="${KB.classeur.colonnes()}">${slots.join('')}</div>
    </div>`;
  }

  function rangeText(p) {
    const plage = KB.classeur.plage(p);
    return plage ? `Cartes ${pad(plage.de)} à ${pad(plage.a)}` : 'Aucune carte';
  }

  function filHTML() {
    let s = '';
    for (let p = 1, n = pages(); p <= n; p++) {
      const st = pageInfo(p).status;
      s += `<i class="fil-${st}${p === S.page ? ' is-here' : ''}"></i>`;
    }
    return s;
  }

  function mapHTML() {
    let s = '';
    for (let p = 1, n = pages(); p <= n; p++) {
      const inf = pageInfo(p);
      const word = { complete: 'complète', partielle: 'incomplète', vide: 'vide' }[inf.status];
      s += `<button type="button" class="cru cru--${inf.status}${p === S.page ? ' is-here' : ''}" data-act="goto" data-page="${p}"
          aria-label="Page ${p} : ${inf.owned} sur ${inf.slots} garnies, ${word}"${p === S.page ? ' aria-current="page"' : ''}>
        <span class="cru-n">${pad(p, 2)}</span>
        <span class="cru-c">${inf.owned}/${inf.slots}</span>
        <span class="cru-g" style="--f:${(100 - (inf.reste / (inf.slots || 1)) * 100).toFixed(0)}%" aria-hidden="true"><i></i></span>
      </button>`;
    }
    return s;
  }

  function nextMissingLine() {
    const nm = nextMissing(S.page);
    if (!nm) return 'Aucune carte ne manque : le classeur est plein.';
    const m = BUT.manque(nm.card);
    return `Prochaine : page ${nm.page}, n° ${nm.card.index} ${esc(nm.card.name)}${m.length ? ` (${esc(m.join(', '))})` : ''}`;
  }

  function viewClasseur() {
    const p = S.page;
    const st = pageStats();
    return `<section class="screen classeur">
      <header class="cl-head">
        <div class="cl-title">
          ${butHTML(true) || `<p class="kicker">Classeur · ${esc(SERIE.code)} · ${SERIE.binder.rows} × ${SERIE.binder.cols}</p>`}
          <h1 class="title title--cl">${esc(SERIE.name)}</h1>
        </div>
        <span class="cl-actions">
          <button type="button" class="icon-btn ch" data-kb="livre" aria-label="Grand classeur : deux pages, téléphone couché">${icon('i-couche')}</button>
          <button type="button" class="icon-btn ch" data-kb="reglages-classeur" aria-haspopup="dialog" aria-label="Ce classeur : couverture, format, pochettes vides">${icon('i-palette')}</button>
          <button type="button" class="icon-btn ch" data-act="reglages" aria-label="Les pages du classeur" aria-expanded="${S.reglages}" aria-controls="reglages">${icon('i-reglages')}</button>
        </span>
      </header>

      <div class="cl-body">
        <div class="frame" id="frame">
          ${sheetHTML(p)}
          <span class="rivet rv1" aria-hidden="true"></span><span class="rivet rv2" aria-hidden="true"></span>
          <span class="rivet rv3" aria-hidden="true"></span><span class="rivet rv4" aria-hidden="true"></span>
        </div>
        <div class="fil" id="fil" aria-hidden="true">${filHTML()}</div>
        <p class="cl-legend"><span id="cl-range">${rangeText(p)}</span><span class="cl-swipe">${icon('i-main')}balayez pour tourner</span></p>
      </div>

      <nav class="turn sole" aria-label="Tourner les pages">
        <button type="button" class="turn-btn ch" data-act="prev" aria-label="Page précédente"${p <= 1 ? ' disabled' : ''}>${icon('i-prec')}</button>
        <button type="button" class="turn-page ch" data-act="reglages" aria-controls="reglages" aria-expanded="${S.reglages}">
          <span class="turn-n${KB.classeur.tomes() > 1 ? ' turn-n--tome' : ''}" id="turn-p">${KB.classeur.repere(p)}</span><small>carte des pages</small>
        </button>
        <button type="button" class="turn-btn ch" data-act="next" aria-label="Page suivante"${p >= pages() ? ' disabled' : ''}>${icon('i-suiv')}</button>
      </nav>

      <div class="scrim${S.reglages ? ' is-open' : ''}" id="rg-scrim" data-act="reglages-close"${S.reglages ? '' : ' hidden'}></div>
      <section class="reglages${S.reglages ? ' is-open' : ''}" id="reglages" role="dialog" aria-labelledby="rg-t" tabindex="-1"${S.reglages ? '' : ' hidden'}>
        <div class="rg-head">
          <h2 id="rg-t" class="sec-t">Réglages du classeur</h2>
          <button type="button" class="icon-btn ch" data-act="reglages-close" aria-label="Fermer les réglages">${icon('i-fermer')}</button>
        </div>
        <label class="lever">
          <input type="checkbox" role="switch" id="rg-mark"${S.mark ? ' checked' : ''}>
          <span class="lever-track" aria-hidden="true"><span class="lever-knob"></span></span>
          <span class="lever-txt"><b>Marquer les pages complètes</b><small>Une marque frappée au fer sur chaque page garnie.</small></span>
        </label>
        <div class="rg-map-head">
          <h3 class="rg-t2">Carte des pages</h3>
          <p class="rg-sum" id="rg-sum">${st.complete} complètes · ${st.partielle} incomplètes · ${st.vide} vide${st.vide > 1 ? 's' : ''}</p>
        </div>
        <div class="creusets" id="creusets">${mapHTML()}</div>
        <button type="button" class="btn-molten ch" data-act="next-missing">${icon('i-cible')}<span>Aller à la prochaine manquante</span></button>
        <p class="rg-next" id="rg-next">${nextMissingLine()}</p>
      </section>
    </section>`;
  }

  function refreshClasseurChrome() {
    const p = S.page;
    const tp = $('#turn-p'); if (tp) tp.innerHTML = KB.classeur.repere(p);
    const prev = $('[data-act=prev]'), next = $('[data-act=next]');
    if (prev) prev.disabled = p <= 1;
    if (next) next.disabled = p >= pages();
    const fil = $('#fil'); if (fil) fil.innerHTML = filHTML();
    const rg = $('#cl-range'); if (rg) rg.textContent = rangeText(p);
    const map = $('#creusets'); if (map) map.innerHTML = mapHTML();
    const st = pageStats();
    const sum = $('#rg-sum'); if (sum) sum.textContent = `${st.complete} complètes · ${st.partielle} incomplètes · ${st.vide} vide${st.vide > 1 ? 's' : ''}`;
    const nx = $('#rg-next'); if (nx) nx.innerHTML = nextMissingLine();
  }

  function finishTurn() {
    clearTimeout(S.turnTimer);
    const f = $('#frame'); if (!f) return;
    $$('.sheet.is-old, .hot-edge', f).forEach((e) => e.remove());
    $$('.sheet.is-incoming', f).forEach((e) => e.classList.remove('is-incoming', 'from-right', 'from-left'));
  }

  function turnTo(p, dir, fromRoute) {
    p = Math.min(pages(), Math.max(1, p));
    const frame = $('#frame');
    if (!frame || p === S.page) return;
    finishTurn();
    const old = frame.querySelector('.sheet');
    S.page = p;
    KB.effet('page');
    const tmp = document.createElement('div');
    tmp.innerHTML = sheetHTML(p);
    const neu = tmp.firstElementChild;
    if (calm()) {
      old.replaceWith(neu);
    } else {
      // Un bord incandescent traverse la page : derrière lui, la nouvelle page ; devant, l'ancienne qui roussit.
      old.classList.add('is-old');
      neu.classList.add('is-incoming', dir > 0 ? 'from-right' : 'from-left');
      frame.insertBefore(neu, old.nextSibling);
      const edge = document.createElement('div');
      edge.className = `hot-edge ${dir > 0 ? 'go-left' : 'go-right'}`;
      edge.setAttribute('aria-hidden', 'true');
      edge.innerHTML = '<i></i><i></i><i></i><i></i><i></i><i></i>';
      frame.appendChild(edge);
      S.turnTimer = setTimeout(finishTurn, 640);
    }
    if (!fromRoute) setHash(`#/classeur/${p}${S.reglages ? '?reglages=1' : ''}`);
    refreshClasseurChrome();
  }

  function turn(d) {
    const p = S.page + d;
    if (p < 1 || p > pages()) {
      const f = $('#frame');
      if (f && !calm()) { f.classList.remove('is-bump'); void f.offsetWidth; f.classList.add('is-bump'); }
      return;
    }
    turnTo(p, d);
  }

  function setReglages(open, fromRoute) {
    S.reglages = open;
    const sh = $('#reglages'), sc = $('#rg-scrim');
    if (!sh) return;
    if (open) {
      refreshClasseurChrome();
      sh.hidden = false; sc.hidden = false;
      void sh.offsetWidth;
      sh.classList.add('is-open'); sc.classList.add('is-open');
      if (!fromRoute) sh.focus({ preventScroll: true });
    } else {
      sh.classList.remove('is-open'); sc.classList.remove('is-open');
      setTimeout(() => { if (!S.reglages) { sh.hidden = true; sc.hidden = true; } }, calm() ? 0 : 300);
    }
    $$('[data-act=reglages]').forEach((b) => b.setAttribute('aria-expanded', String(open)));
    if (!fromRoute) setHash(`#/classeur/${S.page}${open ? '?reglages=1' : ''}`);
  }

  function mountClasseur() {
    const frame = $('#frame');
    let sx = 0, sy = 0, pid = null;
    frame.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pid = e.pointerId; sx = e.clientX; sy = e.clientY;
    });
    frame.addEventListener('pointerup', (e) => {
      if (e.pointerId !== pid) return;
      pid = null;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.4) { S.swiped = Date.now(); turn(dx < 0 ? 1 : -1); }
    });
    frame.addEventListener('pointercancel', () => { pid = null; });
    // Un balayage ne doit pas ouvrir la fiche de la carte sous le doigt.
    frame.addEventListener('click', (e) => { if (Date.now() - (S.swiped || 0) < 450) { e.preventDefault(); e.stopPropagation(); } }, true);
    const mk = $('#rg-mark');
    mk.addEventListener('change', () => {
      S.mark = mk.checked;
      store.set('marque', S.mark ? '1' : '0');
      finishTurn();
      const sh = frame.querySelector('.sheet');
      const tmp = document.createElement('div');
      tmp.innerHTML = sheetHTML(S.page);
      sh.replaceWith(tmp.firstElementChild);
    });
  }

  /* ---------- mes cartes : grille et pyromètre ---------- */
  /** Les cartes d'un préréglage, ou celles que laisse passer la jauge réglée à la main. */
  function garde(preset, levels) {
    return (preset && preset.garde) || ((c) => levels[Math.min(c.qty, 7)]);
  }
  function presetCount(p) { return cards.filter(garde(p, p.levels())).length; }
  function levelCount(l) { return cards.filter((c) => Math.min(c.qty, 7) === l).length; }

  function filtered() {
    const f = S.f;
    const q = f.q.trim();
    let list = cards.filter(garde(PRESETS.find((p) => p.id === f.preset), f.levels));
    if (f.fav) list = list.filter((c) => c.favorites.includes(f.fav));
    if (q) {
      const m = q.match(/^0*(\d{1,3})(?:\s*\/\s*[A-Za-z0-9]*)?$/);
      if (m) list = list.filter((c) => String(c.index).startsWith(m[1]));
      else { const fq = fold(q); list = list.filter((c) => fold(c.name).includes(fq)); }
    }
    const key = { numero: (c) => c.index, valeur: (c) => c.price, quantite: (c) => c.qty, date: (c) => (c.lastAt ? Date.parse(c.lastAt) + c.seq : null) }[f.tri];
    return list.sort((a, b) => {
      const ka = key(a), kb = key(b);
      if (ka === null || kb === null) { if (ka === kb) return a.index - b.index; return ka === null ? 1 : -1; }
      return ka === kb ? a.index - b.index : (ka - kb) * f.sens;
    });
  }

  function railHTML() {
    return PRESETS.map((p) => `<button type="button" class="seg seg--${p.id}" role="radio" aria-checked="${S.f.preset === p.id}" data-act="preset" data-id="${p.id}">
      <b>${p.label()}</b><small>${presetCount(p)}</small></button>`).join('');
  }
  function presetsHTML() {
    return PRESETS.map((p) => `<button type="button" class="pset ch${S.f.preset === p.id ? ' is-on' : ''}" role="radio" aria-checked="${S.f.preset === p.id}" data-act="preset" data-id="${p.id}">
      <b>${p.label()}</b><small>${presetCount(p)}</small></button>`).join('');
  }
  function thermoHTML() {
    let s = '';
    for (let l = 7; l >= 0; l--) {
      const on = !!S.f.levels[l];
      const n = levelCount(l);
      s += `<button type="button" class="lvl lvl--${l}${on ? ' is-on' : ''}" role="checkbox" aria-checked="${on}" data-act="lvl" data-l="${l}" style="--heat:${HEAT[l]}"
          aria-label="${l === 0 ? 'Aucun exemplaire' : `${l}${l === 7 ? ' exemplaires et plus' : l > 1 ? ' exemplaires' : ' exemplaire'}`} : ${n} carte${n > 1 ? 's' : ''}">
        <span class="lvl-tube" aria-hidden="true"></span>
        <span class="lvl-x">${l === 0 ? 'Aucun' : `×${l}${l === 7 ? '+' : ''}`}</span>
        <span class="lvl-n">${n}</span>
      </button>`;
    }
    return s;
  }
  function sortHTML() {
    const t = TRIS.find((x) => x.id === S.f.tri);
    return TRIS.map((x) => `<button type="button" class="opt ch${S.f.tri === x.id ? ' is-on' : ''}" role="radio" aria-checked="${S.f.tri === x.id}" data-act="tri" data-id="${x.id}">${x.label}</button>`).join('')
      + `<button type="button" class="opt opt--sens ch" data-act="sens" aria-label="Ordre ${S.f.sens > 0 ? 'croissant' : 'décroissant'}, changer">${icon('i-trier')}<span>${S.f.sens > 0 ? 'Croissant' : 'Décroissant'}</span><small>${t.label.toLowerCase()}</small></button>`;
  }
  function favsHTML() {
    const opts = [{ id: '', name: 'Toutes les cartes', n: cards.length }].concat(FAVS.map((f) => ({ id: f.id, name: f.name, n: cards.filter((c) => c.favorites.includes(f.id)).length })));
    return opts.map((o) => `<button type="button" class="opt opt--fav ch${S.f.fav === o.id ? ' is-on' : ''}" role="radio" aria-checked="${S.f.fav === o.id}" data-act="fav-filter" data-id="${o.id}">
      ${o.id ? icon('i-favori') : icon('i-cartes')}<span>${esc(o.name)}</span><small>${o.n}</small></button>`).join('');
  }

  function tileHTML(c) {
    const own = c.qty > 0;
    const extra = { numero: '', valeur: eur(c.price), quantite: own ? `×${c.qty}` : 'aucun', date: own ? jour(c.lastAt) : '—' }[S.f.tri];
    return `<a class="tile${own ? '' : ' is-missing'}" href="#/carte/${c.index}" aria-label="N° ${c.index}, ${esc(c.name)}, ${own ? `${c.qty} exemplaire${c.qty > 1 ? 's' : ''}` : 'manquante'}">
      <span class="tile-img">${pic(c, { lazy: true })}${own && c.qty > 1 ? `<span class="qty">×${c.qty}</span>` : ''}${tirageFroid(c)}${own ? '' : '<span class="tile-cold">Manquante</span>'}</span>
      <span class="tile-meta"><b>${pad(c.index)}</b><span>${esc(c.name)}</span></span>
      ${extra ? `<span class="tile-x">${extra}</span>` : ''}
    </a>`;
  }

  function viewCartes() {
    return `<section class="screen cartes${S.drawer ? ' has-drawer' : ''}">
      <header class="screen-head screen-head--tight">
        <p class="kicker">${esc(SERIE.name)} · ${cards.length} au catalogue</p>
        <h1 class="title">Mes cartes</h1>
      </header>
      <div class="tools">
        <label class="search ch">${icon('i-chercher')}<span class="vh">Chercher une carte par nom ou numéro</span>
          <input id="q" type="search" placeholder="Nom ou numéro" value="${esc(S.f.q)}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></label>
        <button type="button" class="thermo-btn ch" data-act="filtres" aria-expanded="${S.drawer}" aria-controls="pyro">${icon('i-thermo')}<span>Filtres</span></button>
      </div>
      <div class="rail" id="rail" role="radiogroup" aria-label="Quelles cartes montrer">${railHTML()}</div>
      <p class="result" id="result" aria-live="polite"></p>
      <button type="button" class="lien-histo btn-iron ch" data-kb="historique" aria-haspopup="dialog">${icon('i-historique')}<span>Historique <small>ajouts, échanges, ventes</small></span></button>
      <div class="grid" id="grid"></div>

      <aside class="pyro${S.drawer ? ' is-open' : ''}" id="pyro" aria-label="Pyromètre : filtres et tri"${S.drawer ? '' : ' hidden'}>
        <div class="pyro-scroll">
          <header class="pyro-head">
            <div><h2 class="sec-t">Pyromètre</h2><p>La chaleur d’une carte, c’est son nombre d’exemplaires.</p></div>
            <button type="button" class="icon-btn ch" data-act="filtres-close" aria-label="Fermer le pyromètre">${icon('i-fermer')}</button>
          </header>
          <div class="pyro-presets" id="pyro-presets" role="radiogroup" aria-label="Quelles cartes">${presetsHTML()}</div>
          <div class="thermo-wrap">
            <p class="thermo-cap thermo-cap--hot">chauffé à blanc</p>
            <div class="thermo" id="thermo" role="group" aria-label="Chaleur : nombre d’exemplaires">${thermoHTML()}</div>
            <p class="thermo-cap">froid</p>
          </div>
          <h3 class="pyro-t">Trier par</h3>
          <div class="pyro-sort" id="pyro-sort" role="radiogroup" aria-label="Trier par">${sortHTML()}</div>
          <h3 class="pyro-t">Liste de favoris</h3>
          <div class="pyro-favs" id="pyro-favs" role="radiogroup" aria-label="Liste de favoris">${favsHTML()}</div>
        </div>
        <button type="button" class="btn-molten pyro-done ch" data-act="filtres-close" id="pyro-done">Voir les cartes</button>
      </aside>
    </section>`;
  }

  function refreshCartes() {
    const list = filtered();
    const rail = $('#rail'); if (rail) rail.innerHTML = railHTML();
    const pp = $('#pyro-presets'); if (pp) pp.innerHTML = presetsHTML();
    const th = $('#thermo'); if (th) th.innerHTML = thermoHTML();
    const so = $('#pyro-sort'); if (so) so.innerHTML = sortHTML();
    const fv = $('#pyro-favs'); if (fv) fv.innerHTML = favsHTML();
    const preset = PRESETS.find((p) => p.id === S.f.preset);
    const tri = TRIS.find((x) => x.id === S.f.tri);
    const fav = FAVS.find((f) => f.id === S.f.fav);
    const res = $('#result');
    if (res) {
      res.innerHTML = `<b>${plural(list.length, 'carte', 'cartes')}</b><span>${preset ? preset.label() : 'Chaleur sur mesure'}${fav ? ` · ${esc(fav.name)}` : ''} · par ${tri.label.toLowerCase()}</span>`;
    }
    const done = $('#pyro-done'); if (done) done.textContent = `Voir ${plural(list.length, 'carte', 'cartes')}`;
    const btn = $('.thermo-btn');
    if (btn) btn.classList.toggle('is-custom', S.f.preset !== 'toutes' || !!S.f.fav || S.f.tri !== 'numero');
    const grid = $('#grid');
    if (grid) {
      grid.innerHTML = list.length ? list.map(tileHTML).join('')
        : `<div class="grid-empty"><p class="grid-empty-t">Rien à cette chaleur.</p><p>Aucune carte ne correspond. Élargissez la jauge ou changez la recherche.</p></div>`;
    }
  }

  function applyPreset(id) {
    const p = PRESETS.find((x) => x.id === id);
    S.f.preset = id;
    S.f.levels = p.levels().slice();
  }
  function toggleLevel(l) {
    S.f.levels[l] = S.f.levels[l] ? 0 : 1;
    if (!S.f.levels.some(Boolean)) S.f.levels[l] = 1;
    const match = PRESETS.find((p) => p.levels().every((v, i) => v === S.f.levels[i]));
    S.f.preset = match ? match.id : '';
  }

  function setDrawer(open, fromRoute) {
    S.drawer = open;
    const d = $('#pyro'); const sc = $('.screen.cartes');
    if (!d) return;
    sc.classList.toggle('has-drawer', open);
    if (open) { d.hidden = false; void d.offsetWidth; d.classList.add('is-open'); if (!fromRoute) d.querySelector('.icon-btn').focus({ preventScroll: true }); }
    else { d.classList.remove('is-open'); setTimeout(() => { if (!S.drawer) d.hidden = true; }, calm() ? 0 : 300); }
    $$('[data-act=filtres]').forEach((b) => b.setAttribute('aria-expanded', String(open)));
    if (!fromRoute) setHash(`#/cartes${open ? '?filtres=1' : ''}`);
  }

  function mountCartes() {
    const q = $('#q');
    q.addEventListener('input', () => { S.f.q = q.value; refreshCartes(); });
    refreshCartes();
  }

  /* ---------- fiche carte ---------- */
  /** Chaque tirage dans son moule : coulé s'il est à moi, froid s'il manque à l'objectif. */
  function tiragesHTML(c) {
    const ts = BUT.tirages(c);
    if (!ts.length) return '';
    const etat = (t) => (t.n ? `×${t.n}` : t.manque ? 'à trouver' : 'aucun');
    return `<button type="button" class="tirages" data-kb="tirages:${c.index}" aria-haspopup="dialog" aria-label="Tirages : ${esc(ts.map((t) => `${t.nom} ${etat(t)}`).join(', '))}. Modifier">
      ${ts.map((t) => `<span class="moule${t.n ? ' is-coule' : t.manque ? ' is-froid' : ''}"><b>${esc(t.nom)}</b><i>${etat(t)}</i></span>`).join('')}</button>`;
  }

  function viewCarte(r) {
    const c = byIndex.get(+r.arg);
    const own = c.qty > 0;
    // Au bout de l'objectif (ou de la série), la flèche laisse sa place vide : la carte ne bouge pas.
    const fleche = (sens, code, mot, ic) => {
      const v = BUT.voisine(c, sens);
      return v ? `<a class="fiche-nav ch" href="#/carte/${v.index}" data-kb-carte="${code}" aria-label="Carte ${mot}, n° ${v.index}">${icon(ic)}</a>` : '<span></span>';
    };
    const fav0 = FAVS[0];
    const isFav = !!fav0 && c.favorites.includes(fav0.id);
    const pips = own ? `<span class="pips" aria-hidden="true">${'<i></i>'.repeat(Math.min(c.qty, 10))}</span>` : '';
    return `<section class="screen fiche">
      <header class="fiche-top">
        <a class="back ch" href="${KB.retourFiche().hash}" data-kb="retour">${icon('i-retour')}<span>${esc(KB.retourFiche().libelle)}</span></a>
        <span class="fiche-no">${esc(c.number)}</span>
      </header>
      <div class="enclume">
        ${fleche(-1, 'precedente', 'précédente', 'i-prec')}
        <figure class="fiche-fig${own ? '' : ' is-missing'}">
          ${pic(c, { alt: `${c.name}, carte n° ${c.number}` })}
          ${own ? (c.qty > 1 ? `<span class="qty qty--big">×${c.qty}</span>` : '') : '<figcaption class="fiche-cold">Manquante</figcaption>'}
        </figure>
        ${fleche(1, 'suivante', 'suivante', 'i-suiv')}
        <svg class="anvil" viewBox="0 0 320 64" aria-hidden="true" focusable="false">
          <defs><linearGradient id="anv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a5e4e"/><stop offset=".2" stop-color="#4a382e"/><stop offset="1" stop-color="#1d1512"/></linearGradient></defs>
          <path d="M18 8h210l74 8-64 12h-26l-16 16 22 18H104l22-18-16-16H50L18 18z" fill="url(#anv)" stroke="#8a6c5b" stroke-width="1.2"/>
          <path d="M18 8h210l74 8" fill="none" stroke="#ff9a2e" stroke-width="2" opacity=".85"/>
        </svg>
      </div>
      <h1 class="fiche-name">${esc(c.name)}</h1>
      <div class="fiche-actions">
        <button type="button" class="btn-molten ch" data-act="add-one" data-i="${c.index}">${icon('i-marteau')}<span>Ajouter un exemplaire</span></button>
        <button type="button" class="btn-iron ch${isFav ? ' is-on' : ''}" data-act="fav" data-i="${c.index}" aria-pressed="${isFav}">${icon('i-favori')}<span>Favori</span></button>
      </div>
      ${(c.qtyTotale || c.qty) ? `<div class="fiche-actions"><button type="button" class="btn-iron ch ceder" data-kb="ceder:${c.index}" aria-haspopup="dialog">${icon('i-echanges')}<span>Échanger, donner, vendre…</span></button></div>` : ''}
      ${tiragesHTML(c)}
      <dl class="fiche-facts">
        <div><dt>Numéro</dt><dd class="dd-num">${esc(c.number)}</dd></div>
        <div><dt>Rareté</dt><dd>${esc(c.rarity)}</dd></div>
        <div><dt>Illustrateur</dt><dd>${esc(c.illustrator)}</dd></div>
        <div><dt>Valeur</dt><dd>${eur(c.price)}${c.qty > 1 ? `<small> · ${eur(c.price * c.qty)} les ${c.qty}</small>` : ''}</dd></div>
        <div><dt>Exemplaires</dt><dd>${own ? `${pips}<b>×${c.qty}</b>${c.qty > 1 ? `<small> · ${c.qty - 1} en trop</small>` : '<small> · un seul</small>'}` : '<span class="cold-txt">aucun — empreinte froide</span>'}</dd></div>
        <div><dt>Arrivée</dt><dd>${own ? (c.firstAt === c.lastAt ? jour(c.firstAt) : `${jour(c.firstAt)}, puis ${jour(c.lastAt)}`) : '—'}</dd></div>
      </dl>
      <section class="fiche-favs" aria-labelledby="fv-t">
        <h2 id="fv-t" class="pyro-t">Listes de favoris</h2>
        <div class="chips">${FAVS.map((f) => {
          const on = c.favorites.includes(f.id);
          return `<button type="button" class="chip ch${on ? ' is-on' : ''}" data-act="fav-list" data-i="${c.index}" data-id="${f.id}" aria-pressed="${on}">${icon(on ? 'i-check' : 'i-plus')}<span>${esc(f.name)}</span></button>`;
        }).join('')}</div>
      </section>
    </section>`;
  }

  /* ---------- ajout : le creuset ---------- */
  function suggestions(q) {
    q = q.trim();
    if (!q) return [];
    const m = q.match(/^0*(\d{1,3})(?:\s*\/\s*[A-Za-z0-9]*)?$/);
    if (m) {
      const n = +m[1];
      if (!n) return [];
      const exact = byIndex.get(n);
      const pref = cards.filter((c) => c.index !== n && String(c.index).startsWith(m[1]));
      return (exact ? [exact] : []).concat(pref).slice(0, 6);
    }
    const f = fold(q);
    const starts = cards.filter((c) => fold(c.name).startsWith(f));
    const has = cards.filter((c) => !fold(c.name).startsWith(f) && fold(c.name).includes(f));
    return starts.concat(has).slice(0, 6);
  }

  function viewAjout() {
    return `<section class="screen ajout">
      <header class="aj-head">
        <div><p class="kicker">Le creuset · un lot</p><h1 class="title">Ajouter des cartes</h1></div>
        <a class="icon-btn ch" href="#/accueil" aria-label="Fermer l’ajout">${icon('i-fermer')}</a>
      </header>
      <div class="aj-field" data-kb-champ>
        <div class="aj-row"><label class="search search--aj ch">${icon('i-chercher')}<span class="vh">Carte à ajouter : numéro ou nom</span>
          <input id="aj-q" type="text" placeholder="${esc(K.exemple)}, ${esc(K.exempleIndex)} ou un nom" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"
            role="combobox" aria-expanded="false" aria-controls="aj-sugg" aria-autocomplete="list"></label>
          <button type="button" class="icon-btn ch aj-cam" data-kb="camera" aria-label="Lire une carte avec la caméra">${icon('i-camera')}</button></div>
        <ul class="aj-sugg" id="aj-sugg" role="listbox" aria-label="Suggestions" hidden></ul>
      </div>
      <p class="aj-ctx">${icon('i-classeur')}<span>${esc(SERIE.name)} · ${esc(SERIE.code)}</span><span>${jour(TODAY)} ${AN}</span></p>
      <div class="aj-gauge" id="aj-gauge"></div>
      <ol class="aj-lot" id="aj-lot" aria-label="Le lot en cours"></ol>
      <div class="aj-empty" id="aj-empty"></div>
      <div class="aj-foot sole">
        <p class="aj-sum" id="aj-sum"></p>
        <button type="button" class="btn-molten ch" data-act="aj-valider" id="aj-valider">Valider le lot</button>
      </div>
    </section>`;
  }

  function renderSugg() {
    const input = $('#aj-q'), ul = $('#aj-sugg');
    if (!input || !ul) return;
    const list = suggestions(input.value);
    if (!input.value.trim()) { ul.hidden = true; input.setAttribute('aria-expanded', 'false'); return; }
    ul.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    ul.innerHTML = list.length ? list.map((c, i) => `<li role="option" aria-selected="${i === 0}"><button type="button" class="sug${i === 0 ? ' is-first' : ''}" data-act="aj-pick" data-i="${c.index}">
        <span class="sug-img">${pic(c)}</span>
        <span class="sug-t"><b>${esc(c.number)}</b><span>${esc(c.name)}</span></span>
        <small>${c.qty ? `déjà ×${c.qty}` : 'manquante'}</small>
      </button></li>`).join('')
      : '<li class="sug-none" role="option" aria-disabled="true" aria-selected="false">Aucune carte ne porte ce nom ou ce numéro.</li>';
  }

  function renderLot() {
    const lotEl = $('#aj-lot'); if (!lotEl) return;
    const n = S.lot.length;
    const ex = S.lot.reduce((a, l) => a + l.n, 0);
    // Dix crans au plus : au-delà, chacun vaut une part du booster.
    const charge = KB.booster.charge(S.lot, 'n'), max = KB.booster.max();
    const crans = Math.min(10, max), chauds = charge ? Math.max(1, Math.round(charge / max * crans)) : 0;
    $('#aj-gauge').innerHTML = `<span class="aj-notches" aria-hidden="true">${Array.from({ length: crans }, (_, i) => `<i class="${i < chauds ? 'on' : ''}"></i>`).join('')}</span>
      <span class="aj-count"><b>${charge} / ${max}</b> ${KB.booster.unite(max)}</span>`;
    lotEl.innerHTML = S.lot.map((l) => {
      const c = byIndex.get(l.i);
      return `<li class="aj-line${S.hot === l.i ? ' is-hot' : ''}">
        <span class="aj-thumb">${pic(c)}</span>
        <span class="aj-info"><b>${esc(c.number)}</b><span class="aj-name">${esc(c.name)}</span><small>${c.qty ? `déjà ×${c.qty}` : 'nouvelle'} · ${esc(c.rarity)}</small>${KB.lot.puce(l)}</span>
        <span class="aj-step">
          <button type="button" class="step ch" data-act="aj-minus" data-i="${c.index}" aria-label="${l.n === 1 ? `Retirer ${esc(c.name)} du lot` : `Un exemplaire de moins pour ${esc(c.name)}`}">${icon(l.n === 1 ? 'i-fermer' : 'i-moins')}</button>
          <output class="aj-n" aria-live="polite">${l.n}</output>
          <button type="button" class="step ch" data-act="aj-plus" data-i="${c.index}" aria-label="Un exemplaire de plus pour ${esc(c.name)}">${icon('i-plus')}</button>
        </span>
      </li>`;
    }).join('');
    S.hot = 0;
    const empty = $('#aj-empty');
    if (n) { empty.hidden = true; empty.innerHTML = ''; } else {
      empty.hidden = false;
      const picks = lastArrivals().slice(0, 6);
      empty.innerHTML = `<div class="aj-cold">
          <svg viewBox="0 0 120 70" aria-hidden="true" focusable="false"><path d="M8 6h104l-4 8-9 52H21l-9-52z" fill="#241a15" stroke="#8a6c5b" stroke-width="1.5"/><path d="M20 16h80l-8 44H28z" fill="#0b0706"/><path d="M34 52h52" stroke="#b0583a" stroke-width="2" stroke-dasharray="3 4"/></svg>
          <p class="aj-cold-t">Le creuset est vide.</p>
          <p>Saisissez un numéro — <b>${esc(K.exemple)}</b> ou <b>${esc(K.exempleIndex)}</b> — ou un nom. La dernière carte saisie remonte toujours en tête du lot.</p>
        </div>
        <h2 class="pyro-t">Dernières arrivées, en un toucher</h2>
        <div class="aj-picks">${picks.map((c) => `<button type="button" class="pick ch" data-act="aj-pick" data-i="${c.index}" aria-label="Ajouter ${esc(c.name)}, n° ${c.index}">
          <span class="pick-img">${pic(c)}</span><span class="pick-t"><b>${pad(c.index)}</b><span>${esc(c.name)}</span></span>${icon('i-plus', 'pick-plus')}</button>`).join('')}</div>`;
    }
    $('#aj-sum').innerHTML = n ? `<b>${plural(ex, 'exemplaire', 'exemplaires')}</b><span>${plural(n, 'carte', 'cartes')}</span>` : '<b>Lot vide</b><span>rien à couler</span>';
    $('#aj-valider').disabled = !n;
  }

  function ajAdd(i) {
    const at = S.lot.findIndex((l) => l.i === i);
    if (!KB.booster.accepte(S.lot, 'n', at < 0)) { toast(KB.booster.refus()); return false; }
    if (at >= 0) {
      const [l] = S.lot.splice(at, 1);
      l.n = Math.min(99, l.n + 1);
      S.lot.unshift(l);
    } else {
      S.lot.unshift({ i, n: 1 });
    }
    S.hot = i;
    KB.effet('ajout');
    renderLot();
    const input = $('#aj-q');
    if (input) { input.value = ''; renderSugg(); }
    return true;
  }
  function ajRetirer(i) {
    const at = S.lot.findIndex((x) => x.i === i);
    if (at >= 0) { S.lot[at].n--; if (!S.lot[at].n) S.lot.splice(at, 1); renderLot(); }
  }

  function ajValider() {
    if (!S.lot.length) return;
    KB.ajouterLot(S.lot.map((l) => ({ index: l.i, qty: l.n, tirages: l.tirages })));
    let ex = 0;
    S.lot.slice().reverse().forEach((l) => {
      const c = byIndex.get(l.i);
      c.qty += l.n; c.lastAt = TODAY; c.firstAt = c.firstAt || TODAY; c.seq = ++SEQ;
      ex += l.n;
    });
    const n = S.lot.length;
    S.lot = [];
    renderLot();
    toast(`Lot frappé : ${plural(ex, 'exemplaire', 'exemplaires')} sur ${plural(n, 'carte', 'cartes')}.`);
  }

  function mountAjout() {
    const input = $('#aj-q');
    // La caméra verse dans le même creuset que la saisie.
    KB.lecteur.brancher({
      ajouter: (c) => (ajAdd(c.index) ? undefined : 'plein'),
      retirer: (c) => ajRetirer(c.index),
      ligne: (c) => S.lot.find((l) => l.i === c.index),
      valider: ajValider,
    });
    input.addEventListener('input', renderSugg);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); const first = suggestions(input.value)[0]; if (first) ajAdd(first.index); }
      if (e.key === 'Escape' && input.value) { e.stopPropagation(); input.value = ''; renderSugg(); }
    });
    renderLot();
  }

  /* ---------- la forge : le menu ---------- */
  // De bas en haut, depuis le foyer : la plus vive (ajouter) au milieu de l'éventail.
  const FLAMES = [
    { id: 'atelier', label: 'Atelier', sub: 'vérifier, échanger…', icon: 'i-enclume', w: 0.85, kind: 'froide' },
    { id: 'accueil', label: 'Accueil', icon: 'i-foyer', href: () => '#/accueil' },
    { id: 'series', label: 'Mes séries', icon: 'i-series', href: () => '#/series' },
    { id: 'ajout', label: 'Ajouter des cartes', icon: 'i-marteau', href: () => '#/ajout', w: 1.45, kind: 'vive' },
    { id: 'classeurs', label: 'Mes classeurs', icon: 'i-classeur', href: () => '#/classeurs' },
    { id: 'cartes', label: 'Mes cartes', icon: 'i-cartes', href: () => '#/cartes' },
  ];
  // Doublons et favoris sont des filtres de « Mes cartes » ; échanges et historique vivent sur la fiche et dans « Mes cartes ».
  const TOOLS = [
    { id: 'verifier', label: 'Vérifier une carte', icon: 'i-verifier' },
    { id: 'carnet', label: 'Carnet d’échange', icon: 'i-echanges' },
    { id: 'catalogue', label: 'Catalogue des séries', icon: 'i-catalogue' },
    { id: 'reglages', label: 'Réglages', icon: 'i-reglages' },
  ];
  const HERE = { accueil: 'accueil', series: 'series', classeurs: 'classeurs', classeur: 'classeurs', cartes: 'cartes', carte: 'cartes', ajout: 'ajout' };

  const pts = (arr) => `M${arr.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}Z`;
  function bladePaths(L, w, k) {
    // Une lame de flamme taillée à facettes : un flanc clair, un flanc d'ombre, un cœur.
    const up = [[0, 0], [0, -w * 0.5], [L * 0.16, -w * 0.95], [L * 0.4, -w * 1.1], [L * 0.57, -w * 0.72], [L * 0.65, -w * 0.96], [L * 0.8, -w * 0.46], [L, 0]];
    const dn = [[0, 0], [0, w * 0.5], [L * 0.18, w * 0.9], [L * 0.42, w * 1.04], [L * 0.6, w * 0.9], [L * 0.73, w * 0.48], [L * 0.86, w * 0.3], [L, 0]];
    const core = [[L * 0.05, 0], [L * 0.2, -w * 0.42], [L * 0.45, -w * 0.5], [L * 0.62, -w * 0.2], [L * 0.76, 0], [L * 0.52, w * 0.3], [L * 0.26, w * 0.44]];
    return `<path fill="url(#fl-${k}-a)" d="${pts(up)}"/><path fill="url(#fl-${k}-b)" d="${pts(dn)}"/><path fill="url(#fl-${k}-c)" d="${pts(core)}"/>`;
  }

  function buildForge() {
    const W = document.documentElement.clientWidth, H = window.innerHeight;
    const r = hub.getBoundingClientRect();
    const hx = r.left + r.width / 2, hy = r.top + r.height / 2;
    const left = S.hand === 'gauche';
    S.geo = { hx, hy, left };
    flamesSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const here = HERE[S.view];
    // Les plaques montent à pas régulier (jamais l'une sur l'autre) le long d'une ellipse centrée
    // sur le foyer : les lames qui les portent s'ouvrent donc en éventail, de l'horizontale à la verticale.
    const n = FLAMES.length;
    const headroom = hy - 40 - 190;
    const step = Math.max(54, Math.min(70, headroom / (n - 1)));
    const a = Math.min(210, W * 0.53);
    const b = 40 + (n - 1) * step + 26;
    let svg = '', plates = '';
    FLAMES.forEach((f, i) => {
      const k = f.kind || 'std';
      const dy = 40 + i * step;
      const dx = a * Math.sqrt(Math.max(0, 1 - (dy / b) ** 2));
      const ux = (left ? 1 : -1) * dx, uy = -dy;
      const d = Math.hypot(dx, dy);
      f.angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      const theta = (Math.atan2(uy, ux) * 180) / Math.PI;
      const L = d + 46;
      const w = Math.max(11, Math.min(16, d * 0.05)) * (f.w || 1);
      svg += `<g class="blade blade--${k}" data-id="${f.id}" style="--i:${i}" transform="translate(${hx.toFixed(1)} ${hy.toFixed(1)}) rotate(${theta.toFixed(2)})"><g class="blade-in">${bladePaths(L, w, k)}</g></g>`;
      plates += `<button type="button" class="plate ch plate--${k}${f.id === here ? ' is-here' : ''}" data-act="flame" data-id="${f.id}"${f.id === here ? ' aria-current="page"' : ''}
          style="--i:${i};left:${(hx + ux).toFixed(1)}px;top:${(hy + uy).toFixed(1)}px">${icon(f.icon)}<span class="plate-l">${f.label}</span>${f.sub ? `<small>${f.sub}</small>` : ''}</button>`;
    });
    flamesSvg.innerHTML = svg;
    navEl.innerHTML = plates;
    for (const p of $$('.plate', navEl)) {
      const w = p.offsetWidth, h = p.offsetHeight;
      const x = Math.min(Math.max(parseFloat(p.style.left), 10 + w / 2), W - 10 - w / 2);
      const y = Math.max(parseFloat(p.style.top), h / 2 + 10);
      p.style.left = `${x.toFixed(1)}px`; p.style.top = `${y.toFixed(1)}px`;
    }
    atelierEl.innerHTML = TOOLS.map((t, i) => `<button type="button" class="bar ch" data-act="tool" data-id="${t.id}" style="--i:${i}">${icon(t.icon)}<span>${t.label}</span>${t.note ? `<small>${t.note()}</small>` : ''}</button>`).join('')
      + `<button type="button" class="bar bar--main ch" data-act="main" style="--i:${TOOLS.length}">${icon('i-main')}<span>Foyer à ${left ? 'droite' : 'gauche'}</span><small>main</small></button>`;
    $('.forge-where', forge).textContent = `Vous êtes ici : ${TITLES[S.view] || 'Accueil'}`;
    updateForgeHint();
    if (!$('.forge-sparks', forge).childElementCount) {
      $('.forge-sparks', forge).innerHTML = Array.from({ length: 16 }, (_, i) => {
        const x = 4 + ((i * 37) % 120), dl = ((i * 0.37) % 2.6).toFixed(2), du = (2.4 + ((i * 0.53) % 1.8)).toFixed(2), dr = ((i % 2 ? 1 : -1) * (10 + ((i * 13) % 50)));
        return `<i style="--x:${x}px;--dl:${dl}s;--du:${du}s;--dr:${dr}px"></i>`;
      }).join('');
    }
  }

  function updateForgeHint() {
    $('.forge-hint', forge).textContent = forge.dataset.stage === 'atelier'
      ? 'L’atelier : les outils qui refroidissent sur le râtelier. Le foyer ramène aux flammes.'
      : 'Touchez une flamme, ou glissez depuis le foyer et relâchez sur elle.';
  }

  function setHubState() {
    hub.dataset.state = !S.forge ? 'ferme' : forge.dataset.stage;
    hub.setAttribute('aria-expanded', String(S.forge));
    hub.setAttribute('aria-label', !S.forge ? 'Ouvrir la forge, le menu' : forge.dataset.stage === 'atelier' ? 'Revenir aux flammes' : 'Fermer la forge');
  }

  function openForge(stage = 'flammes') {
    clearTimeout(S.forgeTimer);
    forge.dataset.stage = stage;
    if (!S.forge) {
      S.forge = true;
      forge.hidden = false;
      forge.classList.remove('is-open');
      buildForge();
      void forge.offsetWidth;
      forge.classList.add('is-open');
      document.body.classList.add('forge-open');
    }
    updateForgeHint();
    setHubState();
  }

  function closeForge(instant) {
    if (!S.forge) return;
    S.forge = false;
    forge.classList.remove('is-open');
    document.body.classList.remove('forge-open');
    setHubState();
    const r = parse();
    if (r.q.get('menu') === '1') { r.q.delete('menu'); const qs = r.q.toString(); setHash(`#/${[r.name, r.arg].filter(Boolean).join('/')}${qs ? `?${qs}` : ''}`); }
    if (instant || calm()) forge.hidden = true;
    else S.forgeTimer = setTimeout(() => { if (!S.forge) { forge.hidden = true; forge.dataset.stage = 'flammes'; } }, 280);
  }

  function setStage(stage) {
    forge.dataset.stage = stage;
    updateForgeHint();
    setHubState();
    const first = stage === 'atelier' ? $('.bar', atelierEl) : null;
    if (first && S.kbd) first.focus();
  }

  function syncForge(q) {
    if (q.get('menu') === '1') openForge('flammes'); else closeForge(true);
  }

  function activateFlame(f) {
    if (!f) return;
    if (f.id === 'atelier') { setStage('atelier'); return; }
    closeForge();
    go(f.href());
  }

  function activateTool(id) {
    closeForge();
    KB.aller(id);
  }

  function toggleHand() {
    S.hand = S.hand === 'gauche' ? 'droite' : 'gauche';
    store.set('main', S.hand);
    applyHand();
    requestAnimationFrame(() => { if (S.forge) buildForge(); });
    toast(`Le foyer passe à ${S.hand}.`);
  }
  function applyHand() {
    document.body.classList.toggle('main-gauche', S.hand === 'gauche');
    document.body.classList.toggle('main-droite', S.hand !== 'gauche');
  }

  function pickFlame(x, y) {
    const g = S.geo; if (!g) return null;
    const dx = x - g.hx, dy = g.hy - y;
    if (Math.hypot(dx, dy) < 50) return null;
    const a = (Math.atan2(dy, g.left ? dx : -dx) * 180) / Math.PI;
    let best = null, bd = 99;
    for (const f of FLAMES) { const dd = Math.abs(f.angle - a); if (dd < bd) { bd = dd; best = f; } }
    return bd <= 10 ? best : null;
  }
  function setHot(f) {
    $$('.blade, .plate', forge).forEach((el) => el.classList.toggle('is-hot', !!f && el.dataset.id === f.id));
  }

  // Le geste : on presse le foyer, les flammes montent ; on glisse vers l'une d'elles et on relâche.
  let G = null;
  hub.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    G = { id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false, wasOpen: S.forge, stage: forge.dataset.stage };
    try { hub.setPointerCapture(e.pointerId); } catch (err) { /* capture refusée : le geste reste un simple toucher */ }
    if (!S.forge) openForge('flammes');
  });
  hub.addEventListener('pointermove', (e) => {
    if (!G || e.pointerId !== G.id) return;
    if (Math.hypot(e.clientX - G.x0, e.clientY - G.y0) > 14) G.moved = true;
    if (G.moved && forge.dataset.stage === 'flammes') setHot(pickFlame(e.clientX, e.clientY));
  });
  hub.addEventListener('pointerup', (e) => {
    if (!G || e.pointerId !== G.id) return;
    const g = G; G = null;
    S.skipClick = true;
    clearTimeout(S.skipTimer);
    S.skipTimer = setTimeout(() => { S.skipClick = false; }, 450);
    S.kbd = false;
    if (g.moved) { const f = pickFlame(e.clientX, e.clientY); setHot(null); if (f) activateFlame(f); return; }
    if (g.wasOpen) { if (g.stage === 'atelier') setStage('flammes'); else closeForge(); }
  });
  hub.addEventListener('pointercancel', () => { G = null; setHot(null); });
  hub.addEventListener('click', () => {
    if (S.skipClick) { S.skipClick = false; return; }
    S.kbd = true;
    if (!S.forge) { openForge('flammes'); const p = $('.plate', navEl); if (p) p.focus(); }
    else if (forge.dataset.stage === 'atelier') setStage('flammes');
    else closeForge();
  });

  /* ---------- toast ---------- */
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(S.toastT);
    S.toastT = setTimeout(() => t.classList.remove('is-on'), 2800);
  }

  /* ---------- actions ---------- */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const id = el.dataset.id;
    const i = +el.dataset.i;
    switch (el.dataset.act) {
      case 'forge-close': closeForge(); break;
      case 'flame': activateFlame(FLAMES.find((f) => f.id === id)); break;
      case 'tool': activateTool(id); break;
      case 'main': toggleHand(); break;
      case 'prev': turn(-1); break;
      case 'next': turn(1); break;
      case 'reglages': setReglages(!S.reglages); break;
      case 'reglages-close': setReglages(false); break;
      case 'goto': {
        const p = +el.dataset.page;
        setReglages(false);
        if (p !== S.page) turnTo(p, p > S.page ? 1 : -1);
        break;
      }
      case 'next-missing': {
        const nm = nextMissing(S.page);
        setReglages(false);
        if (nm && nm.page !== S.page) turnTo(nm.page, nm.page > S.page ? 1 : -1);
        if (nm) {
          const m = BUT.manque(nm.card);
          toast(`Page ${nm.page} : il manque ${m.length ? `« ${m.join(', ')} » au` : 'le'} n° ${nm.card.index}, ${nm.card.name}.`);
        }
        break;
      }
      case 'biblio-filtre': filtrerRatelier(el); break;
      case 'biblio-tri': trierRatelier(el); break;
      case 'biblio-chercher': chercherRatelier(true); break;
      case 'biblio-fermer': chercherRatelier(false); break;
      case 'filtres': setDrawer(!S.drawer); break;
      case 'filtres-close': setDrawer(false); break;
      case 'preset': applyPreset(id); refreshCartes(); break;
      case 'lvl': toggleLevel(+el.dataset.l); refreshCartes(); break;
      case 'tri': { const t = TRIS.find((x) => x.id === id); S.f.tri = id; S.f.sens = t.sens; refreshCartes(); break; }
      case 'sens': S.f.sens *= -1; refreshCartes(); break;
      case 'fav-filter': S.f.fav = id; refreshCartes(); break;
      case 'add-one': {
        const c = byIndex.get(i);
        KB.ajouterExemplaire(c);
        c.qty++; c.lastAt = TODAY; c.firstAt = c.firstAt || TODAY; c.seq = ++SEQ;
        route();
        toast(`${c.name} : ${plural(c.qty, 'exemplaire', 'exemplaires')} désormais.`);
        break;
      }
      case 'fav':
      case 'fav-list': {
        const c = byIndex.get(i);
        const fid = el.dataset.act === 'fav' ? FAVS[0] && FAVS[0].id : id;
        if (!fid) { toast('Créez d’abord une liste de favoris dans la version complète.'); break; }
        if (!KB.peutFavori(c)) break;
        const at = c.favorites.indexOf(fid);
        KB.favori(c, fid, at < 0);
        if (at >= 0) c.favorites.splice(at, 1); else c.favorites.push(fid);
        const name = FAVS.find((f) => f.id === fid).name;
        const y = window.scrollY;
        route();
        window.scrollTo(0, y);
        toast(at >= 0 ? `Retirée de « ${name} ».` : `Ajoutée à « ${name} ».`);
        break;
      }
      case 'aj-pick': ajAdd(i); { const q = $('#aj-q'); if (q && e.detail === 0) q.focus(); } break;
      case 'aj-plus': { const l = S.lot.find((x) => x.i === i); if (l && !KB.booster.accepte(S.lot, 'n', false)) toast(KB.booster.refus()); else if (l) { l.n = Math.min(99, l.n + 1); renderLot(); } break; }
      case 'aj-minus': ajRetirer(i); break;
      case 'aj-valider': ajValider(); break;
      default: break;
    }
  });

  const typing = (t) => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (S.forge) { closeForge(); hub.focus(); return; }
      if (S.view === 'classeur' && S.reglages) { setReglages(false); return; }
      if (S.view === 'cartes' && S.drawer) { setDrawer(false); return; }
      if (S.cherche && $('#tamis')) { chercherRatelier(false); return; }
    }
    if (S.view !== 'classeur' || S.forge || typing(e.target) || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); turn(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); turn(-1); }
  });

  let resizeT = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => { if (S.forge) buildForge(); }, 120);
  });

  BUT.quandChange(redessiner);
  BIBLIO.quandChange(coeurChange);
  window.addEventListener('hashchange', route);
  applyHand();
  setHubState();
  route();
})();
