/** L'en-tête de chaque écran. */
import { esc } from './outils.js';
import { pct } from './donnees.js';

const WORDMARK = 'KIB<svg class="wm-o" viewBox="0 0 100 100" aria-hidden="true"><path class="ring" d="M30.4 26.8A35 35 0 1 0 69.6 26.8"/><path class="bar" d="M50 4V50"/></svg>TOS';

export function topbar() {
  const o = KB.objectifs.actif();
  const lit = Math.round(o.pct / 10);
  let cells = '';
  for (let i = 0; i < 10; i++) cells += `<i class="${i < lit ? 'on' : ''}"></i>`;
  return `<header class="top">
    <a class="brand" href="#/accueil" aria-label="Kibôtos, tableau de bord">${WORDMARK}</a>
    <div class="pill" role="img" aria-label="${esc(o.nom)} : ${pct(o)} %"><span class="pill-cells">${cells}</span><b>${pct(o)} %</b></div>
  </header>`;
}
export const head = (q, title, sub) => `<div class="head">
    <div class="head-row"><span class="q">${q}</span><span class="mono sub">${sub}</span></div>
    <h1>${title}</h1>
    <div class="trace" aria-hidden="true"><i></i></div>
  </div>`;

export const lcd = (v, unit) => `<span class="lcd"><span class="digits"><span class="ghost" aria-hidden="true">${v.replace(/\d/g, '8')}</span><span class="val">${v}</span></span>${unit ? `<span class="unit">\u00a0${unit}</span>` : ''}</span>`;
