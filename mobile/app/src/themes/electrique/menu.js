/** Le disjoncteur ouvre le menu, les fils s'allument. */
import { $, $$, K, icon, int, motion, plural } from './outils.js';
import { totals } from './donnees.js';
import { closeSheet, sheetOpen } from './vues/classeur.js';
import { cur, setParam } from './adresse.js';
import { $menu, breaker, lever, menu } from './page.js';

function buildMenu() {
  const t = totals(), o = KB.objectifs.actif();
  const r = cur.name;
  const mains = [
    { key: 'accueil', q: 'Q1', href: '#/accueil', ic: 'i-home', label: 'Accueil', meta: `${o.owned} / ${o.total}`, side: 'left' },
    { key: 'series', q: 'Q2', href: '#/series', ic: 'i-series', label: 'Mes séries', meta: `${K.mesSeries.length} ${plural(K.mesSeries.length, 'série', 'séries')}`, side: 'right' },
    { key: 'classeurs', q: 'Q3', href: '#/classeurs', ic: 'i-binder', label: 'Mes classeurs', meta: `${K.mesClasseurs.length} ${plural(K.mesClasseurs.length, 'classeur', 'classeurs')}`, side: 'left' },
    { key: 'cartes', q: 'Q4', href: '#/cartes', ic: 'i-cards', label: 'Mes cartes', meta: `${int(t.qty)} exemplaires`, side: 'right' },
  ];
  $('#mains').innerHTML = mains.map((m) => `<a class="node" href="${m.href}" data-node="${m.key}" data-side="${m.side}"${r === m.key || (m.key === 'cartes' && r === 'carte') || (m.key === 'classeurs' && r === 'classeur') ? ' aria-current="page"' : ''}>
    <span class="nd-top"><span class="nd-code">${m.q}</span><span class="nd-led" aria-hidden="true"></span></span>
    <span class="nd-row">${icon(m.ic)}<b>${m.label}</b></span>
    <span class="nd-meta">${m.meta}</span></a>`).join('');
  const sec = [
    { label: 'Vérifier une carte', ic: 'i-verifier', kb: 'verifier', meta: 'l’ai-je déjà' },
    { label: 'Carnet d’échange', ic: 'i-echange', kb: 'carnet', meta: 'je cherche, j’échange' },
    { label: 'Catalogue des séries', ic: 'i-layers', kb: 'catalogue', meta: 'suivre une série' },
    { label: 'Réglages', ic: 'i-sliders', kb: 'reglages', meta: 'thème, compte' },
  ];
  $('#bn-grid').innerHTML = sec.map((s) => (s.preset
    ? `<a class="term-btn" href="#/cartes" data-preset="${s.preset}">${icon(s.ic)}<span>${s.label}<small>${s.meta}</small></span></a>`
    : `<button class="term-btn" type="button" data-act="kb" data-k="${s.kb}">${icon(s.ic)}<span>${s.label}<small>${s.meta}</small></span></button>`)).join('');
}

// Le câblage se mesure sur la page réelle : les pistes suivent les nœuds quelle que soit la largeur.
export function drawWires() {
  const board = $('#board'), svg = $('#wires');
  const B = board.getBoundingClientRect();
  const W = Math.round(B.width), H = Math.round(B.height);
  svg.setAttribute('width', W);
  svg.setAttribute('height', H);
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const R = (el) => {
    const r = el.getBoundingClientRect();
    return { l: r.left - B.left, r: r.right - B.left, t: r.top - B.top, b: r.bottom - B.top, cx: r.left + r.width / 2 - B.left, cy: r.top + r.height / 2 - B.top };
  };
  const brk = R(breaker), add = R($('.node-add', board)), bn = R($('.bornier', board));
  const nodes = $$('#mains .node').map((el) => Object.assign({ el, side: el.dataset.side }, R(el)));
  const xL = 13, xR = W - 13;
  const yBus = Math.round((Math.max(...nodes.map((n) => n.b)) + add.t) / 2);
  const bx = Math.round(brk.cx);
  const segs = [], arrivals = [], dots = [], fuses = [];
  const seg = (d, len, at, main) => segs.push({ d, len: Math.max(1, Math.abs(len)), at, main });
  const S0 = brk.t - yBus;
  seg(`M${bx} ${brk.t}V${yBus}`, S0, 0);
  seg(`M${bx} ${yBus}H${xL}`, bx - xL, S0);
  seg(`M${bx} ${yBus}H${xR}`, xR - bx, S0);
  const atL = S0 + (bx - xL), atR = S0 + (xR - bx);
  const top = Math.round(bn.cy);
  seg(`M${xL} ${yBus}V${top}`, yBus - top, atL);
  seg(`M${xR} ${yBus}V${top}`, yBus - top, atR);
  dots.push([bx, yBus], [xL, yBus], [xR, yBus], [xL, top], [xR, top]);
  nodes.forEach((n) => {
    const left = n.side === 'left';
    const x0 = left ? xL : xR, x1 = left ? n.l : n.r, y = Math.round(n.cy);
    const at = (left ? atL : atR) + (yBus - y);
    seg(`M${x0} ${y}H${x1}`, x1 - x0, at);
    dots.push([x0, y]);
    fuses.push([(x0 + x1) / 2, y]);
    arrivals.push({ el: n.el, at: at + Math.abs(x1 - x0) });
  });
  seg(`M${xL} ${top}H${bn.l}`, bn.l - xL, atL + (yBus - top));
  seg(`M${xR} ${top}H${bn.r}`, xR - bn.r, atR + (yBus - top));
  arrivals.push({ el: $('.bornier', board), at: atL + (yBus - top) + (bn.l - xL) });
  const ay = Math.round(add.cy);
  seg(`M${brk.l} ${ay}H${add.r}`, brk.l - add.r, 0, true);
  arrivals.push({ el: $('.node-add', board), at: brk.l - add.r });
  const paths = (cls) => segs.map((s) => `<path class="${cls}${s.main ? ' w-main' : ''}" d="${s.d}"/>`).join('');
  svg.innerHTML = paths('w-base') + paths('w-live') + segs.filter((s) => !s.main).map((s) => `<path class="w-flow" d="${s.d}"/>`).join('')
    + fuses.map(([x, y]) => `<rect class="w-fuse" x="${x - 5}" y="${y - 3}" width="10" height="6"/>`).join('')
    + dots.map(([x, y]) => `<circle class="w-node" cx="${x}" cy="${y}" r="3.6"/>`).join('')
    + `<circle class="w-node" cx="${add.r}" cy="${ay}" r="4.5" style="fill:var(--volt)"/>`;
  menu.wiring = { segs, arrivals };
}
export function energize(animated) {
  const { segs, arrivals } = menu.wiring;
  const lives = $$('#wires .w-live');
  const V = 1.05, D0 = 150;
  menu.timers.forEach(clearTimeout);
  menu.timers = [];
  if (!animated || !motion()) {
    lives.forEach((p) => { p.style.strokeDasharray = 'none'; });
    arrivals.forEach((a) => a.el.classList.add('live'));
    $menu.classList.add('live');
    menu.energized = true;
    return;
  }
  lives.forEach((p, k) => {
    const s = segs[k];
    p.style.strokeDasharray = `${s.len} ${s.len}`;
    p.animate([{ strokeDashoffset: s.len }, { strokeDashoffset: 0 }], { duration: s.len / V, delay: D0 + s.at / V, easing: 'linear', fill: 'both' });
  });
  let last = 0;
  arrivals.forEach((a) => {
    const t = D0 + a.at / V;
    last = Math.max(last, t);
    menu.timers.push(setTimeout(() => a.el.classList.add('live'), t));
  });
  menu.timers.push(setTimeout(() => { $menu.classList.add('live'); menu.energized = true; }, last + 60));
}
export function openMenu(fromHash) {
  if (menu.open) return;
  if (sheetOpen) closeSheet();
  menu.open = true;
  menu.energized = false;
  buildMenu();
  document.body.classList.add('menu-open', 'locked');
  breaker.classList.add('on');
  breaker.setAttribute('aria-expanded', 'true');
  breaker.setAttribute('aria-label', 'Fermer le menu');
  $menu.classList.remove('closing', 'live');
  $menu.classList.add('open');
  $menu.setAttribute('aria-hidden', 'false');
  $$('.live', $menu).forEach((n) => n.classList.remove('live'));
  if (motion()) { $menu.classList.remove('flash'); void $menu.offsetWidth; $menu.classList.add('flash'); }
  if (!fromHash) setParam('menu', '1');
  const go = () => {
    if (!menu.open) return;
    drawWires();
    energize(true);
  };
  (document.fonts && document.fonts.status !== 'loaded' ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(go));
  setTimeout(() => { if (menu.open && document.activeElement !== breaker) { const a = $('.node-add'); if (a) a.focus({ preventScroll: true }); } }, 60);
}
export function closeMenu(fromHash) {
  if (!menu.open) return;
  menu.open = false;
  menu.timers.forEach(clearTimeout);
  menu.timers = [];
  document.body.classList.remove('menu-open');
  if (!sheetOpen) document.body.classList.remove('locked');
  breaker.classList.remove('on');
  breaker.setAttribute('aria-expanded', 'false');
  breaker.setAttribute('aria-label', 'Ouvrir le menu');
  $menu.classList.remove('open', 'live', 'flash');
  $menu.classList.add('closing');
  $menu.setAttribute('aria-hidden', 'true');
  setTimeout(() => { if (!menu.open) $menu.classList.remove('closing'); }, 260);
  if (!fromHash) setParam('menu', null);
}

// Le geste : relever le levier au pouce (ou le toucher, ou Entrée).
(function bindBreaker() {
  let drag = null, swallow = false;
  const TRAVEL = 21;
  breaker.addEventListener('pointerdown', (e) => {
    drag = { y0: e.clientY, on: menu.open, moved: false };
    try { breaker.setPointerCapture(e.pointerId); } catch (err) { /* rien */ }
  });
  breaker.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dy = e.clientY - drag.y0;
    if (Math.abs(dy) > 5) drag.moved = true;
    if (!drag.moved) return;
    const y = Math.max(-TRAVEL, Math.min(0, (drag.on ? -TRAVEL : 0) + dy));
    lever.style.transition = 'none';
    lever.style.transform = `translateY(${y}px)`;
  });
  const end = (e) => {
    if (!drag) return;
    const dy = e.clientY - drag.y0;
    lever.style.transition = '';
    lever.style.transform = '';
    if (drag.moved) {
      swallow = true;
      setTimeout(() => { swallow = false; }, 350);
      if (!drag.on && dy < -10) openMenu();
      else if (drag.on && dy > 10) closeMenu();
    }
    drag = null;
  };
  breaker.addEventListener('pointerup', end);
  breaker.addEventListener('pointercancel', () => { drag = null; lever.style.transition = ''; lever.style.transform = ''; });
  breaker.addEventListener('click', () => {
    if (swallow) { swallow = false; return; }
    if (menu.open) closeMenu(); else openMenu();
  });
})();
