/** Mes cartes : recherche, commutateurs, tri. */
import { $, $$, K, esc, eur, icon, norm, pad, plural } from '../outils.js';
import { DEFAULT_F, FAVS, FAV_MAIN, cards, src, state, totals } from '../donnees.js';
import { head, topbar } from '../tete.js';
import { cur, setParam } from '../adresse.js';

export const SORTS = [['number', 'Numéro', 'asc'], ['value', 'Valeur', 'desc'], ['qty', 'Quantité', 'desc'], ['date', 'Date', 'desc']];
// Un objectif poursuivi demande aussi des tirages : on ne cherche plus des « manquantes ».
const etats = () => [['all', 'Toutes'], ['owned', 'Possédées'], ['missing', KB.objectifs.actif().cle ? 'À trouver' : 'Manquantes'], ['dup', 'En double']];
function matchQ(c, q) {
  const m = q.match(/^0*(\d+)\s*(\/\s*[A-Za-z0-9]*)?$/);
  if (m) {
    const n = parseInt(m[1], 10);
    return m[2] ? c.index === n : c.index === n || String(c.index).startsWith(String(n));
  }
  return norm(c.name).includes(norm(q));
}
const dateKey = (c) => (c.qty ? Number(c.lastAt.replace(/-/g, '')) * 1000 + c.seq : 0);
function filtered() {
  const f = state.f;
  const q = f.q.trim();
  let list = cards;
  if (f.state === 'owned') list = list.filter((c) => c.qty > 0);
  else if (f.state === 'missing') list = list.filter((c) => KB.objectifs.aTrouver(c));
  else if (f.state === 'dup') list = list.filter((c) => c.qty > 1);
  if (f.favs.length) list = list.filter((c) => c.favorites.some((id) => f.favs.includes(id)));
  if (q) list = list.filter((c) => matchQ(c, q));
  const key = { number: (c) => c.index, value: (c) => c.price, qty: (c) => c.qty, date: dateKey }[f.sort];
  const d = f.dir === 'asc' ? 1 : -1;
  return list.slice().sort((a, b) => (key(a) - key(b)) * d || a.index - b.index);
}
function stateCount(k) {
  const t = totals();
  return { all: t.catalogue, owned: t.distinct, missing: cards.filter((c) => KB.objectifs.aTrouver(c)).length, dup: t.dupCards }[k];
}
function cmdHTML() {
  const f = state.f;
  const si = SORTS.findIndex((s) => s[0] === f.sort);
  return `<div class="cmd-in">
    <div class="hazard" aria-hidden="true"></div>
    <div class="cmd-sec">
      <h3 class="cmd-h">État <b>un seul à la fois</b></h3>
      <div class="brk-row" role="radiogroup" aria-label="État des cartes">
        ${etats().map(([k, l]) => `<button class="mbrk" type="button" role="radio" aria-checked="${f.state === k}" data-act="f-state" data-v="${k}">
          <span class="mbrk-slot" aria-hidden="true"><span class="mbrk-lever"></span></span><span class="mbrk-l">${l}</span><span class="mbrk-n">${stateCount(k)}</span></button>`).join('')}
      </div>
    </div>
    <div class="cmd-sec">
      <h3 class="cmd-h">Tri <b>commutateur à curseur</b></h3>
      <div class="sortrow">
        <div class="slide" role="radiogroup" aria-label="Trier par" style="--i:${si}">
          <span class="slide-knob" aria-hidden="true"></span>
          ${SORTS.map(([k, l]) => `<button type="button" role="radio" aria-checked="${f.sort === k}" data-act="f-sort" data-v="${k}">${l}</button>`).join('')}
        </div>
        <button class="dir" type="button" data-act="f-dir" aria-label="Sens du tri : ${f.dir === 'asc' ? 'croissant' : 'décroissant'}">${icon(f.dir === 'asc' ? 'i-sort-asc' : 'i-sort-desc')}</button>
      </div>
    </div>
    <div class="cmd-sec">
      <h3 class="cmd-h">Listes de favoris <b>interrupteurs DIP</b></h3>
      <div class="dip">
        ${FAVS.map((fv, i) => {
          const n = cards.filter((c) => c.favorites.includes(fv.id)).length;
          return `<button class="dip-sw" type="button" role="switch" aria-checked="${f.favs.includes(fv.id)}" data-act="f-fav" data-v="${fv.id}" aria-label="${esc(fv.name)}, ${n} ${plural(n, 'carte', 'cartes')}">
            <span class="dip-house" aria-hidden="true">${i === 0 ? '<em>ON</em>' : ''}<span class="dip-slot"><span class="dip-knob"></span></span><span class="dip-n">${i + 1}</span></span>
            <span class="dip-l" aria-hidden="true"><span class="dip-name"><i style="--k:${fv.color}"></i>${esc(fv.name)}</span><b>${n} ${plural(n, 'carte', 'cartes')}</b></span></button>`;
        }).join('')}
      </div>
    </div>
    <div class="cmd-foot">
      <button class="btn-ghost" type="button" data-act="f-reset">Tout remettre à zéro</button>
      <button class="btn-ghost" type="button" data-act="filters-close">Refermer</button>
    </div>
  </div>`;
}
function activeCount() {
  const f = state.f;
  return (f.state !== 'all' ? 1 : 0) + f.favs.length + (f.sort !== 'number' || f.dir !== 'asc' ? 1 : 0);
}
function tileHTML(c) {
  const inner = c.qty > 0
    ? `<span class="cell on"><img src="${src(c)}" alt="" width="444" height="620" loading="lazy" decoding="async"></span>`
    : `<span class="cell off"><span class="led"></span><span class="num">${pad(c.index)}</span><span class="nm">${esc(c.name)}</span></span>`;
  // Parmi les cartes à trouver, une carte déjà possédée dit le tirage qu'on lui cherche.
  const m = state.f.state === 'missing' ? KB.objectifs.manque(c) : [];
  return `<a class="tile" href="#/carte/${c.index}" aria-label="${esc(c.name)}, n° ${c.number}, ${c.qty > 0 ? c.qty + ' ' + plural(c.qty, 'exemplaire', 'exemplaires') : 'manquante'}${m.length ? `, il manque : ${esc(m.join(', '))}` : ''}">${inner}
    <span class="tile-f" aria-hidden="true"><span>${pad(c.index)}</span>${state.f.sort === 'value' ? `<span class="eur">${eur(c.price)}</span>` : m.length ? `<b>+ ${m.length > 1 ? m.length : esc(m[0])}</b>` : c.qty > 0 ? `<b>×${c.qty}</b>` : '<span class="zero">manque</span>'}</span></a>`;
}
export function renderGrid() {
  const g = $('#grid');
  if (!g) return;
  const list = filtered();
  g.innerHTML = list.length ? list.map(tileHTML).join('') : '<p class="empty-grid">Aucune carte sur ce circuit.<br>Changez un interrupteur ou la recherche.</p>';
  const sort = SORTS.find((s) => s[0] === state.f.sort)[1].toLowerCase();
  $('#result').innerHTML = `<span><b>${list.length}</b> ${plural(list.length, 'carte', 'cartes')}</span><span>tri : ${sort} ${state.f.dir === 'asc' ? '↑' : '↓'}</span>`;
  const cnt = $('#cmd-btn .cnt');
  if (cnt) cnt.textContent = activeCount() || '';
}
export function syncCmd() {
  const f = state.f;
  $$('[data-act="f-state"]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === f.state)));
  $$('[data-act="f-sort"]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === f.sort)));
  const slide = $('.slide');
  if (slide) slide.style.setProperty('--i', SORTS.findIndex((s) => s[0] === f.sort));
  const dir = $('[data-act="f-dir"]');
  if (dir) { dir.innerHTML = icon(f.dir === 'asc' ? 'i-sort-asc' : 'i-sort-desc'); dir.setAttribute('aria-label', 'Sens du tri : ' + (f.dir === 'asc' ? 'croissant' : 'décroissant')); }
  $$('[data-act="f-fav"]').forEach((b) => b.setAttribute('aria-checked', String(f.favs.includes(b.dataset.v))));
  renderGrid();
}
export let cmdOpen = false;
export const oublierCommandes = () => { cmdOpen = false; };
export function setCmd(open, fromHash) {
  const cmd = $('#cmd'), btn = $('#cmd-btn');
  if (!cmd) return;
  cmdOpen = open;
  cmd.classList.toggle('open', open);
  btn.setAttribute('aria-expanded', String(open));
  if (!fromHash) setParam('filtres', open ? '1' : null);
}
export function vCartes() {
  const t = totals();
  return `${topbar()}
  <section class="screen">
    ${head('Q4', 'Mes cartes', `${t.catalogue} au catalogue · ${t.distinct} possédées`)}
    <div class="ctrl" id="ctrl">
      <div class="searchrow">
        <label class="search">${icon('i-search')}<span class="sr">Rechercher une carte</span>
          <input id="q" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Nom ou ${esc(K.exemple)}" value="${esc(state.f.q)}">
          <button class="clear-q" type="button" data-act="q-clear" aria-label="Effacer la recherche"${state.f.q ? '' : ' hidden'}>${icon('i-close', 'ic-s')}</button>
        </label>
        <button class="cmd-btn" id="cmd-btn" type="button" aria-expanded="false" aria-controls="cmd">${icon('i-dip')}Filtres<span class="cnt"></span></button>
      </div>
      <div class="cmd" id="cmd"><div class="cmd-clip">${cmdHTML()}</div></div>
      <p class="result" id="result" aria-live="polite"></p>
      <button class="histo" type="button" data-kb="historique" aria-haspopup="dialog">${icon('i-clock')}Historique : ajouts, échanges, ventes</button>
    </div>
    <div class="grid" id="grid"></div>
  </section>`;
}
export function bindCartes() {
  const q = $('#q');
  q.addEventListener('input', () => {
    state.f.q = q.value;
    $('.clear-q').hidden = !q.value;
    renderGrid();
  });
  $('#cmd-btn').addEventListener('click', () => setCmd(!cmdOpen));
  renderGrid();
}
export function applyPreset(p) {
  const f = DEFAULT_F();
  if (p === 'owned') f.state = 'owned';
  else if (p === 'missing') f.state = 'missing';
  else if (p === 'dup') { f.state = 'dup'; f.sort = 'qty'; f.dir = 'desc'; }
  else if (p === 'value') { f.state = 'owned'; f.sort = 'value'; f.dir = 'desc'; }
  else if (p === 'fav') f.favs = [FAV_MAIN.id];
  state.f = f;
  if (cur.name === 'cartes') { const q = $('#q'); if (q) q.value = ''; syncCmd(); }
}
