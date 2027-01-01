/** Le noyau sous la main, la page, les nombres et les dates. */
export const K = window.KIBOTOS;
export const $ = function (s, r) { return (r || document).querySelector(s); };
export const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
export const mvtReduit = window.matchMedia('(prefers-reduced-motion: reduce)');
export const AUJOURDHUI = K.today;
export function lireBool(cle, defaut) { try { const v = localStorage.getItem(cle); return v === null ? defaut : v === '1'; } catch (e) { return defaut; } }
export function ecrireBool(cle, v) { try { localStorage.setItem(cle, v ? '1' : '0'); } catch (e) { /* rien */ } }

const fmtNb = new Intl.NumberFormat('fr-FR');
const fmtEur = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export function eur(n) { return fmtEur.format(n) + ' €'; }
export function nb(n) { return fmtNb.format(n); }
export function pad3(i) { return String(i).padStart(3, '0'); }
export function src(c) { return K.imageBase + c.image; }
export function esc(s) { return String(s).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }); }
export function dateFr(iso) { return iso ? new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : '—'; }
export function dateCourte(iso) { return iso ? new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '—'; }
export function pluriel(n, un, plusieurs) { return n + ' ' + (n > 1 ? plusieurs : un); }
export function sansAccent(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
export function ico(id, cls) { return '<svg class="ico' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#' + id + '"/></svg>'; }
export function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
