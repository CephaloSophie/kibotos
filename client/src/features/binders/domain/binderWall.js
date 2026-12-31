/*
 * Tous les classeurs d'un coup, comme on les retrouve chez soi : rangés là où
 * ils sont posés, par lettre, ou par avancement. `entry` : { title, place,
 * owned, total, value, opened }.
 *
 * Ce fichier ne dépend de rien : `mobile/app/tools/regles.mjs` le recopie dans
 * l'application mobile.
 */
export const WALL_ORDERS = [
  { key: 'place', label: 'Par emplacement' },
  { key: 'name', label: 'De A à Z' },
  { key: 'progress', label: 'Par avancement' },
  { key: 'value', label: 'Par valeur' },
];

export const NO_PLACE = 'Sans emplacement';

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
export function binderWall(entries, order) {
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
