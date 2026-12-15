#!/usr/bin/env node
/**
 * Scraper PokéCardex -> JSON modèle d'import + images locales.
 *
 * Usage :
 *   node scripts/scrape.mjs --from 26642 --to 26782 --set 103 --code DLR
 *   node scripts/scrape.mjs --prices-only      (rafraîchit juste les prix d'un JSON existant)
 *
 * Il ne lit que le bloc SEO public de chaque fiche (données structurées en clair).
 */

import { mkdir, writeFile, readFile, access } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

function arg(name, def = null) {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : def;
}
const flag = (name) => process.argv.includes(`--${name}`);

const FROM = Number(arg('from', 26642));
const TO = Number(arg('to', 26782));
const SET_NUMBER = arg('set', '103');
const DELAY_MS = Number(arg('delay', 350));
const OUT_JSON = arg('out', path.join(ROOT, 'data', `serie-${SET_NUMBER}.json`));
const IMG_DIR = path.join(ROOT, 'public', 'images', SET_NUMBER);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function unescapeHtml(s) {
  return s
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

async function fetchText(url, tries = 4) {
  for (let t = 1; t <= tries; t++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': UA, 'Accept-Language': 'fr-FR,fr;q=0.9' },
        signal: AbortSignal.timeout(30000),
      });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      if (t === tries) throw err;
      await sleep(800 * t);
    }
  }
}

/** Extrait les infos de la fiche depuis le bloc SEO en clair. */
function parseCard(html, sourceUrl) {
  const seo = html.match(/<div class="seo-carte">([\s\S]*?)<h2>Dans la même série<\/h2>/);
  const block = unescapeHtml(seo ? seo[1] : html);

  const h1 = block.match(/<h1>([\s\S]*?)<\/h1>/);
  if (!h1) return null;
  const [rawName, rawNumber] = h1[1].split('–').map((s) => s.trim());

  const img = block.match(/<img src="([^"]+)"/);
  const desc = block.match(/<p>Carte Pokémon[\s\S]*?<\/p>/);
  const rarity = desc ? (desc[0].match(/Rareté\s*:\s*([^.]+)\./) || [])[1] : null;
  const illus = desc ? (desc[0].match(/Illustrée par\s*([^.]+)\./) || [])[1] : null;
  const priceTxt = (block.match(/Prix moyen constaté sur Cardmarket\s*:\s*([\d\s.,]+)\s*€/) || [])[1];
  const serie = block.match(/\/series\/([A-Za-z0-9_-]+)">([^<]+)<\/a>/);

  const versions = [];
  const vBlock = block.match(/<h2>Versions<\/h2>\s*<ul>([\s\S]*?)<\/ul>/);
  if (vBlock) for (const m of vBlock[1].matchAll(/<li>([^<]+)<\/li>/g)) versions.push(m[1].trim());

  const number = (rawNumber || '').trim();
  const index = Number((number.match(/^(\d+)/) || [])[1]);

  return {
    index,
    number,
    name: (rawName || '').trim(),
    rarity: rarity ? rarity.trim() : null,
    illustrator: illus ? illus.trim() : null,
    priceEur: priceTxt ? Number(priceTxt.replace(/\s/g, '').replace(',', '.')) : null,
    versions,
    remoteImage: img ? img[1] : null,
    sourceUrl,
    seriesCode: serie ? serie[1] : null,
    seriesName: serie ? serie[2].trim() : null,
  };
}

async function exists(p) {
  try { await access(p); return true; } catch { return false; }
}

/** Extension réelle d'après les octets de signature (le CDN sert du WebP). */
function sniffExt(buf) {
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return '.webp';
  if (buf[0] === 0x89 && buf[1] === 0x50) return '.png';
  if (buf[0] === 0xff && buf[1] === 0xd8) return '.jpg';
  if (buf.length > 12 && buf.toString('ascii', 4, 12) === 'ftypavif') return '.avif';
  if (buf.toString('ascii', 0, 3) === 'GIF') return '.gif';
  return '.jpg';
}

/**
 * Télécharge l'image et la nomme avec la bonne extension.
 * @returns {{file: string|null, status: string}}
 */
async function downloadImage(url, dir, baseName) {
  for (const ext of ['.webp', '.jpg', '.png', '.avif', '.gif']) {
    if (await exists(path.join(dir, baseName + ext))) return { file: baseName + ext, status: 'cached' };
  }
  for (let t = 1; t <= 3; t++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(45000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (!buf.length) throw new Error('réponse vide');
      const file = baseName + sniffExt(buf);
      await writeFile(path.join(dir, file), buf);
      return { file, status: 'ok' };
    } catch (err) {
      if (t === 3) return { file: null, status: `fail: ${err.message}` };
      await sleep(900 * t);
    }
  }
}

async function main() {
  await mkdir(IMG_DIR, { recursive: true });
  await mkdir(path.dirname(OUT_JSON), { recursive: true });

  const cards = [];
  const problems = [];
  let meta = null;

  for (let id = FROM; id <= TO; id++) {
    const url = `https://www.pokecardex.com/carte/${id}`;
    let card = null;
    try {
      const html = await fetchText(url);
      card = html ? parseCard(html, url) : null;
    } catch (err) {
      problems.push({ id, error: err.message });
    }
    if (!card) {
      problems.push({ id, error: 'parse impossible' });
      console.error(`✗ ${id} — illisible`);
      await sleep(DELAY_MS);
      continue;
    }
    if (!meta) meta = { code: card.seriesCode, name: card.seriesName };

    const pad = String(card.index).padStart(3, '0');
    let file = `${pad}.jpg`;
    if (card.remoteImage) {
      const dl = await downloadImage(card.remoteImage, IMG_DIR, pad);
      if (dl.file) file = dl.file;
      if (dl.status.startsWith('fail')) problems.push({ id, number: card.number, error: dl.status });
    }

    cards.push({
      index: card.index,
      number: card.number,
      name: card.name,
      rarity: card.rarity,
      illustrator: card.illustrator,
      priceEur: card.priceEur,
      currency: 'EUR',
      versions: card.versions,
      image: `images/${SET_NUMBER}/${file}`,
      remoteImage: card.remoteImage,
      sourceUrl: card.sourceUrl,
      sourceId: id,
    });

    console.log(
      `✓ ${card.number.padEnd(8)} ${card.name.padEnd(32).slice(0, 32)} ` +
      `${String(card.priceEur ?? '?').padStart(8)} €  [${card.rarity ?? '?'}]`
    );
    await sleep(DELAY_MS);
  }

  cards.sort((a, b) => a.index - b.index);

  const payload = {
    formatVersion: 1,
    series: {
      setNumber: SET_NUMBER,
      code: meta?.code ?? SET_NUMBER,
      name: meta?.name ?? `Série ${SET_NUMBER}`,
      language: 'FR',
      printedTotal: Number(SET_NUMBER),
      totalCards: cards.length,
      imageBaseDir: `images/${SET_NUMBER}`,
      priceSource: 'Cardmarket (via PokéCardex)',
      pricesUpdatedAt: new Date().toISOString(),
      source: 'https://www.pokecardex.com',
    },
    cards,
  };

  await writeFile(OUT_JSON, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(`\n→ ${cards.length} cartes écrites dans ${OUT_JSON}`);
  console.log(`→ images dans ${IMG_DIR}`);
  if (problems.length) {
    console.log(`\n⚠ ${problems.length} incident(s) :`);
    for (const p of problems) console.log('  ', JSON.stringify(p));
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
