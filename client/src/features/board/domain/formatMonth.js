const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

export function formatMonth(iso) {
  const [y, m] = String(iso).split('-');
  const i = Number(m) - 1;
  return `${MONTHS[i] ?? m} ${String(y).slice(2)}`;
}
