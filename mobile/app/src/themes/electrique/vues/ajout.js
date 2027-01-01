/** Mettre des cartes sous tension : le lot. */
import { $, K, TODAY, esc, icon, norm, pad, plural } from '../outils.js';
import { S, THEMES, byIdx, cards, src, state } from '../donnees.js';
import { toast } from '../toast.js';

function suggest(q) {
  q = q.trim();
  if (!q) return [];
  const m = q.match(/^0*(\d+)\s*(\/\s*[A-Za-z0-9]*)?$/);
  if (m) {
    const n = parseInt(m[1], 10);
    const exact = byIdx.get(n);
    const out = exact ? [exact] : [];
    if (!m[2]) cards.forEach((c) => { if (c !== exact && String(c.index).startsWith(String(n)) && out.length < 6) out.push(c); });
    return out;
  }
  const nq = norm(q);
  const starts = [], has = [];
  cards.forEach((c) => {
    const nn = norm(c.name);
    if (nn.startsWith(nq)) starts.push(c);
    else if (nn.includes(nq)) has.push(c);
  });
  return starts.concat(has).slice(0, 6);
}
function renderSugg() {
  const ul = $('#sugg'), input = $('#add-in');
  if (!ul) return;
  const q = input.value.trim();
  state.sugg = suggest(q);
  if (!q) { ul.hidden = true; input.setAttribute('aria-expanded', 'false'); return; }
  if (state.sel >= state.sugg.length) state.sel = 0;
  ul.innerHTML = state.sugg.length
    ? state.sugg.map((c, k) => `<li id="sg-${c.index}" role="option" aria-selected="${k === state.sel}" data-i="${c.index}">
        <img src="${src(c)}" alt="" width="444" height="620" loading="lazy">
        <span><span class="sg-n">${esc(c.name)}</span><span class="sg-k">${c.number} · ${esc(c.rarity)}</span></span>
        <span class="sg-q">${c.qty ? '×' + c.qty : 'nouvelle'}</span></li>`).join('')
    : '<li role="option" aria-disabled="true" aria-selected="false"><span class="sg-none">Aucune carte ne répond à « ' + esc(q) + ' ».</span></li>';
  ul.hidden = false;
  input.setAttribute('aria-expanded', 'true');
  const act = state.sugg[state.sel];
  if (act) input.setAttribute('aria-activedescendant', 'sg-' + act.index); else input.removeAttribute('aria-activedescendant');
}
function lotHTML() {
  const L = state.lot;
  const charge = KB.booster.charge(L, 'n'), max = KB.booster.max();
  // Dix bornes au plus : au-delà, chacune vaut une part du booster.
  const nb = Math.min(10, max), allumees = charge ? Math.max(1, Math.round(charge / max * nb)) : 0;
  let strip = '';
  for (let k = 0; k < nb; k++) strip += `<i class="${k < allumees ? 'on' : ''}"></i>`;
  let body;
  if (!L.length) {
    let terms = '';
    for (let k = 0; k < 10; k++) terms += `<rect x="${178 + k * 12}" y="22" width="10" height="22" rx="1.5" fill="${k === 0 ? '#FFD60A' : '#1A2027'}" stroke="${k === 0 ? '#FFD60A' : '#3A4450'}"/><circle cx="${183 + k * 12}" cy="33" r="2.4" fill="${k === 0 ? '#6E5700' : '#3A4450'}"/>`;
    body = `<div class="lot-empty">
      <svg class="diag" viewBox="0 0 300 66" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <rect x="1" y="18" width="104" height="30" rx="4" fill="#071218" stroke="#66727F"/>
        <text x="11" y="38" font-family="JetBrains Mono, monospace" font-weight="800" font-size="14" fill="#FFD60A">›</text>
        <text x="26" y="38" font-family="JetBrains Mono, monospace" font-weight="600" font-size="13" fill="#D5F1FF">${esc(K.exemple)}</text>
        <path d="M105 33H138V12H158V33H172" fill="none" stroke="#C9803F" stroke-width="2"/>
        <circle cx="138" cy="33" r="3.2" fill="#C9803F"/><rect x="143" y="9" width="10" height="6" fill="#0A0E12" stroke="#C9803F" stroke-width="1.5"/>
        ${terms}
      </svg>
      <p>Saisissez <kbd>${esc(K.exemple)}</kbd>, <kbd>${esc(K.exempleIndex)}</kbd> ou un nom, puis Entrée\u00a0: la carte entre en tête du lot.</p>
      <p>${max} ${KB.booster.unite(max)} au plus par lot. Une carte saisie deux fois monte à ×2 et remonte en tête.</p>
    </div>`;
  } else {
    body = `<ol class="lot" aria-label="Lot en cours, la dernière saisie en tête">${L.map((l, k) => {
      const c = byIdx.get(l.i);
      return `<li class="lot-row${state.flash === l.i ? ' flash' : ''}">
        <span class="lot-th"><img src="${src(c)}" alt="" width="444" height="620"><span class="lot-pos" aria-hidden="true">${pad(k + 1, 2)}</span></span>
        <span class="lot-t"><b>${esc(c.name)}</b><span>${c.number} · ${c.qty ? 'déjà ×' + c.qty : 'nouvelle'}</span>${KB.lot.puce(l)}</span>
        <span class="stepper">
          <button type="button" data-act="lot-dec" data-i="${c.index}" aria-label="${l.n === 1 ? 'Retirer du lot' : 'Un exemplaire de moins'} : ${esc(c.name)}">${icon('i-minus')}</button>
          <output aria-label="${l.n} ${plural(l.n, 'exemplaire', 'exemplaires')}">${l.n}</output>
          <button class="add" type="button" data-act="lot-inc" data-i="${c.index}" aria-label="Un exemplaire de plus : ${esc(c.name)}">${icon('i-plus')}</button>
        </span></li>`;
    }).join('')}</ol>${KB.booster.plein(L, 'n') ? `<p class="lot-full">${icon('i-warn')}Lot plein : ${max} ${KB.booster.unite(max)}. Validez le lot pour en ouvrir un autre.</p>` : ''}`;
  }
  return `<div class="cap"><h2>Le lot à valider</h2><span class="cap-strip" role="img" aria-label="${charge} ${KB.booster.unite(charge)} sur ${max}">${strip}</span></div>${body}`;
}
// Raccourcis au pouce : les cartes arrivées en dernier, à rebrancher d'un toucher.
function quickHTML() {
  const recent = cards.filter((c) => c.qty > 0).sort((a, b) => (b.seq - a.seq) || b.lastAt.localeCompare(a.lastAt) || (b.index - a.index)).slice(0, 8);
  return `<div class="quick"><h2 class="cmd-h">Dernières arrivées <b>un toucher = +1</b></h2>
    <div class="quick-row">${recent.map((c) => `<button class="qk" type="button" data-act="lot-inc" data-i="${c.index}" aria-label="Ajouter au lot : ${esc(c.name)}, n° ${c.number}">
      <img src="${src(c)}" alt="" width="444" height="620" loading="lazy"><span>${pad(c.index)}</span></button>`).join('')}</div></div>`;
}
export function renderLot() {
  const z = $('#lotzone');
  if (!z) return;
  z.innerHTML = lotHTML();
  const qz = $('#quick');
  const L = state.lot;
  const plein = KB.booster.plein(L, 'n');
  if (qz) qz.innerHTML = plein ? '' : quickHTML();
  const copies = L.reduce((s, l) => s + l.n, 0);
  $('#lotcount').innerHTML = `Lot <b>${KB.booster.charge(L, 'n')}</b>/${KB.booster.max()}`;
  const v = $('#validate');
  v.disabled = !L.length;
  v.innerHTML = `${icon('i-add')}<span>Valider le lot</span><small>${L.length ? `+${copies} ${plural(copies, 'exemplaire', 'exemplaires')} · ${L.length} ${plural(L.length, 'carte', 'cartes')}` : 'lot vide'}</small>`;
  const input = $('#add-in');
  if (input) {
    input.placeholder = plein ? `Lot plein (${KB.booster.max()} ${KB.booster.unite(KB.booster.max())})` : K.exemple + ', ' + K.exempleIndex + ' ou un nom';
  }
  state.flash = null;
}
export function addToLot(index) {
  const L = state.lot;
  const at = L.findIndex((l) => l.i === index);
  const c = byIdx.get(index);
  if (!KB.booster.accepte(L, 'n', at < 0)) { toast(KB.booster.refus(), true); return false; }
  if (at >= 0) {
    const [l] = L.splice(at, 1);
    l.n++;
    L.unshift(l);
  } else {
    L.unshift({ i: index, n: 1 });
  }
  state.flash = index;
  KB.effet('ajout');
  renderLot();
  const a = $('#ajout-live');
  if (a) a.textContent = `${c.name} ajoutée en tête du lot.`;
  return true;
}
export function validateLot() {
  if (!state.lot.length) return;
  KB.ajouterLot(state.lot.map((l) => ({ index: l.i, qty: l.n, tirages: l.tirages })));
  let copies = 0, fresh = 0;
  const lines = state.lot.length;
  state.lot.slice().reverse().forEach((l) => {
    const c = byIdx.get(l.i);
    if (!c.qty) { fresh++; c.firstAt = TODAY; }
    c.qty += l.n;
    c.lastAt = TODAY;
    c.seq = ++state.seq;
    copies += l.n;
  });
  state.lot = [];
  renderLot();
  toast(`Lot validé : +${copies} ${plural(copies, 'exemplaire', 'exemplaires')} · ${lines} ${plural(lines, 'carte', 'cartes')}${fresh ? `, dont ${fresh} ${plural(fresh, 'nouvelle', 'nouvelles')}` : ''}.`);
}
export function vAjout() {
  const th = THEMES[S.theme];
  return `<section class="screen ajout">
    <header class="subhead">
      <a class="back" href="#/accueil" data-act="back" aria-label="Fermer l’ajout">${icon('i-close')}</a>
      <h1>Ajouter des cartes</h1>
      <span class="lotcount" id="lotcount">Lot <b>0</b>/${KB.booster.max()}</span>
    </header>
    <div class="ctx"><span style="--b-from:${th.from};--b-to:${th.to}"><i class="sw"></i>Série ${S.code} · ${esc(S.name)}</span><span>Date · ${TODAY.split('-').reverse().join('/')}</span></div>
    <div class="entry">
      <label class="entry-l" for="add-in"><span>Numéro ou nom</span><span>Entrée = ajouter</span></label>
      <div class="entry-f" data-kb-champ><span class="prompt" aria-hidden="true">›</span>
        <input id="add-in" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="enter"
          placeholder="${esc(K.exemple)}, ${esc(K.exempleIndex)} ou un nom" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="sugg">
        <button class="entry-cam" type="button" data-kb="camera" aria-label="Lire une carte avec la caméra">${icon('i-camera')}</button></div>
      <ul class="sugg" id="sugg" role="listbox" aria-label="Suggestions" hidden></ul>
    </div>
    <p class="sr" id="ajout-live" aria-live="polite"></p>
    <div id="lotzone"></div>
    <div id="quick"></div>
    <div class="validate-bar"><button class="btn-volt" id="validate" type="button" data-act="validate" disabled></button></div>
  </section>`;
}
export function bindAjout() {
  const input = $('#add-in'), ul = $('#sugg');
  renderLot();
  // La caméra branche sur le même bornier que la saisie.
  KB.lecteur.brancher({
    ajouter: (c) => (addToLot(c.index) ? undefined : 'plein'),
    retirer: (c) => {
      const at = state.lot.findIndex((l) => l.i === c.index);
      if (at >= 0) { state.lot[at].n--; if (!state.lot[at].n) state.lot.splice(at, 1); }
      renderLot();
    },
    ligne: (c) => state.lot.find((l) => l.i === c.index),
    valider: validateLot,
  });
  input.addEventListener('input', () => { state.sel = 0; renderSugg(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!state.sugg.length) return;
      e.preventDefault();
      state.sel = (state.sel + (e.key === 'ArrowDown' ? 1 : -1) + state.sugg.length) % state.sugg.length;
      renderSugg();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const c = state.sugg[state.sel] || state.sugg[0];
      if (c && addToLot(c.index)) { input.value = ''; state.sel = 0; renderSugg(); }
    } else if (e.key === 'Escape' && input.value) {
      e.stopPropagation();
      input.value = '';
      renderSugg();
    }
  });
  ul.addEventListener('pointerdown', (e) => e.preventDefault()); // garder le clavier ouvert
  ul.addEventListener('click', (e) => {
    const li = e.target.closest('li[data-i]');
    if (!li) return;
    if (addToLot(Number(li.dataset.i))) { input.value = ''; state.sel = 0; renderSugg(); input.focus(); }
  });
  document.addEventListener('pointerdown', function off(e) {
    if (!document.body.contains(input)) { document.removeEventListener('pointerdown', off); return; }
    if (!e.target.closest('.entry')) { ul.hidden = true; input.setAttribute('aria-expanded', 'false'); }
  });
  setTimeout(() => input.focus({ preventScroll: true }), 80);
}
