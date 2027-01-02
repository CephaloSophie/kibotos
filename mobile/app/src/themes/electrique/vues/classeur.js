/** Le classeur, couche après couche. */
import { $, $$, esc, icon, motion, pad, plural } from '../outils.js';
import { COLS, ROWS, S, THEMES, but, pageInfo, pages, pct, src, state } from '../donnees.js';
import { menu } from '../page.js';
import { cur, setParam } from '../adresse.js';

// Un tirage manque à une carte déjà garnie : une plaquette soudée sur la piste, sous la pochette.
// Une initiale dans une petite pochette, le mot entier dans une grande (styles.css).
function tirageHTML(c) {
  const m = KB.objectifs.manque(c);
  if (!m.length) return '';
  const dit = `Il manque : ${esc(m.join(', '))}`;
  const [court, long] = m.length > 1 ? [m.length, m.length + ' tirages'] : [m[0].charAt(0), m[0]];
  return `<span class="tirage" role="img" data-kb-manque="${c.index}" title="${dit}" aria-label="${dit}">+<i>${esc(court)}</i><b> ${esc(long)}</b></span>`;
}
function cellHTML(c, eager, poche) {
  const load = eager ? 'eager' : 'lazy';
  if (c.qty > 0) {
    return `<a class="cell on" href="#/carte/${c.index}" draggable="false" aria-label="${esc(c.name)}, n° ${c.number}, ${c.qty} ${plural(c.qty, 'exemplaire', 'exemplaires')}"><img src="${src(c)}" alt="" width="444" height="620" draggable="false" loading="${load}" decoding="async">${c.qty > 1 ? `<span class="qty">×${c.qty}</span>` : ''}${KB.classeur.marque(c)}</a>`;
  }
  return `<a class="cell off" href="#/carte/${c.index}"${poche || ''} draggable="false" aria-label="${esc(c.name)}, n° ${c.number}, manquante"><span class="led"></span><span class="num">${pad(c.index)}</span><span class="nm">${esc(c.name)}</span>${KB.classeur.marque(c)}</a>`;
}
function layerHTML(p) {
  return KB.classeur.pochettes(p).map((c, i) => `<div class="slot">${c
    ? cellHTML(c, true, KB.classeur.poche(p, i)) + tirageHTML(c)
    : `<span class="cell void" aria-hidden="true"${KB.classeur.poche(p, i)}></span>`}</div>`).join('');
}
function stripHTML() {
  let h = '';
  for (let p = 1; p <= pages(); p++) {
    const i = pageInfo(p);
    h += `<i class="${i.status}${p === state.page ? ' cur' : ''}" style="--p:${i.charge.toFixed(2)}"></i>`;
  }
  return h;
}
export function vClasseur(page) {
  state.page = page;
  const th = THEMES[S.theme], vise = but();
  const ident = `<span class="bh-code" aria-hidden="true">${S.code}</span>
        <span class="bh-t"><b>${esc(S.name)}</b><span>${vise
          ? `${icon('i-objectif')}<i class="long">${esc(vise.nom)}</i><i class="court">${esc(vise.court)}</i> · ${pct(vise)} %`
          : `Q3 · classeur ${ROWS} × ${COLS}`}</span></span>`;
  let vias = '';
  for (let x = 1; x < COLS; x++) for (let y = 1; y < ROWS; y++) vias += `<span class="via" style="--x:${x};--y:${y}"></span>`;
  let bars = '';
  for (let i = 0; i < 5; i++) bars += '<b></b>';
  const pistes = [];
  for (let y = 1; y < ROWS; y++) pistes.push(`linear-gradient(var(--trace), var(--trace)) 0 calc(var(--o) + var(--ch) * ${y} + var(--gap) * ${y - 0.5} - 1px) / 100% 2px no-repeat`);
  for (let x = 1; x < COLS; x++) pistes.push(`linear-gradient(var(--trace), var(--trace)) calc(var(--o) + var(--cw) * ${x} + var(--gap) * ${x - 0.5} - 1px) 0 / 2px 100% no-repeat`);
  return `<section class="screen bscreen" data-cols="${KB.classeur.colonnes()}" style="--b-from:${th.from};--b-to:${th.to};--b-ink:${th.ink};--cols:${COLS};--rows:${ROWS}">
    <header class="bhead">
      ${vise
        ? `<button class="bh-id" type="button" data-kb="objectifs" aria-haspopup="dialog" aria-label="${esc(S.name)}. Objectif : ${esc(vise.nom)}, ${pct(vise)} %. En changer">${ident}</button>`
        : `<div class="bh-id">${ident}</div>`}
      <span class="bh-actions">
        <button class="btn-set carre" type="button" data-kb="livre" aria-label="Grand classeur : deux pages, téléphone couché">${icon('i-couche')}</button>
        <button class="btn-set carre" type="button" data-kb="reglages-classeur" aria-haspopup="dialog" aria-label="Ce classeur : couverture, format, pochettes vides">${icon('i-palette')}</button>
        <button class="btn-set" type="button" data-act="settings" aria-haspopup="dialog">${icon('i-sliders')}Pages</button>
      </span>
    </header>
    <div class="pstrip${pages() > 40 ? ' dense' : ''}" id="pstrip" aria-hidden="true">${stripHTML()}</div>
    <div class="pcb" id="pcb" data-kb-cadre role="group" aria-label="Page du classeur">
      <span class="lattice" aria-hidden="true" style="background:${pistes.join(',') || 'none'}"></span>${vias}
      <span class="hole a"></span><span class="hole b"></span><span class="hole c"></span><span class="hole d"></span>
      <span class="ch-plate" aria-hidden="true"><i>${bars}</i>Page complète</span>
      <div class="layer">${layerHTML(page)}</div>
    </div>
    <nav class="pager" data-kb-suite aria-label="Pages du classeur">
      <button class="pg" type="button" data-act="prev" aria-label="Page précédente">${icon('i-prev')}</button>
      <div class="pg-lcd" id="pg-lcd" aria-live="polite"></div>
      <button class="pg" type="button" data-act="next" aria-label="Page suivante">${icon('i-next')}</button>
    </nav>
    <p class="pg-read mono" id="pg-read" aria-hidden="true"></p>
  </section>`;
}
export function binderChrome(surge) {
  const pcb = $('#pcb');
  if (!pcb) return;
  const info = pageInfo(state.page), n = pages();
  $('#pg-lcd').innerHTML = KB.classeur.repere(state.page);
  const [prev, next] = $$('.pager .pg');
  prev.disabled = state.page <= 1;
  next.disabled = state.page >= n;
  $('#pstrip').innerHTML = stripHTML();
  const plage = KB.classeur.plage(state.page);
  const tirages = info.list.reduce((n, c) => n + KB.objectifs.manque(c).length, 0);
  $('#pg-read').innerHTML = `<span>${plage ? `cartes ${pad(plage.de)} → ${pad(plage.a)}` : 'aucune carte'}</span><span><b class="${info.status}">${info.owned}/${info.slots}</b> garnies</span><span>${tirages ? `<b>${tirages}</b> ${plural(tirages, 'tirage manque', 'tirages manquent')}` : '← balayer →'}</span>`;
  const charged = state.markComplete && info.status === 'complete';
  const was = pcb.classList.contains('charged');
  pcb.classList.toggle('charged', charged);
  pcb.setAttribute('aria-label', `Page ${state.page} sur ${n} : ${info.owned} pochettes garnies sur ${info.slots}${charged ? ', page complète' : ''}`);
  if (charged && surge && motion()) {
    pcb.classList.remove('surge');
    void pcb.offsetWidth;
    pcb.classList.add('surge');
  } else if (!charged || was) pcb.classList.remove('surge');
}
// Tourner la page : un arc balaie la planche, la nouvelle page s'allume derrière lui, colonne par colonne.
function swapLayer(dir) {
  const pcb = $('#pcb');
  if (!pcb) return;
  $$('.layer.old, .arcline', pcb).forEach((n) => n.remove());
  const old = $('.layer', pcb);
  const nu = document.createElement('div');
  nu.className = 'layer';
  nu.innerHTML = layerHTML(state.page);
  if (!motion() || !old) {
    if (old) old.remove();
    pcb.appendChild(nu);
    return;
  }
  old.classList.add('old');
  pcb.appendChild(nu);
  const D = 480, E = 'cubic-bezier(.6,.04,.3,1)';
  const w = nu.offsetWidth;
  const line = document.createElement('span');
  line.className = 'arcline';
  line.setAttribute('aria-hidden', 'true');
  pcb.appendChild(line);
  nu.animate([{ clipPath: dir > 0 ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: D, easing: E });
  const a = line.animate([
    { transform: `translateX(${dir > 0 ? 0 : w}px)`, opacity: 0 },
    { opacity: 1, offset: 0.08 },
    { opacity: 1, offset: 0.85 },
    { transform: `translateX(${dir > 0 ? w : 0}px)`, opacity: 0 },
  ], { duration: D, easing: E });
  a.onfinish = () => line.remove();
  old.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(.3)' }], { duration: D, easing: E, fill: 'forwards' });
  setTimeout(() => old.remove(), D + 30);
  $$('.slot', nu).forEach((s, i) => {
    const col = i % COLS;
    const k = dir > 0 ? col : COLS - 1 - col;
    s.style.animationDelay = Math.round(40 + (k + 0.4) * (D / COLS) * 0.8) + 'ms';
    s.classList.add('ignite');
  });
}
export function goPage(p, dir) {
  const pcb = $('#pcb');
  if (p < 1 || p > pages()) {
    if (pcb && motion()) { pcb.classList.remove('bump'); void pcb.offsetWidth; pcb.classList.add('bump'); }
    return;
  }
  if (p === state.page) return;
  dir = dir || (p > state.page ? 1 : -1);
  state.page = p;
  cur.key = 'classeur/' + p;
  history.replaceState(null, '', '#/classeur/' + p);
  KB.effet('page');
  swapLayer(dir);
  binderChrome(true);
}
export function bindPcb() {
  const pcb = $('#pcb');
  if (!pcb) return;
  KB.caler();
  let sw = null, swallow = false;
  pcb.addEventListener('pointerdown', (e) => { sw = { x: e.clientX, y: e.clientY }; });
  pcb.addEventListener('pointercancel', () => { sw = null; });
  pcb.addEventListener('pointerup', (e) => {
    if (!sw) return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    sw = null;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      swallow = true;
      setTimeout(() => { swallow = false; }, 400);
      goPage(state.page + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    }
  });
  pcb.addEventListener('click', (e) => { if (swallow) { e.preventDefault(); e.stopPropagation(); swallow = false; } }, true);
  pcb.addEventListener('dragstart', (e) => e.preventDefault());
}

export let sheetOpen = false;
export function nextMissingPage(from) {
  const n = pages();
  for (let k = 1; k <= n; k++) {
    const p = ((from - 1 + k) % n) + 1;
    if (pageInfo(p).list.some((c) => KB.objectifs.aTrouver(c))) return p;
  }
  return null;
}
export function sheetHTML() {
  const infos = [];
  for (let p = 1; p <= pages(); p++) infos.push(pageInfo(p));
  const vise = KB.objectifs.actif().cle;
  const n = { complete: 0, partial: 0, empty: 0 };
  infos.forEach((i) => { n[i.status]++; });
  const word = { complete: 'complète', partial: 'incomplète', empty: 'vide' };
  const nm = nextMissingPage(state.page);
  const pm = (i) => {
    let g = '';
    for (const c of KB.classeur.pochettes(i.p)) {
      g += c ? `<i class="${c.qty > 0 ? (KB.objectifs.aTrouver(c) ? 'mi' : 'on') : ''}"></i>` : '<i style="opacity:0"></i>';
    }
    return `<button class="pm ${i.status}" type="button" data-act="goto" data-page="${i.p}"${i.p === state.page ? ' aria-current="page"' : ''} aria-label="Page ${i.p} : ${i.owned} sur ${i.slots}, ${word[i.status]}">
      <span class="pm-t">${pad(i.p, 2)}<small>${i.owned}/${i.slots}</small></span><span class="pm-g" aria-hidden="true">${g}</span></button>`;
  };
  return `<div class="sh-head">
      <div><h2 id="sheet-title">Réglages du classeur</h2><small class="mono">${S.code} · ${esc(S.name)} · page ${state.page} sur ${infos.length}</small></div>
      <button class="btn-x" type="button" data-act="settings-close" aria-label="Fermer les réglages">${icon('i-close')}</button>
    </div>
    <button class="row-switch" type="button" role="switch" aria-checked="${state.markComplete}" data-act="mark">
      <span><b>Marquer les pages complètes</b><small>${vise ? 'Plus rien à trouver' : 'Toutes les pochettes garnies'} : la page s’allume, « chargée à 100 % ».</small></span>
      <span class="rocker" aria-hidden="true"><i></i></span>
    </button>
    <div class="pm-h"><h3>Carte des pages</h3><span class="mono" style="font-size:12px;color:var(--tx3)">un toucher y mène</span></div>
    <p class="pm-sum"><span style="--k:var(--arc)">${n.complete} ${plural(n.complete, 'complète', 'complètes')}</span> · <span style="--k:var(--volt)">${n.partial} ${plural(n.partial, 'incomplète', 'incomplètes')}</span> · <span style="--k:#3A4450">${n.empty} ${plural(n.empty, 'vide', 'vides')}</span></p>
    <div class="pmap">${infos.map(pm).join('')}</div>
    <button class="btn-wide" type="button" data-act="next-missing"${nm ? '' : ' disabled'}>${icon('i-skip')}<span>Aller à la prochaine ${vise ? 'à trouver' : 'manquante'}</span><small>${nm ? 'p. ' + pad(nm, 2) : '—'}</small></button>`;
}
export function openSheet(fromHash) {
  if (sheetOpen) return;
  sheetOpen = true;
  $('#sheet-in').innerHTML = sheetHTML();
  const sh = $('#sheet');
  sh.classList.remove('closing');
  sh.classList.add('open');
  sh.setAttribute('aria-hidden', 'false');
  document.body.classList.add('locked');
  if (!fromHash) setParam('reglages', '1');
  setTimeout(() => { const b = $('.sheet-box', sh); if (b) b.focus({ preventScroll: true }); }, 60);
}
export function closeSheet(fromHash) {
  if (!sheetOpen) return;
  sheetOpen = false;
  const sh = $('#sheet');
  sh.classList.remove('open');
  sh.classList.add('closing');
  sh.setAttribute('aria-hidden', 'true');
  if (!menu.open) document.body.classList.remove('locked');
  setTimeout(() => sh.classList.remove('closing'), 360);
  if (!fromHash) setParam('reglages', null);
}
