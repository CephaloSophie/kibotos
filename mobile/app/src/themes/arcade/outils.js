/** Le noyau sous la main, la page, les nombres et les dates. */
export const K = window.KIBOTOS;
const RM = window.matchMedia('(prefers-reduced-motion: reduce)');
export const reduced = function () { return RM.matches; };
export const $ = function (s, r) { return (r || document).querySelector(s); };
export const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

const NF2 = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const NF0 = new Intl.NumberFormat('fr-FR');
export const eur = function (v) { return NF2.format(v) + ' €'; };
export const pad = function (n, w) { return String(n).padStart(w || 3, '0'); };
export const esc = function (s) {
  return String(s).replace(/[&<>"']/g, function (ch) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
  });
};
// Le « 5 » de Pixelify se lit « S » : tout chiffre passe en VT323, même au fil d'une phrase.
// Une entité échappée (&#39;) porte des chiffres qui n'en sont pas : on la laisse passer.
export const nums = function (s) {
  return String(s).replace(/&#\d+;|\d+(?:[ \u00a0\u202f,]\d+)*/g, function (m) { return m[0] === '&' ? m : '<span class="n">' + m + '</span>'; });
};
export const fold = function (s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'").toLowerCase(); };
export const src = function (c) { return K.imageBase + c.image; };
export const dateFr = function (d) { return d ? d.split('-').reverse().join('/') : '—'; };
export const plural = function (n, one, many) { return NF0.format(n) + ' ' + (n > 1 ? many : one); };
/** Buter sur un bord : la page, ou le rayon de cartouches, sursaute. */
export function cogner(el, delta) {
  if (!el || reduced()) return;
  el.classList.remove('bump-l', 'bump-r');
  void el.offsetWidth;
  el.classList.add(delta > 0 ? 'bump-r' : 'bump-l');
}
