/** Le noyau sous la main, la page, les nombres et les dates. */
export const K = window.KIBOTOS;
const IMG = K.imageBase;
export const TODAY = K.today;
export const AN = TODAY.slice(0, 4);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
export const calm = () => motion.matches;

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
export const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
export const pad = (n, w = 3) => String(n).padStart(w, '0');
const grp = (s) => s.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
export const num = (n) => grp(String(Math.round(n)));
export const eur = (n) => { const [a, b] = n.toFixed(2).split('.'); return `${grp(a)},${b}\u00a0€`; };
export const plural = (n, one, many) => `${num(n)}\u00a0${n > 1 ? many : one}`;
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export const jour = (d) => { if (!d) return '—'; const [, m, j] = d.split('-'); return `${+j}\u00a0${MOIS[+m - 1]}`; };
export const fold = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const icon = (id, cls = '') => `<svg class="ic ${cls}" aria-hidden="true" focusable="false"><use href="#${id}"/></svg>`;
export const pic = (c, { cls = '', lazy = false, alt = '' } = {}) =>
  `<img class="${cls}" src="${IMG}${c.image}" alt="${esc(alt)}" width="63" height="88" decoding="async" draggable="false"${lazy ? ' loading="lazy"' : ''}>`;
