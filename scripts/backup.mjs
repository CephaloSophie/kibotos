/**
 * Sauvegardes, dans `backups/`.
 *
 *   npm run backup                          → une sauvegarde par collectionneur
 *   npm run backup -- --full                → toute la base (EJSON), dans backups/raw/
 *   npm run backups                         → liste les sauvegardes
 *   npm run restore -- <fichier> --user <identifiant> [--replace]
 *
 * Diamants, VIP, scans et classeurs achetés (`wallets`, `walletOps`) partent à
 * part, tous comptes ensemble : `economie-<horodatage>.ejson`. Ils se rechargent
 * à la main, compte par compte, avec les types de MongoDB.
 *
 * Une sauvegarde de collection porte le nom de son compte :
 * `collection-<identifiant>-<horodatage>.json`. Elle se recharge sur ce compte
 * ou sur un autre (`--user`), au format `pokedex-collection/1`.
 *
 * Le serveur appelle `autoBackup()` à chaque démarrage : une sauvegarde par
 * tranche de 6 heures, les 40 dernières gardées par compte. Au-delà de
 * quelques comptes, c'est `--full` (ou mongodump) qu'il faut planifier.
 *
 * Toute autre base que la vraie (`pokedex`) range les siennes dans
 * `backups/<base>/` : un compte du même nom sur la base de test ne doit ni
 * se confondre avec le vrai, ni faire sortir ses sauvegardes de la rotation.
 */
import { mkdir, readdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import { createWriteStream, existsSync } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REAL_DB = 'pokedex';

// Lu à l'appel, pas au chargement : la ligne de commande charge .env après.
export function backupDir() {
  const db = process.env.MONGO_DB || REAL_DB;
  return db === REAL_DB ? path.join(ROOT, 'backups') : path.join(ROOT, 'backups', db);
}
const rawDir = () => path.join(ROOT, 'backups', 'raw');

const KEEP = 40;
const MIN_INTERVAL_MS = 6 * 3600 * 1000;
const AUTO_MAX_USERS = Number(process.env.KIBOTOS_AUTO_BACKUP_MAX_USERS) || 20;

const stampNow = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');

async function listBackups() {
  const dir = backupDir();
  if (!existsSync(dir)) return [];
  const names = (await readdir(dir)).filter((f) => f.endsWith('.json')).sort();
  return Promise.all(names.map(async (name) => {
    const file = path.join(dir, name);
    const { size, mtime } = await stat(file);
    // collection-<identifiant>-AAAA-MM-JJ-… ; les anciennes n'ont pas d'identifiant.
    const m = name.match(/^collection-(?:([a-z0-9._-]+?)-)?(\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2})\.json$/);
    return { name, file, size, mtime, username: m?.[1] ?? null };
  }));
}

/** Sauvegarde la collection d'un compte ; null si elle est vide. */
async function backupUser(user, reason) {
  const { exportCollection } = await import('../server/src/collection-io.js');
  const data = await exportCollection(user);
  if (!data.cards.length) return null;
  await mkdir(backupDir(), { recursive: true });
  const file = path.join(backupDir(), `collection-${user.username}-${stampNow()}.json`);
  await writeFile(file, JSON.stringify({ ...data, reason }, null, 2));

  const mine = (await listBackups()).filter((b) => b.username === user.username);
  for (const old of mine.slice(0, Math.max(0, mine.length - KEEP))) await unlink(old.file);
  return { file, cards: data.cards.length, copies: data.counts.copies };
}

/** Portefeuilles et opérations, dans un seul fichier ; null s'il n'y en a aucun. */
async function backupEconomy() {
  const { BSON } = await import('mongodb');
  const { col } = await import('../server/src/db.js');
  if (!(await col.wallets().findOne({}, { projection: { _id: 1 } }))) return null;
  const dir = backupDir();
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `economie-${stampNow()}.ejson`);
  // Ligne à ligne : le grand livre ne tient pas forcément en mémoire.
  async function* lines() {
    yield `{"at":${BSON.EJSON.stringify(new Date(), { relaxed: false })}`;
    for (const name of ['wallets', 'walletOps']) {
      yield `,"${name}":[\n`;
      let first = true;
      for await (const doc of col[name]().find()) {
        yield (first ? '' : ',\n') + BSON.EJSON.stringify(doc, { relaxed: false });
        first = false;
      }
      yield ']';
    }
    yield '}\n';
  }
  await pipeline(lines, createWriteStream(file, { mode: 0o600 }));
  const mine = (await readdir(dir)).filter((f) => /^economie-.*\.ejson$/.test(f)).sort();
  for (const old of mine.slice(0, Math.max(0, mine.length - KEEP))) await unlink(path.join(dir, old));
  return file;
}

/** Une sauvegarde par compte qui possède des cartes, et une des portefeuilles. */
export async function backupNow({ reason = 'manuelle', maxUsers = Infinity } = {}) {
  const { col } = await import('../server/src/db.js');
  const owners = await col.items().distinct('userId', { userId: { $exists: true } });
  // Les portefeuilles tiennent en un fichier : ils se sauvegardent quel que soit le nombre de comptes.
  const economy = await backupEconomy();
  if (owners.length > maxUsers) return { skipped: owners.length };
  const users = await col.users().find({ _id: { $in: owners } }, { projection: { username: 1, displayName: 1 } }).toArray();

  const result = { users: 0, cards: 0, copies: 0, files: [] };
  for (const user of users) {
    const saved = await backupUser(user, reason);
    if (!saved) continue;
    result.users += 1;
    result.cards += saved.cards;
    result.copies += saved.copies;
    result.files.push(saved.file);
  }
  if (economy) result.files.push(economy);
  return result.files.length ? result : null;
}

/** Sauvegarde au démarrage, sauf si une récente existe déjà. Ne jette jamais. */
export async function autoBackup() {
  try {
    const all = await listBackups();
    const last = all.sort((a, b) => a.mtime - b.mtime)[all.length - 1];
    if (last && Date.now() - last.mtime.getTime() < MIN_INTERVAL_MS) return null;
    const res = await backupNow({ reason: 'automatique au démarrage', maxUsers: AUTO_MAX_USERS });
    if (res?.skipped) {
      console.warn(`⚠ ${res.skipped} collections : sauvegarde automatique par compte désactivée, planifiez « npm run backup -- --full ».`);
      return null;
    }
    return res;
  } catch {
    return null;
  }
}

/** Toute la base, collection par collection, en EJSON (types Mongo conservés). */
export async function fullDump() {
  const { BSON } = await import('mongodb');
  const { getDb } = await import('../server/src/db.js');
  const db = getDb();
  const out = { database: db.databaseName, exportedAt: new Date().toISOString(), collections: {} };
  for (const { name } of await db.listCollections({}, { nameOnly: true }).toArray()) {
    out.collections[name] = {
      indexes: await db.collection(name).indexes(),
      documents: await db.collection(name).find({}).toArray(),
    };
  }
  await mkdir(rawDir(), { recursive: true });
  const file = path.join(rawDir(), `${db.databaseName}-full-${stampNow()}.ejson`);
  await writeFile(file, BSON.EJSON.stringify(out, { relaxed: false }));
  const counts = Object.fromEntries(Object.entries(out.collections).map(([k, v]) => [k, v.documents.length]));
  return { file, counts };
}

/** Recharge une sauvegarde sur un compte. `replace` repart d'une collection vide. */
export async function restore(file, { username, replace = false } = {}) {
  const { importCollectionPayload } = await import('../server/src/collection-io.js');
  const { col } = await import('../server/src/db.js');
  const payload = JSON.parse(await readFile(file, 'utf8'));
  const name = username ?? payload.owner?.username;
  if (!name) throw new Error('Précisez le compte : --user <identifiant>');
  const user = await col.users().findOne({ username: String(name).toLowerCase() });
  if (!user) throw new Error(`Compte « ${name} » introuvable`);
  return importCollectionPayload(payload, { user, mode: replace ? 'replace' : 'merge' });
}

/* ------------------------------------------------------------- ligne de commande */

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const option = (flag) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : undefined;
  };
  try { process.loadEnvFile(path.join(ROOT, '.env')); } catch { /* optionnel */ }
  const { connect, close } = await import('../server/src/db.js');
  await connect();

  try {
    if (args.includes('--list')) {
      const all = await listBackups();
      const where = path.relative(ROOT, backupDir());
      if (!all.length) console.log(`Aucune sauvegarde dans ${where}/`);
      else console.log(`Sauvegardes de la base « ${process.env.MONGO_DB || REAL_DB} », dans ${where}/ :`);
      for (const b of all) {
        console.log(`${b.name}  ${(b.size / 1024).toFixed(0)} Ko  ${b.mtime.toLocaleString('fr-FR')}`);
      }
    } else if (args[0] === '--restore') {
      const target = args[1];
      if (!target) throw new Error('Indiquez le fichier : npm run restore -- backups/collection-….json --user <identifiant>');
      const file = path.isAbsolute(target) ? target : path.join(ROOT, target);
      const res = await restore(file, { username: option('--user'), replace: args.includes('--replace') });
      console.log(`✔ ${res.added} carte(s), ${res.copies} exemplaire(s) rechargés`
        + (res.unknown.length ? ` — ${res.unknown.length} référence(s) inconnue(s)` : ''));
    } else if (args.includes('--full')) {
      const res = await fullDump();
      const summary = Object.entries(res.counts).map(([k, n]) => `${k} ${n}`).join(', ');
      console.log(`✔ Base entière → ${path.relative(ROOT, res.file)}\n  ${summary}`);
    } else {
      const res = await backupNow({ reason: 'manuelle' });
      if (!res) console.log('Aucune collection à sauvegarder.');
      else {
        console.log(`✔ ${res.users} compte(s), ${res.cards} carte(s), ${res.copies} exemplaire(s)`);
        for (const f of res.files) console.log(`  → ${path.relative(ROOT, f)}`);
      }
    }
  } finally {
    await close();
  }
}
