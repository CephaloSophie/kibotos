/**
 * Ce qui empêcherait de lire ou de toucher un écran de téléphone, mesuré dans
 * la page : textes trop petits, peu contrastés, coupés ou recouverts, cibles
 * trop étroites, débordement. Le contraste se lit sur l'image, pas dans le CSS :
 * un dégradé, une matière ou une ombre n'ont pas de couleur déclarée.
 */
const MIN_TEXT = 11;
const MIN_RATIO = 4.5;
const MIN_RATIO_LARGE = 3;
/** Les dégradés qui bordent une barre fixe voilent ce qui défile dessous : on ne juge pas un texte qui passe. */
const VEIL = 130;
/** Une image en couleurs n'a pas d'encre : son contraste ne se juge pas. */
const EMOJI = /^[\p{Extended_Pictographic}\uFE0F\u200D\s]+$/u;

/** S'exécute dans la page ; lit aussi les Shadow DOM du noyau. */
function readScreen({ minTarget }) {
  const all = [];
  const visit = (root) => root.querySelectorAll('*').forEach((el) => { all.push(el); if (el.shadowRoot) visit(el.shadowRoot); });
  visit(document);
  const width = window.innerWidth;
  const height = window.innerHeight;
  const parentOf = (el) => el.parentElement || el.getRootNode().host || null;
  const climb = (el, test) => { for (let x = el; x; x = parentOf(x)) if (test(x)) return true; return false; };
  const inside = (el, box) => climb(el, (x) => x === box);
  const pinned = (el) => climb(el, (x) => /fixed|sticky/.test(getComputedStyle(x).position));
  /** Une commande fixe posée par-dessus : elle ne contient pas ce qu'elle couvre. */
  const commandOver = (above, el) => climb(above, (x) => /fixed|sticky/.test(getComputedStyle(x).position) && !inside(el, x));
  const opacity = (el) => { let o = 1; climb(el, (x) => { o *= Number(getComputedStyle(x).opacity); return false; }); return o; };
  // Un livre du rayon est rangé de biais derrière son voisin ; son bouton porte son nom en entier.
  const decorative = (el) => climb(el, (x) => x.getAttribute('aria-hidden') === 'true' || x.hasAttribute('data-kb-livre'));
  // Écrit pour les lecteurs d'écran seulement : un pixel, hors de la vue.
  const spoken = (el) => climb(el, (x) => { const b = x.getBoundingClientRect(); return b.width <= 2 && b.height <= 2 && getComputedStyle(x).position === 'absolute'; });
  const nameOf = (el) => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}.${String(el.getAttribute('class') ?? '').split(/\s+/)[0]}`;
  const hit = (x, y) => {
    let el = document.elementFromPoint(x, y);
    while (el?.shadowRoot) { const inner = el.shadowRoot.elementFromPoint(x, y); if (!inner || inner === el) break; el = inner; }
    return el;
  };
  const centre = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  const rolls = (x) => /auto|scroll/.test(getComputedStyle(x).overflow) && (x.scrollHeight > x.clientHeight + 4 || x.scrollWidth > x.clientWidth + 4);
  const pageRolls = document.documentElement.scrollHeight > height + 4;
  const inRoller = (el) => climb(el, (x) => x !== document.body && rolls(x));
  /** Ce qui défile passe sous les commandes, puis en ressort : on le lira. */
  const passes = (el) => inRoller(el) || (pageRolls && !pinned(el));
  /** Hors de la fenêtre de son propre défilement : on ne le voit pas encore. */
  const clippedAt = (el, { x, y }) => climb(parentOf(el), (p) => {
    if (p === document.body || p === document.documentElement || getComputedStyle(p).overflow === 'visible') return false;
    const b = p.getBoundingClientRect();
    return x < b.left + 1 || x > b.right - 1 || y < b.top + 1 || y > b.bottom - 1;
  });
  /** Un écran entier posé sur un autre (l'ajout, une feuille, le grand classeur) : celui du dessous ne se lit plus. */
  const fullLayer = (above, el) => climb(above, (x) => {
    const b = x.getBoundingClientRect();
    return getComputedStyle(x).position === 'fixed' && b.width * b.height > width * height * 0.85 && !inside(el, x);
  });
  const onScreen = ({ x, y }) => x >= 0 && y >= 0 && x < width && y < height;

  /** Une liste peut finir un nom par des points ; un titre se lit en entier. */
  const isCut = (el, { overflowX, textOverflow, webkitLineClamp }) => {
    if (!/hidden|clip/.test(overflowX) || (el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 6)) return false;
    return climb(el, (x) => x.matches('h1, h2, header, [class*="tete"], [class*="head"]')) || (textOverflow !== 'ellipsis' && webkitLineClamp === 'none' && el.scrollWidth > el.clientWidth + 2);
  };

  const texts = [];
  for (const el of all) {
    const words = [...el.childNodes].find((n) => n.nodeType === Node.TEXT_NODE && n.data.trim());
    if (!words || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|OPTION)$/.test(el.tagName)) continue;
    const style = getComputedStyle(el);
    const range = document.createRange();
    range.selectNodeContents(words);
    const box = [...range.getClientRects()].find((r) => r.width > 2 && r.height > 2);
    if (!box || style.visibility !== 'visible' || !onScreen(centre(box)) || decorative(el) || spoken(el) || clippedAt(el, centre(box))) continue;
    const alpha = opacity(el);
    if (alpha < 0.05) continue;
    const above = hit(centre(box).x, centre(box).y);
    const covered = above && !inside(above, el) && !inside(el, above);
    if (covered && (fullLayer(above, el) || (above.getRootNode() !== el.getRootNode() && above.getRootNode() !== document))) continue;
    texts.push({
      name: nameOf(el), text: words.data.trim().slice(0, 40), size: Number.parseFloat(style.fontSize), bold: Number(style.fontWeight) >= 700,
      color: style.webkitTextFillColor || style.color, clipped: style.webkitBackgroundClip === 'text', alpha, box: [box.left, box.top, box.width, box.height].map(Math.round),
      covered: covered ? nameOf(above) : null, underCommand: Boolean(covered) && commandOver(above, el), passing: passes(el), off: Boolean(el.closest('[disabled], [aria-disabled="true"]')),
      cut: isCut(el, style), beyond: (box.left < -0.5 || box.right > width + 0.5) && !inRoller(el),
    });
  }

  const targets = [];
  for (const el of all) {
    if (!el.matches('a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=radio], [role=switch], [data-kb]') || el.disabled || decorative(el)) continue;
    const at = centre(el.getBoundingClientRect());
    const mine = (x, y) => { const h = hit(x, y); return Boolean(h) && (inside(h, el) || h.closest('label')?.control === el); };
    if (!onScreen(at) || getComputedStyle(el).visibility !== 'visible' || opacity(el) < 0.05 || !mine(at.x, at.y)) continue;
    // Jusqu'où le doigt peut s'écarter ; arrêté par le bord de l'écran ou par une commande fixe, il n'y a rien à reprocher.
    let free = false;
    const reach = (dx, dy) => {
      let n = 0;
      while (n < minTarget && mine(at.x + dx * (n + 1), at.y + dy * (n + 1))) n += 1;
      const stop = { x: at.x + dx * (n + 1), y: at.y + dy * (n + 1) };
      if (n < minTarget && (!onScreen(stop) || commandOver(hit(stop.x, stop.y), el))) free = true;
      if (n < minTarget && clippedAt(el, stop)) free = true;
      return n;
    };
    const wide = reach(-1, 0) + reach(1, 0) + 1;
    const tall = reach(0, -1) + reach(0, 1) + 1;
    if (!free && Math.min(wide, tall) < minTarget - 1) targets.push(`${nameOf(el)} « ${(el.getAttribute('aria-label') || el.textContent).trim().slice(0, 30)} » ${wide} × ${tall}`);
  }
  return { texts, targets, overflow: document.documentElement.scrollWidth - width, height };
}

/** Mène au bout de tout ce qui défile de haut en bas, ou le ramène au début. */
function scrollAll(toEnd) {
  for (const el of [document.documentElement, ...document.querySelectorAll('*')]) {
    if (el.scrollHeight > el.clientHeight + 4 && (el === document.documentElement || /auto|scroll/.test(getComputedStyle(el).overflowY))) el.scrollTop = toEnd ? el.scrollHeight : 0;
  }
}

/** Sans ses textes : ce qui reste sous chacun d'eux est son fond. */
function setTextHidden(hidden) {
  const css = '*,*::before,*::after{-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important;transition:none!important}svg text{fill:transparent!important}';
  const roots = [document];
  for (const root of roots) root.querySelectorAll('*').forEach((el) => { if (el.shadowRoot) roots.push(el.shadowRoot); });
  for (const root of roots) {
    root.querySelector('style[data-legibility]')?.remove();
    if (!hidden) continue;
    const style = document.createElement('style');
    style.dataset.legibility = '';
    style.textContent = css;
    (root.head ?? root).append(style);
  }
}

/** S'exécute dans une page vide : le contraste de chaque texte avec ce que l'image montre derrière lui. */
async function readRatios({ png, texts }) {
  const image = new Image();
  image.src = `data:image/png;base64,${png}`;
  await image.decode();
  const sheet = new OffscreenCanvas(image.width, image.height).getContext('2d');
  sheet.drawImage(image, 0, 0);
  const linear = (v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  const light = ([r, g, b]) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
  return texts.map(({ color, alpha, box: [x, y, w, h] }) => {
    const parts = color.match(/[\d.]+/g)?.map(Number);
    if (!parts || !/^(rgb|color\(srgb)/.test(color)) return null;
    const ink = color.startsWith('rgb') ? parts.slice(0, 3) : parts.slice(0, 3).map((v) => v * 255);
    const a = (parts[3] ?? 1) * alpha;
    const left = Math.max(0, x);
    const top = Math.max(0, y);
    const { data } = sheet.getImageData(left, top, Math.max(1, Math.min(w, image.width - left)), Math.max(1, Math.min(h, image.height - top)));
    const ratios = [];
    for (let p = 0; p < data.length; p += 12) {
      const ground = [data[p], data[p + 1], data[p + 2]];
      const [low, high] = [light(ground), light(ink.map((v, i) => v * a + ground[i] * (1 - a)))].sort((m, n) => m - n);
      ratios.push((high + 0.05) / (low + 0.05));
    }
    // Le pire sixième du fond : un grain isolé ne rend pas un mot illisible, une moitié sombre, si.
    return ratios.sort((m, n) => m - n)[Math.floor(ratios.length * 0.15)];
  });
}

/** Un laboratoire : une page vide, où se lisent les images des autres. */
export async function openLegibility(browser) {
  const { page: lab, context } = await browser.page('http://127.0.0.1');

  async function ratiosOf(page, texts) {
    await page.evaluate(setTextHidden, true);
    const png = (await page.screenshot({ scale: 'css' })).toString('base64');
    await page.evaluate(setTextHidden, false);
    return lab.evaluate(readRatios, { png, texts });
  }

  /** Les défauts de l'écran affiché ; vide : tout se lit et se touche. */
  async function defects(page, { minTarget = 40 } = {}) {
    const screen = await page.evaluate(readScreen, { minTarget });
    const ratios = await ratiosOf(page, screen.texts);
    const found = screen.targets.map((t) => `cible ${t}`);
    if (screen.overflow > 0) found.push(`déborde de ${screen.overflow} px`);
    screen.texts.forEach((t, i) => {
      const who = `${t.name} « ${t.text} »`;
      if (t.size < MIN_TEXT) found.push(`petit (${t.size} px) ${who}`);
      if (t.cut) found.push(`coupé ${who}`);
      if (t.beyond) found.push(`sort de l'écran ${who}`);
      if (t.covered) { if (!t.passing) found.push(`sous ${t.covered} : ${who}`); return; }
      const veiled = t.passing && t.box[1] + t.box[3] > screen.height - VEIL;
      const needed = t.off || t.size >= 24 || (t.bold && t.size >= 18.6) ? MIN_RATIO_LARGE : MIN_RATIO;
      if (!t.clipped && !veiled && !EMOJI.test(t.text) && ratios[i] !== null && ratios[i] < needed) found.push(`contraste ${ratios[i].toFixed(2)} ${who}`);
    });
    return [...new Set(found)];
  }

  /** Au bout de la page, ce qui reste sous une commande fixe ne se lira jamais. */
  async function buriedAtEnd(page) {
    await page.evaluate(scrollAll, true);
    await page.waitForTimeout(80);
    const { texts, height } = await page.evaluate(readScreen, { minTarget: 1 });
    await page.evaluate(scrollAll, false);
    return texts.filter((t) => t.underCommand && t.passing && t.box[1] > height / 2).map((t) => `enterré sous ${t.covered} : ${t.name} « ${t.text} »`);
  }
  return { defects, buriedAtEnd, close: () => context.close() };
}
