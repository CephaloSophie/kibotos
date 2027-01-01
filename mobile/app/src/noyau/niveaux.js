/** Le classeur n d'une série : ses réglages, sa couverture, son avancement. */
import { BINDER_THEMES, COVER_GRAIN, autoThemeKey } from './couvertures.js';

/* Classeurs : un par série, ou un par niveau.
   Mêmes règles que client/src/binderThemes.js : le classeur 1 porte la
   couleur de la série ; un classeur sans couverture choisie prend une
   couleur cinq crans plus loin que la série, parmi les douze d'origine. */
export const BOOSTER_MAX = 50;
export const MAX_NIVEAUX = 20;
/** Une couverture de la liste, ou une couleur libre relevée sur le vrai classeur (« #c0392b »). */
export function couvertureParCle(cle) {
  if (cle && cle[0] === '#') return window.KBRegles && window.KBRegles.isFreeColor(cle) ? window.KBRegles.freeCover(cle) : null;
  return BINDER_THEMES.find(function (t) { return t.key === cle; }) || null;
}
/** Le classeur n d'une série : le sien, sinon semblable au premier (binderAtLevel, côté serveur). */
export function binderAuNiveau(s, n) {
  const sien = n > 1 ? (s.binders || {})[n] : null;
  const b = Object.assign({ rows: 3, cols: 3, transparent: false }, sien || s.binder);
  if (n > 1) { delete b.printings; if (!sien) delete b.place; }
  return b;
}
export function couvertureDe(s, n) {
  const base = s.theme || autoThemeKey(s);
  if (n <= 1) return base;
  const c = (s.covers || {})[n];
  if (c && c.theme && couvertureParCle(c.theme)) return c.theme;
  let i = -1;
  for (let k = 0; k < 12; k += 1) if (BINDER_THEMES[k].key === base) i = k;
  return BINDER_THEMES[(Math.max(0, i) + (n - 1) * 5) % 12].key;
}
export function titreDe(s, n) {
  const c = (s.covers || {})[n] || {};
  const labels = s.runLabels || {};
  return c.title || labels[n] || (n === 1 ? s.alias : null) || s.name;
}
/** Le fond complet d'une couverture : grain, matière, dégradé. */
export function fondCouverture(t) {
  return [COVER_GRAIN, t.texture, 'linear-gradient(150deg,' + t.from + ',' + t.to + ')'].filter(Boolean).join(',');
}
export function niveauDe(s, n) {
  const l = (s.levels || []).find(function (x) { return x.level === n; });
  return l || { owned: 0, valueEur: 0 };
}
/** Où en est le classeur n d'une série, pour l'objectif poursuivi (ou la série entière). */
export function avancement(s, n) {
  const but = s.but && (s.buts || []).find(function (g) { return g.key === s.but; });
  if (!but) return { owned: niveauDe(s, n).owned, total: s.total, but: null };
  const l = (but.levels || []).find(function (x) { return x.level === n; });
  return { owned: l ? l.owned : 0, total: l ? l.total : n > 1 ? but.cards : but.total, but: but };
}
