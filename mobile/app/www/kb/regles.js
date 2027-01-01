/* Assemblé depuis mobile/app/src/ par npm run mobile:assemble : ne pas modifier ici. */
(() => {
  var __defProp = Object.defineProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // ../../../server/src/modules/binders/domain/pocketPlan.js
  var pocketPlan_exports = {};
  __export(pocketPlan_exports, {
    arrangePockets: () => arrangePockets,
    arrangedFor: () => arrangedFor,
    leadingBlanks: () => leadingBlanks,
    planPockets: () => planPockets,
    pocketEntries: () => pocketEntries,
    volumeOf: () => volumeOf
  });
  var arrangedFor = (binder, goal) => ({ ...binder, ...(binder.arrangements ?? {})[goal || "all"] ?? {} });
  function pocketEntries(cards, printings, versionsOf) {
    const entries = [];
    const later = [];
    cards.forEach((card, at) => {
      const versions = printings ? versionsOf(card) : [];
      const several = versions.length > 1;
      entries.push({ at, index: card.index, key: String(card.index), version: several ? versions[0] : null });
      if (!several) return;
      versions.slice(1).forEach((version) => {
        (printings === "end" ? later : entries).push({ at, index: card.index, key: `${card.index}:${version}`, version });
      });
    });
    return entries.concat(later);
  }
  function pocketAt(binder, rank) {
    const size = binder.rows * binder.cols;
    if (binder.order !== "columns") return rank;
    const place = rank % size;
    return rank - place + place % binder.rows * binder.cols + Math.floor(place / binder.rows);
  }
  var isBackPage = (binder, pocket) => binder.sides === 1 && Math.floor(pocket / (binder.rows * binder.cols)) % 2 === 1;
  function planPockets(entries, binder) {
    const size = binder.rows * binder.cols;
    const blanks = new Set(binder.blanks ?? []);
    const breaks = new Set(binder.breaks ?? []);
    const placed = binder.placed ?? {};
    const taken = /* @__PURE__ */ new Map();
    const pinned = /* @__PURE__ */ new Set();
    entries.forEach((entry, i) => {
      const pocket = placed[entry.key];
      if (!Number.isInteger(pocket) || pocket < 0 || taken.has(pocket)) return;
      taken.set(pocket, i);
      pinned.add(i);
    });
    let rank = 0;
    entries.forEach((entry, i) => {
      if (breaks.has(entry.key) && rank % size) rank += size - rank % size;
      if (pinned.has(i)) return;
      while (taken.has(pocketAt(binder, rank)) || blanks.has(pocketAt(binder, rank)) || isBackPage(binder, pocketAt(binder, rank))) rank += 1;
      taken.set(pocketAt(binder, rank), i);
      rank += 1;
    });
    let last = -1;
    taken.forEach((_, pocket) => {
      last = Math.max(last, pocket);
    });
    let pages = Math.max(1, Math.ceil((last + 1) / size));
    if (binder.sides === 1) pages += pages % 2;
    const volumePages = binder.sheets ? binder.sheets * 2 : pages;
    const volumes = Math.ceil(pages / volumePages);
    pages = volumes * volumePages;
    const pockets = new Array(pages * size).fill(-1);
    taken.forEach((i, pocket) => {
      pockets[pocket] = i;
    });
    return { pockets, pages, volumePages, volumes };
  }
  function volumeOf(page, volumePages) {
    const volume = Math.floor((page - 1) / volumePages) + 1;
    const first = (volume - 1) * volumePages + 1;
    return { volume, page: page - first + 1, first, last: first + volumePages - 1 };
  }
  function leadingBlanks(binder) {
    const blanks = new Set(binder.blanks ?? []);
    let count = 0;
    while (blanks.has(pocketAt(binder, count))) count += 1;
    return count;
  }
  var samePlaces = (a, b) => a.pockets.length === b.pockets.length && a.pockets.every((entry, i) => entry === b.pockets[i]);
  function forgetIdle(entries, binder, keys) {
    const placed = { ...binder.placed };
    keys.forEach((key) => {
      delete placed[key];
    });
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
    const lead = /* @__PURE__ */ new Set();
    for (let rank = 0; rank < count; rank += 1) lead.add(pocketAt(binder, rank));
    const placed = Object.fromEntries(Object.entries(binder.placed ?? {}).filter(([, pocket]) => !lead.has(pocket)));
    return { ...binder, placed, blanks: [.../* @__PURE__ */ new Set([...blanks, ...lead])].sort((a, b) => a - b) };
  }
  function arrangePockets(entries, binder, action, move) {
    if (action === "move") return moveCard(entries, binder, move);
    if (action === "blank") return leaveEmpty(entries, binder, move);
    if (action === "page") return startPage(entries, binder, move);
    if (action === "lead") return setLead(binder, move);
    if (action === "reset") return { ...binder, blanks: [], breaks: [], placed: {} };
    return binder;
  }

  // ../../../server/src/modules/binders/domain/seeThrough.js
  var seeThrough_exports = {};
  __export(seeThrough_exports, {
    seeThroughPosition: () => seeThroughPosition
  });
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

  // ../../../server/src/modules/tradebook/domain/tradeNeeds.js
  var tradeNeeds_exports = {};
  __export(tradeNeeds_exports, {
    tradeNeeds: () => tradeNeeds
  });
  function tradeNeeds({ quantity, held = {}, runs = 1, asked = [], inGoal = true }) {
    const absent = asked.filter((version) => !held[version]);
    const printings = inGoal ? absent : [];
    const kept = Math.max(1, asked.length - absent.length) + runs - 1;
    const spare = Math.max(0, quantity - kept);
    return {
      wanted: inGoal ? Math.max(0, runs - quantity, printings.length) : 0,
      printings,
      spare,
      spares: spare ? sparePrintings(held, asked, kept) : {}
    };
  }
  function sparePrintings(held, asked, kept) {
    const left = { ...held };
    const names = Object.keys(left);
    const keep = [...asked.filter((version) => left[version]), ...names.filter((version) => !asked.includes(version))].slice(0, kept);
    for (const version of keep) left[version] -= 1;
    for (let i = keep.length; i < kept && names.length; i += 1) {
      left[names.reduce((most, version) => left[version] > left[most] ? version : most)] -= 1;
    }
    return Object.fromEntries(Object.entries(left).filter(([, count]) => count > 0));
  }

  // ../../../client/src/features/binders/domain/freeCover.js
  var freeCover_exports = {};
  __export(freeCover_exports, {
    freeCover: () => freeCover,
    inkOn: () => inkOn,
    isFreeColor: () => isFreeColor
  });
  var channels = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  var toHex = (rgb) => `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;
  var mix = (a, b, part) => a.map((v, i) => v * (1 - part) + b[i] * part);
  var luminance = (rgb) => {
    const [r, g, b] = rgb.map((v) => v / 255).map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  var contrast = (a, b) => {
    const [x, y] = [luminance(a), luminance(b)];
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
  var WHITE = [255, 255, 255];
  var BLACK = [0, 0, 0];
  var grained = (rgb) => mix(rgb, WHITE, 0.04);
  var isFreeColor = (value) => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
  function inkOn(hex) {
    return contrast(WHITE, channels(hex)) >= contrast(BLACK, channels(hex)) ? "#ffffff" : "#000000";
  }
  function freeCover(value) {
    const hex = value.toLowerCase();
    const color = channels(hex);
    const light = contrast(WHITE, grained(color)) < 4.53 && contrast(BLACK, color) >= 4.6;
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
      key: hex,
      label: "Ma couleur",
      from: toHex(ends[0]),
      to: toHex(ends[1]),
      ink: toHex(ink),
      accent: toHex(accent),
      ...light ? { light: true } : {}
    };
  }

  // ../../../client/src/features/binders/domain/binderWall.js
  var binderWall_exports = {};
  __export(binderWall_exports, {
    NO_PLACE: () => NO_PLACE,
    WALL_ORDERS: () => WALL_ORDERS,
    binderWall: () => binderWall
  });
  var WALL_ORDERS = [
    { key: "place", label: "Par lieu" },
    { key: "name", label: "De A à Z" },
    { key: "progress", label: "Par avancement" },
    { key: "value", label: "Par valeur" }
  ];
  var NO_PLACE = "Sans emplacement";
  var share = (entry) => entry.total ? entry.owned / entry.total : 0;
  var PROGRESS = [
    { label: "Complets", from: 1 },
    { label: "75 % et plus", from: 0.75 },
    { label: "De 50 à 75 %", from: 0.5 },
    { label: "De 25 à 50 %", from: 0.25 },
    { label: "Moins de 25 %", from: Number.MIN_VALUE },
    { label: "À commencer", from: 0 }
  ];
  function initial(title) {
    const letter = title.trim().normalize("NFD").charAt(0).toUpperCase();
    return /[A-Z]/.test(letter) ? letter : "0-9";
  }
  var LABEL = {
    place: (entry) => entry.place || NO_PLACE,
    name: (entry) => initial(entry.title),
    progress: (entry) => PROGRESS.find((step) => share(entry) >= step.from).label,
    value: () => ""
  };
  function binderWall(entries, order) {
    const labelOf = LABEL[order] || LABEL.place;
    const { compare } = new Intl.Collator("fr", { numeric: true, sensitivity: "base" });
    const byTitle = (a, b) => compare(a.title, b.title);
    const sorted = [...entries].sort({
      progress: (a, b) => share(b) - share(a) || byTitle(a, b),
      value: (a, b) => b.value - a.value || byTitle(a, b)
    }[order] || byTitle);
    const groups = /* @__PURE__ */ new Map();
    for (const entry of sorted) {
      const label = labelOf(entry);
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push(entry);
    }
    const list = [...groups].map(([label, members]) => ({ label, entries: members }));
    if (order === "progress" || order === "value") return list;
    return list.sort((a, b) => (a.label === NO_PLACE) - (b.label === NO_PLACE) || compare(a.label, b.label));
  }

  // ../../../client/src/shared/format/search.js
  var search_exports = {};
  __export(search_exports, {
    matchesWords: () => matchesWords,
    plainText: () => plainText,
    searchWords: () => searchWords
  });
  var withoutZeros = (text) => text.replace(/^0+(?=.)/, "");
  var plainText = (text) => String(text ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  var searchWords = (text) => plainText(text).split(/\s+/).filter(Boolean);
  function matchesWords(number, text, words) {
    const printed = plainText(number);
    return words.every((word) => {
      if (/^\d+$/.test(word)) return withoutZeros(printed.split("/")[0]) === withoutZeros(word);
      if (word.indexOf("/") > 0) return withoutZeros(printed).indexOf(withoutZeros(word)) === 0;
      return text.indexOf(word) >= 0 || printed.indexOf(word) === 0;
    });
  }

  // ../../../client/src/features/tradebook/domain/tradeTabs.js
  var tradeTabs_exports = {};
  __export(tradeTabs_exports, {
    TRADE_TABS: () => TRADE_TABS,
    printingCounts: () => printingCounts,
    tradeListLines: () => tradeListLines
  });
  var shortPrinting = (version) => version.split(" (")[0];
  function printingCounts(counts) {
    const names = Object.keys(counts || {});
    if (names.length === 1 && shortPrinting(names[0]) === "Standard") return [];
    return names.map((version) => `${shortPrinting(version)} ×${counts[version]}`);
  }
  var TRADE_TABS = [
    {
      key: "cherche",
      label: "Je cherche",
      unit: "carte",
      goal: "à trouver",
      empty: "Rien à chercher ici : tout y est.",
      keeps: (card) => card.wanted > 0,
      amount: (card) => card.wanted,
      printings: (card) => (card.printings || []).map(shortPrinting)
    },
    {
      key: "echange",
      label: "J’échange",
      unit: "exemplaire",
      goal: "à échanger",
      empty: "Rien en trop ici : chaque carte a sa place dans vos classeurs.",
      keeps: (card) => card.spare > 0,
      amount: (card) => card.spare,
      printings: (card) => printingCounts(card.spares)
    },
    {
      key: "tout",
      label: "Tout",
      unit: "exemplaire",
      goal: "",
      empty: "Aucune carte.",
      keeps: () => true,
      amount: (card) => card.qty,
      printings: (card) => printingCounts(card.held)
    }
  ];
  function tradeListLines(tab, groups) {
    return groups.map(({ title, cards }) => ({
      title,
      numbers: [...cards].sort((a, b) => a.index - b.index).map((card) => {
        const printings = tab.printings(card);
        const amount = tab.amount(card);
        const number = String(card.number).split("/")[0];
        if (printings.length) return `${number} ${printings.join(" + ")}`;
        return amount > 1 ? `${number} ×${amount}` : number;
      }).join(", ")
    }));
  }

  // parties/regles.js
  window.KBRegles = { ...pocketPlan_exports, ...seeThrough_exports, ...tradeNeeds_exports, ...freeCover_exports, ...binderWall_exports, ...search_exports, ...tradeTabs_exports };
})();
