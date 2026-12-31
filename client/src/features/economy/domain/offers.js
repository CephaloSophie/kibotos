import { count, counted } from '../../../shared/format/numbers.js';

export const day = (date) => new Date(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });

export const capacity = (n) => (n === null || n === undefined ? 'sans limite de cartes' : `jusqu'à ${counted(n, 'carte', 'cartes')}`);

export function describe(content) {
  if (content.kind === 'BINDER') return `${count(content.quantity)} × ${content.name ?? 'classeur'} (${capacity(content.capacity)})`;
  if (content.kind === 'VIP_DAYS') return counted(content.quantity, 'jour VIP', 'jours VIP');
  if (content.kind === 'SCANS') return counted(content.quantity, 'scan', 'scans');
  return counted(content.quantity, 'diamant', 'diamants');
}

/** 32 chiffres hexadécimaux ; `crypto.randomUUID` manque sur une page en HTTP. */
export const newOperation = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
