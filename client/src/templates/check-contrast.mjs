#!/usr/bin/env node
/**
 * Vérifie les contrastes d'un modèle, à partir de son tokens.css.
 *
 *   node client/src/templates/check-contrast.mjs            tous les modèles
 *   node client/src/templates/check-contrast.mjs atelier    un seul
 *
 * Seuils (WCAG 2.1) : texte ≥ 4,5:1 ; bord de contrôle, anneau de focus,
 * indicateur d'état, pas de graphique ≥ 3:1. Les fonds translucides (teintes à
 * 12-14 %) sont composés sur la surface avant mesure, comme à l'écran.
 * Sort en erreur (code 1) au premier couple sous son seuil.
 *
 * Script de développement : jamais importé par l'application.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

/* ---------------------------------------------------------------- couleur */

function parseColor(text) {
  const t = text.trim();
  let m = t.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (m) {
    const h = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1];
    return { rgb: [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), a: 1 };
  }
  m = t.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[/,]\s*([\d.]+%?))?\s*\)$/i);
  if (m) {
    const a = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return { rgb: [m[1], m[2], m[3]].map((v) => Number(v) / 255), a };
  }
  return null;
}

const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const luminance = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const over = (top, bottom) => top.rgb.map((v, i) => v * top.a + bottom[i] * (1 - top.a));
/* Clarté perçue (OKLab L) : sert à vérifier le sens de l'échelle des graphiques. */
const oklabL = ([r, g, b]) => {
  const [R, G, B] = [r, g, b].map(lin);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
};

/* ------------------------------------------------------------ lecture CSS */

function readBlocks(id) {
  const css = readFileSync(join(here, id, 'tokens.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const collect = (selector) => {
    const vars = {};
    for (const rule of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const selectors = rule[1].split(',').map((s) => s.trim());
      if (!selectors.includes(selector)) continue;
      for (const d of rule[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) vars[d[1]] = d[2].trim();
    }
    return vars;
  };
  const light = collect(`[data-template="${id}"]`);
  if (!Object.keys(light).length) throw new Error(`${id}/tokens.css : aucun bloc [data-template="${id}"]`);
  return { light, dark: { ...light, ...collect(`[data-template="${id}"].dark`) } };
}

function resolver(vars) {
  const raw = (name, depth = 0) => {
    const v = vars[name];
    if (v === undefined) throw new Error(`variable manquante : ${name}`);
    const ref = v.match(/^var\((--[\w-]+)\)$/);
    return ref && depth < 8 ? raw(ref[1], depth + 1) : v;
  };
  const color = (name) => {
    const c = parseColor(raw(name));
    if (!c) throw new Error(`${name} n'est pas une couleur lisible : ${raw(name)}`);
    return c;
  };
  /* Couleurs franches d'une valeur composée (dégradé) : on mesure chaque arrêt. */
  const stops = (name) => (raw(name).match(/#[0-9a-f]{3,6}\b|rgba?\([^)]*\)/gi) ?? []).map(parseColor).filter(Boolean);
  return { color, stops, raw };
}

/* ---------------------------------------------------------------- mesures */

function measure(vars, theme) {
  const { color, stops } = resolver(vars);
  const rows = [];
  const surface = (s) => color(s).rgb;
  const add = (label, fg, bg, min) => rows.push({ theme, label, value: ratio(fg, bg), min });

  const S = ['--surface-0', '--surface-1', '--surface-2', '--surface-3'];
  const short = (s) => s.replace('--surface-', 's');

  for (const t of ['--text-1', '--text-2', '--text-3']) {
    for (const s of S) add(`${t} sur ${short(s)}`, color(t).rgb, surface(s), 4.5);
  }
  for (const c of ['--c-accent', '--c-aqua', '--c-mint', '--c-rose', '--c-violet']) {
    for (const s of S.slice(0, 3)) add(`${c} sur ${short(s)}`, color(c).rgb, surface(s), 4.5);
  }

  const s1 = surface('--surface-1');
  const tint = (name, alpha) => ({ rgb: color(name).rgb, a: alpha });
  add('--c-accent sur volt-400 12 % (navigation active)', color('--c-accent').rgb, over(tint('--color-volt-400', 0.12), s1), 4.5);
  add('--c-accent sur volt-400 15 % (puce active)', color('--c-accent').rgb, over(tint('--color-volt-400', 0.15), s1), 4.5);
  add('--c-aqua sur aqua-500 14 % (badge)', color('--c-aqua').rgb, over(tint('--color-aqua-500', 0.14), s1), 4.5);
  add('--c-mint sur mint-500 14 % (badge)', color('--c-mint').rgb, over(tint('--color-mint-500', 0.14), s1), 4.5);
  add('--c-rose sur rose-500 14 % (badge)', color('--c-rose').rgb, over(tint('--color-rose-500', 0.14), s1), 4.5);
  add('--c-violet sur violet-500 14 % (badge)', color('--c-violet').rgb, over(tint('--color-violet-500', 0.14), s1), 4.5);
  add('--tpl-selected-fg sur --tpl-selected-bg', color('--tpl-selected-fg').rgb, over(color('--tpl-selected-bg'), s1), 4.5);

  for (const stop of stops('--tpl-primary-bg')) {
    add('--tpl-primary-fg sur --tpl-primary-bg', color('--tpl-primary-fg').rgb, stop.rgb, 4.5);
  }
  for (const v of ['--color-volt-300', '--color-volt-500', '--color-volt-600']) {
    add(`ink-950 sur ${v.replace('--color-', '')} (classe grad-volt)`, color('--color-ink-950').rgb, color(v).rgb, 4.5);
  }
  add('ink-950 sur volt-400 (pastille ×N)', color('--color-ink-950').rgb, color('--color-volt-400').rgb, 4.5);
  add('blanc sur mint-500 (pastille possédée)', [1, 1, 1], color('--color-mint-500').rgb, 4.5);
  add('blanc sur aqua-500 (compteur de filtres)', [1, 1, 1], color('--color-aqua-500').rgb, 4.5);
  for (const stop of stops('--tpl-text-gradient')) {
    add('--tpl-text-gradient sur s0 (titre, grand corps)', stop.rgb, surface('--surface-0'), 3);
  }

  for (const s of S.slice(0, 3)) add(`--line-strong sur ${short(s)} (bord de contrôle)`, color('--line-strong').rgb, surface(s), 3);
  for (const s of S.slice(0, 3)) add(`--accent sur ${short(s)} (anneau de focus)`, color('--accent').rgb, surface(s), 3);
  for (const s of S.slice(1, 3)) add(`--tpl-selected-border sur ${short(s)}`, color('--tpl-selected-border').rgb, surface(s), 3);
  add('--text-3 sur s1 (bouton de bascule éteint)', color('--text-3').rgb, s1, 3);

  const viz = [1, 2, 3, 4, 5].map((i) => color(`--viz-${i}`).rgb);
  viz.forEach((v, i) => add(`--viz-${i + 1} sur s1`, v, s1, 3));
  viz.forEach((v, i) => add(`--viz-${i + 1} sur --viz-track`, v, color('--viz-track').rgb, 3));

  /* Sur fond clair « plus » = plus foncé ; sur fond sombre « plus » = plus clair. */
  const L = viz.map(oklabL);
  const rising = L.every((l, i) => i === 0 || l > L[i - 1]);
  const falling = L.every((l, i) => i === 0 || l < L[i - 1]);
  const okOrder = theme === 'clair' ? falling : rising;
  return { rows, viz: { ok: okOrder, L } };
}

/* ------------------------------------------------------------------ sortie */

const wanted = process.argv[2];
const ids = wanted ? [wanted] : readdirSync(here).filter((d) => {
  try { return statSync(join(here, d, 'tokens.css')).isFile(); } catch { return false; }
});

let failures = 0;
for (const id of ids) {
  const { light, dark } = readBlocks(id);
  console.log(`\n${id}`);
  for (const [theme, vars] of [['clair', light], ['sombre', dark]]) {
    const { rows, viz } = measure(vars, theme);
    console.log(`  — thème ${theme}`);
    for (const r of rows) {
      const ok = r.value >= r.min;
      if (!ok) failures += 1;
      console.log(`  ${ok ? '   ' : 'KO '} ${r.value.toFixed(2).padStart(6)} ≥ ${r.min}   ${r.label}`);
    }
    if (!viz.ok) failures += 1;
    console.log(`  ${viz.ok ? '   ' : 'KO '} échelle --viz-1→5, clarté ${viz.L.map((l) => l.toFixed(2)).join(' → ')} `
      + `(${theme === 'clair' ? 'doit descendre' : 'doit monter'})`);
  }
}

console.log(failures ? `\n${failures} couple(s) sous le seuil.` : '\nTous les couples tiennent leur seuil.');
process.exit(failures ? 1 : 0);
