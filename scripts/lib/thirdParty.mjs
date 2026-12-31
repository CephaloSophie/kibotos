/**
 * Les logiciels et les polices que Kibôtos donne à ses utilisateurs : dans la
 * page (web et vitrine) et dans l'application mobile. Ce qui tourne sur le
 * serveur, et le back-office, réservé à l'équipe, ne sont pas distribués.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

/** Où npm a rangé `name` pour ce paquet : au plus près, comme Node le chercherait. */
function locate(packages, from, name) {
  for (let base = from; ; base = base.slice(0, Math.max(0, base.lastIndexOf('/node_modules/')))) {
    const key = `${base ? `${base}/` : ''}node_modules/${name}`;
    if (packages[key]) return key;
    if (!base) return null;
  }
}

/** Tous les paquets que ceux-ci entraînent, d'après le verrou : [{ dir, name, version, license }]. */
function closure(root, names) {
  const { packages } = readJson(path.join(root, 'package-lock.json'));
  const found = new Set();
  const pending = names.map((name) => locate(packages, '', name));
  while (pending.length) {
    const key = pending.pop();
    if (!key || found.has(key)) continue;
    found.add(key);
    for (const name of Object.keys(packages[key].dependencies ?? {})) pending.push(locate(packages, key, name));
  }
  return [...found].map((key) => ({
    dir: path.join(root, key),
    name: key.slice(key.lastIndexOf('node_modules/') + 'node_modules/'.length),
    version: packages[key].version,
    license: packages[key].license ?? 'inconnue',
  })).sort((a, b) => a.name.localeCompare(b.name));
}

const dependenciesOf = (root) => Object.keys(readJson(path.join(root, 'package.json')).dependencies ?? {});

/** Chaque police embarquée a son entrée dans `tiers.json`, et réciproquement. */
function checkFonts(www, fonts) {
  const files = readdirSync(www, { recursive: true }).filter((file) => file.endsWith('.woff2')).map((file) => path.basename(file));
  const forgotten = files.filter((file) => !fonts.some((font) => file.startsWith(`${font.fichier}-`)));
  const gone = fonts.filter((font) => !files.some((file) => file.startsWith(`${font.fichier}-`))).map((font) => font.nom);
  if (forgotten.length || gone.length) {
    throw new Error(`mobile/app/tools/tiers.json : ${[...forgotten.map((f) => `${f} n'y est pas`), ...gone.map((n) => `${n} n'est plus embarquée`)].join(', ')}`);
  }
}

export function thirdParty(root) {
  const app = path.join(root, 'mobile/app');
  const { polices, android } = readJson(path.join(app, 'tools/tiers.json'));
  checkFonts(path.join(app, 'www'), polices);
  const client = path.join(root, 'client');
  return {
    web: { packages: closure(client, dependenciesOf(client)), others: [] },
    // Tesseract est copié dans www/vendor par tools/vendor.mjs : une dépendance de fabrication, pourtant distribuée.
    mobile: {
      packages: closure(app, [...dependenciesOf(app), 'tesseract.js', '@tesseract.js-data/eng']),
      others: [...polices, ...android].map(({ nom, licence, droits }) => ({ name: nom, license: licence, rights: droits })),
    },
  };
}

/** Le texte de licence livré avec un paquet ; '' s'il n'en livre pas. */
export function licenceText({ dir }) {
  if (!existsSync(dir)) throw new Error(`${dir} n'est pas installé (npm run mobile:install, ou npm --prefix client install)`);
  const file = readdirSync(dir).find((name) => /^(licen[cs]e|copying)/i.test(name));
  return file ? readFileSync(path.join(dir, file), 'utf8') : '';
}

export const authorOf = ({ dir }) => {
  const { author } = readJson(path.join(dir, 'package.json'));
  return ((typeof author === 'string' ? author : author?.name) ?? '').replace(/\s*<[^>]*>/g, '');
};
