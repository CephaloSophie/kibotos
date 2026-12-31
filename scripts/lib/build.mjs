import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { abort, log } from './console.mjs';

const IGNORED = new Set(['node_modules', 'dist', '.angular']);

/** Date du fichier le plus récent d'un dossier (ou d'un fichier) ; 0 s'il n'existe pas. */
export function newestChange(target) {
  if (!existsSync(target)) return 0;
  const stats = statSync(target);
  if (!stats.isDirectory()) return stats.mtimeMs;
  return readdirSync(target)
    .filter((name) => !IGNORED.has(name))
    .reduce((newest, name) => Math.max(newest, newestChange(path.join(target, name))), 0);
}

/** npm dans un dossier ; tout échec arrête la commande. */
export function npm(cwd, ...args) {
  const { status } = spawnSync('npm', args, { cwd, stdio: 'inherit' });
  if (status !== 0) abort(`npm ${args.join(' ')} a échoué dans ${cwd}`);
}

export function installIfMissing(cwd) {
  if (existsSync(path.join(cwd, 'node_modules'))) return;
  log(`Installation des dépendances (${path.basename(cwd)})…`);
  npm(cwd, 'ci', '--no-audit', '--no-fund');
}

/**
 * Recompile une partie du projet si ses sources ont changé depuis.
 *
 * Les outils de build ne s'installent que s'il faut compiler : un serveur qui
 * reçoit le résultat déjà construit n'en a pas besoin.
 *
 * @param sources  fichiers et dossiers surveillés
 * @param outputs  ce que le build produit : le plus ancien décide
 */
export function buildIfStale({ name, cwd, sources, outputs }) {
  const changedAt = Math.max(...sources.map((source) => newestChange(path.join(cwd, source))));
  const builtAt = Math.min(...outputs.map((output) => newestChange(path.join(cwd, output))));
  if (builtAt > changedAt) return false;
  installIfMissing(cwd);
  log(`Compilation : ${name}…`);
  npm(cwd, 'run', 'build', '--silent');
  return true;
}
