const eur = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });

const eurCompact = new Intl.NumberFormat('fr-FR', {
  style: 'currency', currency: 'EUR', maximumFractionDigits: 0,
});

const num = new Intl.NumberFormat('fr-FR');

export const money = (v) => (v === null || v === undefined ? '—' : eur.format(v));

export const moneyShort = (v) => {
  if (v === null || v === undefined) return '—';
  return Math.abs(v) >= 100 ? eurCompact.format(v) : eur.format(v);
};

export const count = (v) => num.format(v ?? 0);

/** La marque du pluriel : « 1 carte », « 2 cartes ». */
export const plural = (n, mark = 's') => (n > 1 ? mark : '');

/** Un nombre et son nom accordé : « 3 classeurs ». */
export const counted = (n, one, many = `${one}s`) => `${count(n)} ${n > 1 ? many : one}`;
