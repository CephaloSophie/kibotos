/** Le classeur, page après page. */
import { $, $$, calm, esc, icon, pad, pic, plural } from '../outils.js';
import { BUT, S, SERIE, nextMissing, pageInfo, pageStats, pages, store } from '../donnees.js';
import { butHTML, tirageFroid } from '../objectif.js';
import { setHash } from '../adresse.js';

export const EMBER = '<svg class="ember" viewBox="0 0 63 88" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M6 1.5h51l4.5 4.5v76l-4.5 4.5H6L1.5 82V6z"/></svg>';

function sheetHTML(p) {
  const info = pageInfo(p);
  const slots = [];
  for (const [i, c] of KB.classeur.pochettes(p).entries()) {
    const poche = KB.classeur.poche(p, i), marque = KB.classeur.marque(c);
    if (!c) { slots.push(`<span class="pocket is-void" aria-hidden="true"${poche}></span>`); continue; }
    if (c.qty > 0) {
      slots.push(`<a class="pocket is-owned" href="#/carte/${c.index}" aria-label="N° ${c.index}, ${esc(c.name)}${c.qty > 1 ? `, ${c.qty} exemplaires` : ''}">${pic(c, { cls: 'pocket-img' })}${c.qty > 1 ? `<span class="qty">×${c.qty}</span>` : ''}${tirageFroid(c)}${marque}</a>`);
    } else {
      slots.push(`<a class="pocket is-missing" href="#/carte/${c.index}"${poche} aria-label="N° ${c.index}, ${esc(c.name)}, manquante">${EMBER}<span class="pocket-num">${pad(c.index)}</span><span class="pocket-name">${esc(c.name)}</span>${marque}</a>`);
    }
  }
  const done = info.status === 'complete' && S.mark;
  // Toutes les pochettes garnies et la page pas finie : ce sont des tirages qui manquent.
  const compte = !info.slots ? 'Page vide' : info.reste && info.owned === info.slots
    ? `${plural(info.reste, 'carte', 'cartes')} à compléter` : `${info.owned} / ${info.slots} garnies`;
  return `<div class="sheet${done ? ' is-complete' : ''}" data-page="${p}">
    <div class="sheet-band">
      <span class="sheet-no">${KB.classeur.tomes() > 1 ? KB.classeur.etiquette(p) : `Page ${pad(p, 2)}`}</span>
      ${done ? `<span class="brand" role="img" aria-label="Page complète">${icon('i-marteau')}<span>Complète</span></span>` : `<span class="sheet-count">${compte}</span>`}
    </div>
    <div class="pockets" style="--cols:${SERIE.binder.cols}" data-cols="${KB.classeur.colonnes()}">${slots.join('')}</div>
  </div>`;
}

function rangeText(p) {
  const plage = KB.classeur.plage(p);
  return plage ? `Cartes ${pad(plage.de)} à ${pad(plage.a)}` : 'Aucune carte';
}

function filHTML() {
  let s = '';
  for (let p = 1, n = pages(); p <= n; p++) {
    const st = pageInfo(p).status;
    s += `<i class="fil-${st}${p === S.page ? ' is-here' : ''}"></i>`;
  }
  return s;
}

function mapHTML() {
  let s = '';
  for (let p = 1, n = pages(); p <= n; p++) {
    const inf = pageInfo(p);
    const word = { complete: 'complète', partielle: 'incomplète', vide: 'vide' }[inf.status];
    s += `<button type="button" class="cru cru--${inf.status}${p === S.page ? ' is-here' : ''}" data-act="goto" data-page="${p}"
        aria-label="Page ${p} : ${inf.owned} sur ${inf.slots} garnies, ${word}"${p === S.page ? ' aria-current="page"' : ''}>
      <span class="cru-n">${pad(p, 2)}</span>
      <span class="cru-c">${inf.owned}/${inf.slots}</span>
      <span class="cru-g" style="--f:${(100 - (inf.reste / (inf.slots || 1)) * 100).toFixed(0)}%" aria-hidden="true"><i></i></span>
    </button>`;
  }
  return s;
}

function nextMissingLine() {
  const nm = nextMissing(S.page);
  if (!nm) return 'Aucune carte ne manque : le classeur est plein.';
  const m = BUT.manque(nm.card);
  return `Prochaine : page ${nm.page}, n° ${nm.card.index} ${esc(nm.card.name)}${m.length ? ` (${esc(m.join(', '))})` : ''}`;
}

export function viewClasseur() {
  const p = S.page;
  const st = pageStats();
  return `<section class="screen classeur">
    <header class="cl-head">
      <div class="cl-title">
        ${butHTML(true) || `<p class="kicker">Classeur · ${esc(SERIE.code)} · ${SERIE.binder.rows} × ${SERIE.binder.cols}</p>`}
        <h1 class="title title--cl">${esc(SERIE.name)}</h1>
      </div>
      <span class="cl-actions">
        <button type="button" class="icon-btn ch" data-kb="livre" aria-label="Grand classeur : deux pages, téléphone couché">${icon('i-couche')}</button>
        <button type="button" class="icon-btn ch" data-kb="reglages-classeur" aria-haspopup="dialog" aria-label="Ce classeur : couverture, format, pochettes vides">${icon('i-palette')}</button>
        <button type="button" class="icon-btn ch" data-act="reglages" aria-label="Les pages du classeur" aria-expanded="${S.reglages}" aria-controls="reglages">${icon('i-reglages')}</button>
      </span>
    </header>

    <div class="cl-body">
      <div class="frame" id="frame" data-kb-cadre>
        ${sheetHTML(p)}
        <span class="rivet rv1" aria-hidden="true"></span><span class="rivet rv2" aria-hidden="true"></span>
        <span class="rivet rv3" aria-hidden="true"></span><span class="rivet rv4" aria-hidden="true"></span>
      </div>
      <div class="fil" id="fil" data-kb-suite aria-hidden="true">${filHTML()}</div>
      <p class="cl-legend" data-kb-suite><span id="cl-range">${rangeText(p)}</span><span class="cl-swipe">${icon('i-main')}balayez pour tourner</span></p>
    </div>

    <nav class="turn sole" data-kb-sol aria-label="Tourner les pages">
      <button type="button" class="turn-btn ch" data-act="prev" aria-label="Page précédente"${p <= 1 ? ' disabled' : ''}>${icon('i-prec')}</button>
      <button type="button" class="turn-page ch" data-act="reglages" aria-controls="reglages" aria-expanded="${S.reglages}">
        <span class="turn-n${KB.classeur.tomes() > 1 ? ' turn-n--tome' : ''}" id="turn-p">${KB.classeur.repere(p)}</span><small>carte des pages</small>
      </button>
      <button type="button" class="turn-btn ch" data-act="next" aria-label="Page suivante"${p >= pages() ? ' disabled' : ''}>${icon('i-suiv')}</button>
    </nav>

    <div class="scrim${S.reglages ? ' is-open' : ''}" id="rg-scrim" data-act="reglages-close"${S.reglages ? '' : ' hidden'}></div>
    <section class="reglages${S.reglages ? ' is-open' : ''}" id="reglages" role="dialog" aria-labelledby="rg-t" tabindex="-1"${S.reglages ? '' : ' hidden'}>
      <div class="rg-head">
        <h2 id="rg-t" class="sec-t">Réglages du classeur</h2>
        <button type="button" class="icon-btn ch" data-act="reglages-close" aria-label="Fermer les réglages">${icon('i-fermer')}</button>
      </div>
      <label class="lever">
        <input type="checkbox" role="switch" id="rg-mark"${S.mark ? ' checked' : ''}>
        <span class="lever-track" aria-hidden="true"><span class="lever-knob"></span></span>
        <span class="lever-txt"><b>Marquer les pages complètes</b><small>Une marque frappée au fer sur chaque page garnie.</small></span>
      </label>
      <div class="rg-map-head">
        <h3 class="rg-t2">Carte des pages</h3>
        <p class="rg-sum" id="rg-sum">${st.complete} complètes · ${st.partielle} incomplètes · ${st.vide} vide${st.vide > 1 ? 's' : ''}</p>
      </div>
      <div class="creusets" id="creusets">${mapHTML()}</div>
      <button type="button" class="btn-molten ch" data-act="next-missing">${icon('i-cible')}<span>Aller à la prochaine manquante</span></button>
      <p class="rg-next" id="rg-next">${nextMissingLine()}</p>
    </section>
  </section>`;
}

function refreshClasseurChrome() {
  const p = S.page;
  const tp = $('#turn-p'); if (tp) tp.innerHTML = KB.classeur.repere(p);
  const prev = $('[data-act=prev]'), next = $('[data-act=next]');
  if (prev) prev.disabled = p <= 1;
  if (next) next.disabled = p >= pages();
  const fil = $('#fil'); if (fil) fil.innerHTML = filHTML();
  const rg = $('#cl-range'); if (rg) rg.textContent = rangeText(p);
  const map = $('#creusets'); if (map) map.innerHTML = mapHTML();
  const st = pageStats();
  const sum = $('#rg-sum'); if (sum) sum.textContent = `${st.complete} complètes · ${st.partielle} incomplètes · ${st.vide} vide${st.vide > 1 ? 's' : ''}`;
  const nx = $('#rg-next'); if (nx) nx.innerHTML = nextMissingLine();
}

function finishTurn() {
  clearTimeout(S.turnTimer);
  const f = $('#frame'); if (!f) return;
  $$('.sheet.is-old, .hot-edge', f).forEach((e) => e.remove());
  $$('.sheet.is-incoming', f).forEach((e) => e.classList.remove('is-incoming', 'from-right', 'from-left'));
}

export function turnTo(p, dir, fromRoute) {
  p = Math.min(pages(), Math.max(1, p));
  const frame = $('#frame');
  if (!frame || p === S.page) return;
  finishTurn();
  const old = frame.querySelector('.sheet');
  S.page = p;
  KB.effet('page');
  const tmp = document.createElement('div');
  tmp.innerHTML = sheetHTML(p);
  const neu = tmp.firstElementChild;
  if (calm()) {
    old.replaceWith(neu);
  } else {
    // Un bord incandescent traverse la page : derrière lui, la nouvelle page ; devant, l'ancienne qui roussit.
    old.classList.add('is-old');
    neu.classList.add('is-incoming', dir > 0 ? 'from-right' : 'from-left');
    frame.insertBefore(neu, old.nextSibling);
    const edge = document.createElement('div');
    edge.className = `hot-edge ${dir > 0 ? 'go-left' : 'go-right'}`;
    edge.setAttribute('aria-hidden', 'true');
    edge.innerHTML = '<i></i><i></i><i></i><i></i><i></i><i></i>';
    frame.appendChild(edge);
    S.turnTimer = setTimeout(finishTurn, 640);
  }
  if (!fromRoute) setHash(`#/classeur/${p}${S.reglages ? '?reglages=1' : ''}`);
  refreshClasseurChrome();
}

export function turn(d) {
  const p = S.page + d;
  if (p < 1 || p > pages()) {
    const f = $('#frame');
    if (f && !calm()) { f.classList.remove('is-bump'); void f.offsetWidth; f.classList.add('is-bump'); }
    return;
  }
  turnTo(p, d);
}

export function setReglages(open, fromRoute) {
  S.reglages = open;
  const sh = $('#reglages'), sc = $('#rg-scrim');
  if (!sh) return;
  if (open) {
    refreshClasseurChrome();
    sh.hidden = false; sc.hidden = false;
    void sh.offsetWidth;
    sh.classList.add('is-open'); sc.classList.add('is-open');
    if (!fromRoute) sh.focus({ preventScroll: true });
  } else {
    sh.classList.remove('is-open'); sc.classList.remove('is-open');
    setTimeout(() => { if (!S.reglages) { sh.hidden = true; sc.hidden = true; } }, calm() ? 0 : 300);
  }
  $$('[data-act=reglages]').forEach((b) => b.setAttribute('aria-expanded', String(open)));
  if (!fromRoute) setHash(`#/classeur/${S.page}${open ? '?reglages=1' : ''}`);
}

export function mountClasseur() {
  KB.caler();
  const frame = $('#frame');
  let sx = 0, sy = 0, pid = null;
  frame.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pid = e.pointerId; sx = e.clientX; sy = e.clientY;
  });
  frame.addEventListener('pointerup', (e) => {
    if (e.pointerId !== pid) return;
    pid = null;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.4) { S.swiped = Date.now(); turn(dx < 0 ? 1 : -1); }
  });
  frame.addEventListener('pointercancel', () => { pid = null; });
  // Un balayage ne doit pas ouvrir la fiche de la carte sous le doigt.
  frame.addEventListener('click', (e) => { if (Date.now() - (S.swiped || 0) < 450) { e.preventDefault(); e.stopPropagation(); } }, true);
  const mk = $('#rg-mark');
  mk.addEventListener('change', () => {
    S.mark = mk.checked;
    store.set('marque', S.mark ? '1' : '0');
    finishTurn();
    const sh = frame.querySelector('.sheet');
    const tmp = document.createElement('div');
    tmp.innerHTML = sheetHTML(S.page);
    sh.replaceWith(tmp.firstElementChild);
  });
}
