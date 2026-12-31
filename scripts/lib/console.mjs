/** Ce que les commandes écrivent à l'écran, partout pareil. */
const line = (color, sign, write = console.log) => (message) => write(`\x1b[${color}m${sign}\x1b[0m ${message}`);

export const log = line(36, '›');
export const ok = line(32, '✔');
export const warn = line(33, '!');
export const fail = line(31, '✖', console.error);

/** S'arrête avec un message ; `details` s'écrit en retrait. */
export function abort(message, ...details) {
  fail(message);
  for (const detail of details) console.error(`  ${detail}`);
  process.exit(1);
}
