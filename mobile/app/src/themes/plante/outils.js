/** Le noyau sous la main, la page, les nombres et les dates. */
export const K = window.KIBOTOS;

export function lire(cle, defaut) {
  try { const v = localStorage.getItem(cle); return v === null ? defaut : JSON.parse(v); } catch (e) { return defaut; }
}
export function ecrire(cle, v) { try { localStorage.setItem(cle, JSON.stringify(v)); } catch (e) { /* file:// sans stockage */ } }

const nfEur = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nfEnt = new Intl.NumberFormat('fr-FR');
export function eur(n) { return nfEur.format(n) + ' €'; }
export function ent(n) { return nfEnt.format(n); }
export function p3(i) { return String(i).padStart(3, '0'); }
export function plat(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
export function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
export function dateFr(iso, long) {
  if (!iso) return '—';
  return new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: long ? 'long' : 'short', year: 'numeric' });
}
export function src(c) { return K.imageBase + c.image; }
export function ico(id, cls) { return '<svg class="ico ' + (cls || '') + '" aria-hidden="true" focusable="false"><use href="#' + id + '"/></svg>'; }
export function pluriel(n, un, plus) { return n + ' ' + (n > 1 ? plus : un); }
export function $(sel, ctx) { return (ctx || document).querySelector(sel); }
export function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
export function creer(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
export function reduit() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
