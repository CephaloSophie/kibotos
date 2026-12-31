/**
 * La documentation dit-elle vrai ? `npm run docs:check`
 *
 * Chaque chemin de code cité entre accents graves et chaque lien relatif
 * doivent désigner un fichier qui existe : un document qui cite un fichier
 * déplacé trompe celui qui le suit. Un chemin peut être cité par sa fin
 * (`series/domain/levels.js`).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fail, ok } from './lib/console.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** Ceux qui racontent un état passé, ou un projet qui n'a pas été construit. */
const HISTORY = /^(CHANGELOG\.md|docs\/administration\.md|mobile\/designs\/)/;
/** Ce qui n'existe qu'à l'exécution, sur une autre machine, ou dans un exemple à suivre. */
const ELSEWHERE = /(^|\/)(node_modules|dist|storage[\w-]*|backups|logs|\.env|public\/images|build|vendor|nuit|renewal-hooks)(\/|$)/;

/** Tout ce que Git suit ou suivra : jamais une compilation, une sauvegarde ou un visuel ajouté par l'application. */
const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 })
  .split('\n').filter((file) => file && existsSync(path.join(ROOT, file)));
/** Tous les fichiers et dossiers du dépôt : un document peut citer la fin d'un chemin. */
const known = new Set(files.flatMap((file) => {
  const parts = file.split('/');
  return parts.flatMap((_part, i) => [parts.slice(i).join('/'), parts.slice(0, i + 1).join('/')]);
}).concat(files.flatMap((file) => {
  const parts = path.dirname(file).split('/');
  return parts.map((_part, i) => parts.slice(i).join('/'));
})));

const exists = (cited, from) => {
  const clean = cited.replace(/^\.\//, '').replace(/\/$/, '');
  return known.has(clean) || existsSync(path.join(ROOT, clean)) || existsSync(path.join(ROOT, path.dirname(from), cited));
};

/** « tesseract.js » est un paquet, pas un fichier. */
const packages = new Set(files.filter((file) => file.endsWith('package.json')).flatMap((file) => {
  const { dependencies, devDependencies } = JSON.parse(readFileSync(path.join(ROOT, file), 'utf8'));
  return Object.keys({ ...dependencies, ...devDependencies });
}));

const CODE = /`([\w.@/-]+\/[\w.@/-]*|[\w.-]+\.(?:js|mjs|cjs|jsx|ts|scss|css|json|html|yml))`/g;
const LINK = /\]\((?!https?:|mailto:|#)([^)\s#]+)(?:#[^)]*)?\)/g;
/** Une adresse (`/api/…`), un dossier vide ou un motif ne sont pas des fichiers. */
const isPath = (text) => !packages.has(text) && !text.startsWith('/') && !text.startsWith('@') && !ELSEWHERE.test(text) && /\.\w+$|\/$/.test(text) && !/^\d/.test(text);

const problems = [];
for (const file of files.filter((name) => name.endsWith('.md') && !HISTORY.test(name))) {
  readFileSync(path.join(ROOT, file), 'utf8').split('\n').forEach((line, i) => {
    for (const [, cited] of line.matchAll(CODE)) if (isPath(cited) && !exists(cited, file)) problems.push(`${file}:${i + 1}  ${cited}`);
    for (const [, link] of line.matchAll(LINK)) {
      const target = path.join(ROOT, path.dirname(file), decodeURIComponent(link));
      if (!existsSync(target)) problems.push(`${file}:${i + 1}  lien ${link}`);
    }
  });
}

if (problems.length) {
  fail(`${problems.length} chemin(s) cité(s) n'existent pas`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exitCode = 1;
} else ok('chaque fichier cité par la documentation existe');
