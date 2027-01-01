/** Le noyau sous la main, la page, les nombres et les dates. */
export const K = window.KIBOTOS;
export const $ = function (s, r) { return (r || document).querySelector(s); };
export const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
export const reduit = function () { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; };

const nf2 = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf0 = new Intl.NumberFormat('fr-FR');
export function eur(n) { return nf2.format(n) + ' €'; }
export function int(n) { return nf0.format(n); }
export function pad3(n) { return String(n).padStart(3, '0'); }
export function pct(n) { return Math.floor(n) + ' %'; }
export function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
export function norm(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
export function ico(n, cls) { return '<svg class="ico ' + (cls || '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
export function src(c) { return K.imageBase + c.image; }
export function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
export function pluriel(n, un, plusieurs) { return n + ' ' + (n > 1 ? plusieurs : un); }
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
export function dateFr(iso, an) {
  if (!iso) return '—';
  const p = iso.split('-').map(Number);
  return p[2] + ' ' + MOIS[p[1] - 1] + (an ? ' ' + p[0] : '');
}
export function pastel(hex, k) {
  k = k == null ? 0.52 : k;
  const h = hex.replace('#', ''), base = [255, 250, 240];
  const c = [0, 2, 4].map(function (i, j) { return Math.round(parseInt(h.substr(i, 2), 16) * (1 - k) + base[j] * k); });
  return 'rgb(' + c.join(',') + ')';
}
export function hasard(i) { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); }
