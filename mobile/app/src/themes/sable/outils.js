/** Le noyau sous la main, la page, les nombres et les dates. */
export const K = window.KIBOTOS;

export const $ = function (s, r) { return (r || document).querySelector(s); };
export const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
export const eur = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
export const ent = new Intl.NumberFormat('fr-FR');
export const reduit = window.matchMedia('(prefers-reduced-motion: reduce)');
export const ROMAINS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
export function ic(id, cls) { return '<svg class="ic ' + (cls || '') + '" aria-hidden="true" focusable="false"><use href="#i-' + id + '"/></svg>'; }
export function src(c) { return K.imageBase + c.image; }
export function n3(c) { return String(c.index).padStart(3, '0'); }
export function norm(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
export function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
export function mod(a, n) { return ((a % n) + n) % n; }
export function dateCourte(iso) { if (!iso) return '—'; const p = iso.split('-').map(Number); return p[2] + ' ' + MOIS[p[1] - 1] + ' ' + p[0]; }
export function aujourdhui() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
export function pluriel(n, un, plusieurs) { return ent.format(n) + ' ' + (n > 1 ? plusieurs : un); }
export function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
export function easeInOut(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
