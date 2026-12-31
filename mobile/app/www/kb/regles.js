/* Généré par mobile/app/tools/regles.mjs : ne pas modifier ici. */
(() => {
'use strict';

/* ───── server/src/modules/binders/domain/pocketPlan.js ───── */
const { arrangedFor, pocketEntries, planPockets, volumeOf, leadingBlanks, arrangePockets } = (() => {
/*
 * Le rangement d'un classeur : quelle carte dans quelle pochette.
 *
 * Par défaut les cartes se suivent, dans l'ordre des numéros. Un vrai classeur
 * s'en écarte : une page de garde laissée vide, les secrètes sur une page
 * neuve, une carte posée ailleurs, la reverse à côté de la normale, un second
 * tome quand le premier est plein. Chaque écart est un réglage de l'objet
 * `binder` ; les cartes, elles, ne savent rien de leur place.
 *
 * Une **pochette** est un nombre qui part de 0 et court d'une page à l'autre,
 * dans le sens où l'œil les lit : `(page − 1) × pochettes par page + place`.
 *
 * Ce fichier ne dépend de rien : `mobile/app/tools/regles.mjs` le recopie dans
 * l'application mobile, qui range les mêmes cartes aux mêmes places.
 */

/** Le classeur tel qu'on l'a rangé pour cet objectif : `blanks`, `breaks` et `placed` à plat. */
const arrangedFor = (binder, goal) => ({ ...binder, ...((binder.arrangements ?? {})[goal || 'all'] ?? {}) });

/** Ce qui se range : une entrée par carte, ou une par tirage quand chacun a sa pochette. */
function pocketEntries(cards, printings, versionsOf) {
  const entries = [];
  const later = [];
  cards.forEach((card, at) => {
    const versions = printings ? versionsOf(card) : [];
    const several = versions.length > 1;
    entries.push({ at, index: card.index, key: String(card.index), version: several ? versions[0] : null });
    if (!several) return;
    versions.slice(1).forEach((version) => {
      (printings === 'end' ? later : entries).push({ at, index: card.index, key: `${card.index}:${version}`, version });
    });
  });
  return entries.concat(later);
}

/** La place, sur une page, de la n-ième carte qu'on y range : en colonnes, on descend avant d'avancer. */
function pocketAt(binder, rank) {
  const size = binder.rows * binder.cols;
  if (binder.order !== 'columns') return rank;
  const place = rank % size;
  return rank - place + (place % binder.rows) * binder.cols + Math.floor(place / binder.rows);
}

/** Une seule face : on ne garnit que les pages de droite, le verso montre le dos des cartes. */
const isBackPage = (binder, pocket) => binder.sides === 1 && Math.floor(pocket / (binder.rows * binder.cols)) % 2 === 1;

/**
 * Range les entrées. Celles de `placed` occupent leur pochette ; les autres se
 * suivent dans ce qui reste, en sautant les pochettes laissées vides (`blanks`)
 * et en commençant une page neuve quand `breaks` le demande.
 *
 * @returns {{ pockets: number[], pages: number, volumePages: number, volumes: number }}
 *   `pockets[p]` : l'entrée rangée dans la pochette p, -1 si elle est vide.
 */
function planPockets(entries, binder) {
  const size = binder.rows * binder.cols;
  const blanks = new Set(binder.blanks ?? []);
  const breaks = new Set(binder.breaks ?? []);
  const placed = binder.placed ?? {};
  const taken = new Map();
  const pinned = new Set();
  entries.forEach((entry, i) => {
    const pocket = placed[entry.key];
    if (!Number.isInteger(pocket) || pocket < 0 || taken.has(pocket)) return;
    taken.set(pocket, i);
    pinned.add(i);
  });

  let rank = 0;
  entries.forEach((entry, i) => {
    // La page neuve vaut même si la carte est posée ailleurs : les suivantes ne bougent pas.
    if (breaks.has(entry.key) && rank % size) rank += size - (rank % size);
    if (pinned.has(i)) return;
    while (taken.has(pocketAt(binder, rank)) || blanks.has(pocketAt(binder, rank)) || isBackPage(binder, pocketAt(binder, rank))) rank += 1;
    taken.set(pocketAt(binder, rank), i);
    rank += 1;
  });

  let last = -1;
  taken.forEach((_, pocket) => { last = Math.max(last, pocket); });
  let pages = Math.max(1, Math.ceil((last + 1) / size));
  if (binder.sides === 1) pages += pages % 2;
  // Un classeur a ses feuilles, garnies ou non ; quand elles ne suffisent plus, un tome de plus.
  const volumePages = binder.sheets ? binder.sheets * 2 : pages;
  const volumes = Math.ceil(pages / volumePages);
  pages = volumes * volumePages;

  const pockets = new Array(pages * size).fill(-1);
  taken.forEach((i, pocket) => { pockets[pocket] = i; });
  return { pockets, pages, volumePages, volumes };
}

/** Le tome d'une page, et sa page dans ce tome : chaque tome recommence à 1. */
function volumeOf(page, volumePages) {
  const volume = Math.floor((page - 1) / volumePages) + 1;
  const first = (volume - 1) * volumePages + 1;
  return { volume, page: page - first + 1, first, last: first + volumePages - 1 };
}

/** Combien de pochettes sont laissées vides avant la première carte. */
function leadingBlanks(binder) {
  const blanks = new Set(binder.blanks ?? []);
  let count = 0;
  while (blanks.has(pocketAt(binder, count))) count += 1;
  return count;
}

const samePlaces = (a, b) => a.pockets.length === b.pockets.length && a.pockets.every((entry, i) => entry === b.pockets[i]);

/** Deux cartes échangées puis remises : autant n'en rien garder. */
function forgetIdle(entries, binder, keys) {
  const placed = { ...binder.placed };
  keys.forEach((key) => { delete placed[key]; });
  const lighter = { ...binder, placed };
  return samePlaces(planPockets(entries, binder), planPockets(entries, lighter)) ? lighter : binder;
}

function moveCard(entries, binder, { from, to }) {
  const { pockets } = planPockets(entries, binder);
  const moved = entries[pockets[from]];
  if (!moved || from === to) return binder;
  const other = entries[pockets[to]];
  const placed = { ...binder.placed, [moved.key]: to };
  const blanks = new Set(binder.blanks ?? []);
  blanks.delete(to);
  // Vers une pochette vide, la carte laisse un trou : rien d'autre ne bouge.
  if (other) placed[other.key] = from;
  else blanks.add(from);
  const next = { ...binder, placed, blanks: [...blanks].sort((a, b) => a - b) };
  return forgetIdle(entries, next, other ? [moved.key, other.key] : [moved.key]);
}

function leaveEmpty(entries, binder, { pocket, on }) {
  const blanks = new Set(binder.blanks ?? []);
  if (!on) blanks.delete(pocket);
  else blanks.add(pocket);
  const entry = entries[planPockets(entries, binder).pockets[pocket]];
  const placed = { ...binder.placed };
  if (on && entry) delete placed[entry.key];
  return { ...binder, placed, blanks: [...blanks].sort((a, b) => a - b) };
}

function startPage(entries, binder, { pocket, on }) {
  const entry = entries[planPockets(entries, binder).pockets[pocket]];
  if (!entry) return binder;
  const breaks = new Set(binder.breaks ?? []);
  if (on) breaks.add(entry.key);
  else breaks.delete(entry.key);
  return { ...binder, breaks: [...breaks] };
}

function setLead(binder, { count }) {
  const blanks = new Set(binder.blanks ?? []);
  for (let rank = leadingBlanks(binder) - 1; rank >= 0; rank -= 1) blanks.delete(pocketAt(binder, rank));
  const lead = new Set();
  for (let rank = 0; rank < count; rank += 1) lead.add(pocketAt(binder, rank));
  // Une carte posée à la main sur la page de garde n'y reste pas.
  const placed = Object.fromEntries(Object.entries(binder.placed ?? {}).filter(([, pocket]) => !lead.has(pocket)));
  return { ...binder, placed, blanks: [...new Set([...blanks, ...lead])].sort((a, b) => a - b) };
}

/**
 * Un geste de rangement, comme on le ferait à la main :
 *
 * - `move`  `{ from, to }` : la carte change de pochette ; si l'autre est garnie, elles s'échangent ;
 * - `blank` `{ pocket, on }` : laisser cette pochette vide, les suivantes se décalent ;
 * - `page`  `{ pocket, on }` : cette carte commence une page neuve ;
 * - `lead`  `{ count }` : tant de pochettes vides au début ;
 * - `reset` : tout revient dans l'ordre des numéros.
 *
 * @returns le classeur après le geste ; le même objet si rien ne change.
 */
function arrangePockets(entries, binder, action, move) {
  if (action === 'move') return moveCard(entries, binder, move);
  if (action === 'blank') return leaveEmpty(entries, binder, move);
  if (action === 'page') return startPage(entries, binder, move);
  if (action === 'lead') return setLead(binder, move);
  if (action === 'reset') return { ...binder, blanks: [], breaks: [], placed: {} };
  return binder;
}
return { arrangedFor, pocketEntries, planPockets, volumeOf, leadingBlanks, arrangePockets };
})();

/* ───── server/src/modules/binders/domain/seeThrough.js ───── */
const { seeThroughPosition } = (() => {
/**
 * Ce qu'une pochette vide laisse voir, dans un classeur transparent.
 *
 * Une pochette a **deux faces** : la page 1 et la page 2 sont les deux côtés
 * de la même feuille. En 3 × 3, la pochette 1 de la page 1 est la pochette 3
 * de la page 2 — mêmes rangées, **colonnes inversées**, puisqu'on la regarde
 * par l'autre côté.
 *
 * D'où le sens du regard, donné par la parité de la page :
 *
 * - page **impaire** (celle de droite, non retournée) — on regarde vers les
 *   pages suivantes : P+1, P+2, P+3…
 * - page **paire** (celle de gauche, déjà retournée) — on regarde vers les
 *   précédentes : P−1, P−2, P−3…
 *
 * À chaque feuille traversée, deux choses changent :
 *
 * 1. les **colonnes s'inversent** une fois sur deux (profondeur impaire) ;
 * 2. la **face** alterne — profondeur impaire : c'est le **dos** de la carte
 *    (on voit la pochette d'en face par l'arrière) ; paire : son **recto**.
 *
 * On s'arrête à la première pochette garnie. Si on sort du classeur — ou du
 * tome — sans rien trouver, la pochette reste noire.
 *
 * Ce fichier ne dépend de rien : `mobile/app/tools/regles.mjs` le recopie dans
 * l'application mobile.
 *
 * @param isOwnedAt  (pochette) → est-elle garnie ? Les numéros sont ceux de `pocketPlan.js`.
 * @param first,last les pages du tome où l'on se trouve
 */
function seeThroughPosition(page, slot, { rows, cols }, isOwnedAt, first, last) {
  const pageSize = rows * cols;
  const row = Math.floor(slot / cols);
  const col = slot % cols;
  const dir = page % 2 === 1 ? 1 : -1;

  for (let depth = 1; depth <= last - first; depth += 1) {
    const target = page + dir * depth;
    if (target < first || target > last) break;
    const mirrored = depth % 2 === 1 ? cols - 1 - col : col;
    const pos = (target - 1) * pageSize + row * cols + mirrored;
    if (isOwnedAt(pos)) return { pos, depth, page: target };
  }
  return null;
}
return { seeThroughPosition };
})();

/* ───── server/src/modules/tradebook/domain/tradeNeeds.js ───── */
const { tradeNeeds } = (() => {
/**
 * Ce qu'une carte laisse à échanger, et ce qui en manque encore.
 *
 * - **Je cherche** : un exemplaire par classeur (`runs`), et chacun des tirages
 *   que l'objectif demande — une carte détenue quatre fois peut encore manquer
 *   en Reverse. Une carte hors de l'objectif ne se cherche pas.
 * - **J'échange** : ce qui reste une fois les classeurs garnis. Le premier garde
 *   un exemplaire de chaque tirage demandé, les suivants une carte chacun : une
 *   reverse qui complète un master set n'est jamais « en trop ».
 *
 * Ce fichier ne dépend de rien : `mobile/app/tools/regles.mjs` le recopie dans
 * l'application mobile, qui compte de même sans réseau.
 *
 * @param card `held` : `{ Standard: 4 }`, dans l'ordre des tirages de la carte ;
 *             `asked` : les tirages que l'objectif demande, vide s'il s'en moque ;
 *             `inGoal` : l'objectif demande cette carte (sans objectif, toujours).
 * @returns {{ wanted: number, printings: string[], spare: number, spares: Record<string, number> }}
 */
function tradeNeeds({ quantity, held = {}, runs = 1, asked = [], inGoal = true }) {
  const absent = asked.filter((version) => !held[version]);
  const printings = inGoal ? absent : [];
  const kept = Math.max(1, asked.length - absent.length) + runs - 1;
  const spare = Math.max(0, quantity - kept);
  return {
    wanted: inGoal ? Math.max(0, runs - quantity, printings.length) : 0,
    printings,
    spare,
    spares: spare ? sparePrintings(held, asked, kept) : {},
  };
}

/** Quels tirages partent : on garde d'abord la variété, puis ce qu'on a en plus grand nombre. */
function sparePrintings(held, asked, kept) {
  const left = { ...held };
  const names = Object.keys(left);
  const keep = [...asked.filter((version) => left[version]), ...names.filter((version) => !asked.includes(version))].slice(0, kept);
  for (const version of keep) left[version] -= 1;
  for (let i = keep.length; i < kept && names.length; i += 1) {
    left[names.reduce((most, version) => (left[version] > left[most] ? version : most))] -= 1;
  }
  return Object.fromEntries(Object.entries(left).filter(([, count]) => count > 0));
}
return { tradeNeeds };
})();

/* ───── client/src/features/binders/domain/freeCover.js ───── */
const { isFreeColor, inkOn, freeCover } = (() => {
/*
 * La couverture d'une couleur libre : celle du vrai classeur, quand aucune des
 * vingt-quatre ne lui ressemble. L'encre et l'accent se déduisent de la couleur,
 * pour que le nom se lise toujours (≥ 4,5:1, grain compris ; accent ≥ 3:1).
 *
 * Ce fichier ne dépend de rien : `mobile/app/tools/regles.mjs` le recopie dans
 * l'application mobile.
 */
const channels = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
const toHex = (rgb) => `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, part) => a.map((v, i) => v * (1 - part) + b[i] * part);
const luminance = (rgb) => {
  const [r, g, b] = rgb.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const WHITE = [255, 255, 255];
const BLACK = [0, 0, 0];
/** Le grain du carton éclaircit la couverture de 4 %. */
const grained = (rgb) => mix(rgb, WHITE, 0.04);

/** `#c0392b`, et rien d'autre : une clé de couverture n'est pas une couleur libre. */
const isFreeColor = (value) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);

/** Une encre lisible sur cette couleur : blanche, ou noire sur une couleur claire. */
function inkOn(hex) {
  return contrast(WHITE, channels(hex)) >= contrast(BLACK, channels(hex)) ? '#ffffff' : '#000000';
}

function freeCover(value) {
  const hex = value.toLowerCase();
  const color = channels(hex);
  const light = contrast(WHITE, grained(color)) < 4.53 && contrast(BLACK, color) >= 4.6;
  // Entre les deux, ni le blanc ni le noir ne se lisent assez : on fonce la couleur d'un rien.
  let base = color;
  while (!light && contrast(WHITE, grained(base)) < 4.53) base = mix(base, BLACK, 0.02);
  const ends = light ? [mix(base, WHITE, 0.24), base] : [base, mix(base, BLACK, 0.4)];
  const ink = light ? BLACK : WHITE;
  let tint = 0.4;
  let accent = mix(ink, base, tint);
  while (tint > 0 && ends.some((end) => Math.min(contrast(accent, end), contrast(accent, grained(end))) < 3.1)) {
    tint -= 0.05;
    accent = mix(ink, base, Math.max(0, tint));
  }
  return {
    key: hex, label: 'Ma couleur', from: toHex(ends[0]), to: toHex(ends[1]), ink: toHex(ink), accent: toHex(accent),
    ...(light ? { light: true } : {}),
  };
}
return { isFreeColor, inkOn, freeCover };
})();

/* ───── client/src/features/binders/domain/binderWall.js ───── */
const { WALL_ORDERS, NO_PLACE, binderWall } = (() => {
/*
 * Tous les classeurs d'un coup, comme on les retrouve chez soi : rangés là où
 * ils sont posés, par lettre, ou par avancement. `entry` : { title, place,
 * owned, total, value, opened }.
 *
 * Ce fichier ne dépend de rien : `mobile/app/tools/regles.mjs` le recopie dans
 * l'application mobile.
 */
const WALL_ORDERS = [
  { key: 'place', label: 'Par emplacement' },
  { key: 'name', label: 'De A à Z' },
  { key: 'progress', label: 'Par avancement' },
  { key: 'value', label: 'Par valeur' },
];

const NO_PLACE = 'Sans emplacement';

const share = (entry) => (entry.total ? entry.owned / entry.total : 0);

const PROGRESS = [
  { label: 'Complets', from: 1 },
  { label: '75 % et plus', from: 0.75 },
  { label: 'De 50 à 75 %', from: 0.5 },
  { label: 'De 25 à 50 %', from: 0.25 },
  { label: 'Moins de 25 %', from: Number.MIN_VALUE },
  { label: 'À commencer', from: 0 },
];

/** « Éclat » se range à E ; un titre qui commence par un chiffre ou un signe, à « 0-9 ». */
function initial(title) {
  const letter = title.trim().normalize('NFD').charAt(0).toUpperCase();
  return /[A-Z]/.test(letter) ? letter : '0-9';
}

const LABEL = {
  place: (entry) => entry.place || NO_PLACE,
  name: (entry) => initial(entry.title),
  progress: (entry) => PROGRESS.find((step) => share(entry) >= step.from).label,
  value: () => '',
};

/** Les groupes, dans l'ordre : [{ label, entries }]. « Boîte 2 » vient avant « Boîte 10 ». */
function binderWall(entries, order) {
  const labelOf = LABEL[order] || LABEL.place;
  const { compare } = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' });
  const byTitle = (a, b) => compare(a.title, b.title);
  const sorted = [...entries].sort({
    progress: (a, b) => share(b) - share(a) || byTitle(a, b),
    value: (a, b) => b.value - a.value || byTitle(a, b),
  }[order] || byTitle);
  const groups = new Map();
  for (const entry of sorted) {
    const label = labelOf(entry);
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(entry);
  }
  const list = [...groups].map(([label, members]) => ({ label, entries: members }));
  if (order === 'progress' || order === 'value') return list;
  return list.sort((a, b) => (a.label === NO_PLACE) - (b.label === NO_PLACE) || compare(a.label, b.label));
}
return { WALL_ORDERS, NO_PLACE, binderWall };
})();

/* ───── client/src/shared/format/search.js ───── */
const { plainText, searchWords, matchesWords } = (() => {
/*
 * Retrouver une carte à une table d'échange : « 12 » est un numéro, « gira 7 »
 * un nom et un numéro, « 12/103 » les deux ensemble.
 *
 * Ce fichier ne dépend de rien : `mobile/app/tools/regles.mjs` le recopie dans
 * l'application mobile.
 */
const withoutZeros = (text) => text.replace(/^0+(?=.)/, '');

/** Sans accent ni majuscule. */
const plainText = (text) => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const searchWords = (text) => plainText(text).split(/\s+/).filter(Boolean);

/** `text` : le nom de la carte et celui de sa série, passés une fois pour toutes par `plainText`. */
function matchesWords(number, text, words) {
  const printed = plainText(number);
  return words.every((word) => {
    if (/^\d+$/.test(word)) return withoutZeros(printed.split('/')[0]) === withoutZeros(word);
    if (word.indexOf('/') > 0) return withoutZeros(printed).indexOf(withoutZeros(word)) === 0;
    return text.indexOf(word) >= 0 || printed.indexOf(word) === 0;
  });
}
return { plainText, searchWords, matchesWords };
})();

/* ───── client/src/features/tradebook/domain/tradeTabs.js ───── */
const { printingCounts, TRADE_TABS, tradeListLines } = (() => {
/*
 * Les trois listes du carnet d'échange : quelles cartes, et le nombre qui compte.
 * `card` : { qty, held, wanted, printings, spare, spares }, tel que
 * `/tradebook/cards` le donne.
 *
 * Ce fichier ne dépend de rien : `mobile/app/tools/regles.mjs` le recopie dans
 * l'application mobile.
 */
const shortPrinting = (version) => version.split(' (')[0];

/** « Standard ×2 », « Reverse ×1 » ; rien quand la carte n'a que des standards : le nombre suffit. */
function printingCounts(counts) {
  const names = Object.keys(counts || {});
  if (names.length === 1 && shortPrinting(names[0]) === 'Standard') return [];
  return names.map((version) => `${shortPrinting(version)} ×${counts[version]}`);
}

const TRADE_TABS = [
  {
    key: 'cherche', label: 'Je cherche', unit: 'carte', goal: 'à trouver', empty: 'Rien à chercher ici : tout y est.',
    keeps: (card) => card.wanted > 0, amount: (card) => card.wanted, printings: (card) => (card.printings || []).map(shortPrinting),
  },
  {
    key: 'echange', label: 'J’échange', unit: 'exemplaire', goal: 'à échanger', empty: 'Rien en trop ici : chaque carte a sa place dans vos classeurs.',
    keeps: (card) => card.spare > 0, amount: (card) => card.spare, printings: (card) => printingCounts(card.spares),
  },
  {
    key: 'tout', label: 'Tout', unit: 'exemplaire', goal: '', empty: 'Aucune carte.',
    keeps: () => true, amount: (card) => card.qty, printings: (card) => printingCounts(card.held),
  },
];

/**
 * La liste à envoyer ou à imprimer : par série, les numéros seulement — ce
 * qu'un collectionneur attend. `groups` : [{ title, cards }].
 */
function tradeListLines(tab, groups) {
  return groups.map(({ title, cards }) => ({
    title,
    numbers: [...cards].sort((a, b) => a.index - b.index).map((card) => {
      const printings = tab.printings(card);
      const amount = tab.amount(card);
      const number = String(card.number).split('/')[0];
      if (printings.length) return `${number} ${printings.join(' + ')}`;
      return amount > 1 ? `${number} ×${amount}` : number;
    }).join(', '),
  }));
}
return { printingCounts, TRADE_TABS, tradeListLines };
})();

window.KBRegles = { arrangedFor, pocketEntries, planPockets, volumeOf, leadingBlanks, arrangePockets, seeThroughPosition, tradeNeeds, isFreeColor, inkOn, freeCover, WALL_ORDERS, NO_PLACE, binderWall, plainText, searchWords, matchesWords, printingCounts, TRADE_TABS, tradeListLines };
})();
