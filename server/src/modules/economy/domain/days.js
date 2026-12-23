/** Fuseau de l'économie : « un jour » est le jour civil de Paris, calculé par le serveur seul. */
export const ECONOMY_TIMEZONE = 'Europe/Paris';

const format = new Intl.DateTimeFormat('en-CA', {
  timeZone: ECONOMY_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit',
});

/** « 2026-12-22 » */
export const dayOf = (date = new Date()) => format.format(date);

/** Décale un jour civil, sans passer par une heure locale (changements d'heure). */
export function shiftDay(day, delta) {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}
