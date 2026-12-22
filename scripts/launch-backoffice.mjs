#!/usr/bin/env node
/**
 * Lance le back-office : `npm run backoffice` (PM2 fait de même).
 * Installe ce qui manque, recompile ce qui a changé, puis sert l'API et
 * l'interface sur le même port. Kibôtos peut être arrêté : le back-office
 * démarre quand même, et ce qui dépend de lui le dit.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../backoffice');
const PARTS = [
  { name: 'serveur', dir: 'server', built: 'dist/main.js' },
  { name: 'interface', dir: 'front', built: 'dist/browser/index.html' },
];
const mtime = (file) => (existsSync(file) ? statSync(file).mtimeMs : 0);

function newest(target) {
  if (!existsSync(target)) return 0;
  if (!statSync(target).isDirectory()) return mtime(target);
  return readdirSync(target).reduce((max, name) => Math.max(max, newest(path.join(target, name))), 0);
}

function npm(dir, ...args) {
  const { status } = spawnSync('npm', args, { cwd: dir, stdio: 'inherit' });
  if (status !== 0) {
    console.error(`✖ npm ${args.join(' ')} a échoué dans ${dir}`);
    process.exit(1);
  }
}

for (const part of PARTS) {
  const dir = path.join(ROOT, part.dir);
  const sources = Math.max(...readdirSync(dir)
    .filter((name) => name === 'src' || name === 'public' || /\.json$/.test(name))
    .map((name) => newest(path.join(dir, name))));
  // En ligne, seul le résultat compilé arrive : il n'y a rien à reconstruire.
  if (process.env.BACKOFFICE_PREBUILT === '1' || mtime(path.join(dir, part.built)) > sources) continue;
  if (!existsSync(path.join(dir, 'node_modules'))) npm(dir, 'ci', '--no-audit', '--no-fund');
  console.log(`› Compilation du back-office (${part.name})…`);
  npm(dir, 'run', 'build', '--silent');
}

const server = spawn(process.execPath, ['dist/main.js'], { cwd: path.join(ROOT, 'server'), stdio: 'inherit' });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.kill(signal));
server.on('exit', (code) => process.exit(code ?? 0));
