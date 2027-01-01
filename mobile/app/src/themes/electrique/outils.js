/** Le noyau sous la main, la page, les nombres et les dates. */
export const K = window.KIBOTOS;

export const $ = (s, r) => (r || document).querySelector(s);
export const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = new Intl.NumberFormat('fr-FR');
export const nf2 = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const eur = (n) => nf2.format(n) + ' €';
export const int = (n) => nf.format(n);
export const pad = (n, w) => String(n).padStart(w || 3, '0');
export const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const plural = (n, one, many) => (n > 1 ? many : one);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
export const motion = () => !reduced.matches;
export const TODAY = K.generatedAt;
export const shortDate = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
export const icon = (id, cls) => `<svg class="ic${cls ? ' ' + cls : ''}" aria-hidden="true"><use href="#${id}"/></svg>`;
