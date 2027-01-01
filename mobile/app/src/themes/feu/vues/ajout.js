/** Mettre des cartes au feu : le lot. */
import { $, AN, K, TODAY, esc, fold, icon, jour, pad, pic, plural } from '../outils.js';
import { S, SERIE, byIndex, cards, lastArrivals, prochaineSeq } from '../donnees.js';
import { toast } from '../toast.js';

function suggestions(q) {
  q = q.trim();
  if (!q) return [];
  const m = q.match(/^0*(\d{1,3})(?:\s*\/\s*[A-Za-z0-9]*)?$/);
  if (m) {
    const n = +m[1];
    if (!n) return [];
    const exact = byIndex.get(n);
    const pref = cards.filter((c) => c.index !== n && String(c.index).startsWith(m[1]));
    return (exact ? [exact] : []).concat(pref).slice(0, 6);
  }
  const f = fold(q);
  const starts = cards.filter((c) => fold(c.name).startsWith(f));
  const has = cards.filter((c) => !fold(c.name).startsWith(f) && fold(c.name).includes(f));
  return starts.concat(has).slice(0, 6);
}

export function viewAjout() {
  return `<section class="screen ajout">
    <header class="aj-head">
      <div><p class="kicker">Le creuset · un lot</p><h1 class="title">Ajouter des cartes</h1></div>
      <a class="icon-btn ch" href="#/accueil" aria-label="Fermer l’ajout">${icon('i-fermer')}</a>
    </header>
    <div class="aj-field" data-kb-champ>
      <div class="aj-row"><label class="search search--aj ch">${icon('i-chercher')}<span class="vh">Carte à ajouter : numéro ou nom</span>
        <input id="aj-q" type="text" placeholder="${esc(K.exemple)}, ${esc(K.exempleIndex)} ou un nom" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"
          role="combobox" aria-expanded="false" aria-controls="aj-sugg" aria-autocomplete="list"></label>
        <button type="button" class="icon-btn ch aj-cam" data-kb="camera" aria-label="Lire une carte avec la caméra">${icon('i-camera')}</button></div>
      <ul class="aj-sugg" id="aj-sugg" role="listbox" aria-label="Suggestions" hidden></ul>
    </div>
    <p class="aj-ctx">${icon('i-classeur')}<span>${esc(SERIE.name)} · ${esc(SERIE.code)}</span><span>${jour(TODAY)} ${AN}</span></p>
    <div class="aj-gauge" id="aj-gauge"></div>
    <ol class="aj-lot" id="aj-lot" aria-label="Le lot en cours"></ol>
    <div class="aj-empty" id="aj-empty"></div>
    <div class="aj-foot sole">
      <p class="aj-sum" id="aj-sum"></p>
      <button type="button" class="btn-molten ch" data-act="aj-valider" id="aj-valider">Valider le lot</button>
    </div>
  </section>`;
}

function renderSugg() {
  const input = $('#aj-q'), ul = $('#aj-sugg');
  if (!input || !ul) return;
  const list = suggestions(input.value);
  if (!input.value.trim()) { ul.hidden = true; input.setAttribute('aria-expanded', 'false'); return; }
  ul.hidden = false;
  input.setAttribute('aria-expanded', 'true');
  ul.innerHTML = list.length ? list.map((c, i) => `<li role="option" aria-selected="${i === 0}"><button type="button" class="sug${i === 0 ? ' is-first' : ''}" data-act="aj-pick" data-i="${c.index}">
      <span class="sug-img">${pic(c)}</span>
      <span class="sug-t"><b>${esc(c.number)}</b><span>${esc(c.name)}</span></span>
      <small>${c.qty ? `déjà ×${c.qty}` : 'manquante'}</small>
    </button></li>`).join('')
    : '<li class="sug-none" role="option" aria-disabled="true" aria-selected="false">Aucune carte ne porte ce nom ou ce numéro.</li>';
}

export function renderLot() {
  const lotEl = $('#aj-lot'); if (!lotEl) return;
  const n = S.lot.length;
  const ex = S.lot.reduce((a, l) => a + l.n, 0);
  // Dix crans au plus : au-delà, chacun vaut une part du booster.
  const charge = KB.booster.charge(S.lot, 'n'), max = KB.booster.max();
  const crans = Math.min(10, max), chauds = charge ? Math.max(1, Math.round(charge / max * crans)) : 0;
  $('#aj-gauge').innerHTML = `<span class="aj-notches" aria-hidden="true">${Array.from({ length: crans }, (_, i) => `<i class="${i < chauds ? 'on' : ''}"></i>`).join('')}</span>
    <span class="aj-count"><b>${charge} / ${max}</b> ${KB.booster.unite(max)}</span>`;
  lotEl.innerHTML = S.lot.map((l) => {
    const c = byIndex.get(l.i);
    return `<li class="aj-line${S.hot === l.i ? ' is-hot' : ''}">
      <span class="aj-thumb">${pic(c)}</span>
      <span class="aj-info"><b>${esc(c.number)}</b><span class="aj-name">${esc(c.name)}</span><small>${c.qty ? `déjà ×${c.qty}` : 'nouvelle'} · ${esc(c.rarity)}</small>${KB.lot.puce(l)}</span>
      <span class="aj-step">
        <button type="button" class="step ch" data-act="aj-minus" data-i="${c.index}" aria-label="${l.n === 1 ? `Retirer ${esc(c.name)} du lot` : `Un exemplaire de moins pour ${esc(c.name)}`}">${icon(l.n === 1 ? 'i-fermer' : 'i-moins')}</button>
        <output class="aj-n" aria-live="polite">${l.n}</output>
        <button type="button" class="step ch" data-act="aj-plus" data-i="${c.index}" aria-label="Un exemplaire de plus pour ${esc(c.name)}">${icon('i-plus')}</button>
      </span>
    </li>`;
  }).join('');
  S.hot = 0;
  const empty = $('#aj-empty');
  if (n) { empty.hidden = true; empty.innerHTML = ''; } else {
    empty.hidden = false;
    const picks = lastArrivals().slice(0, 6);
    empty.innerHTML = `<div class="aj-cold">
        <svg viewBox="0 0 120 70" aria-hidden="true" focusable="false"><path d="M8 6h104l-4 8-9 52H21l-9-52z" fill="#241a15" stroke="#8a6c5b" stroke-width="1.5"/><path d="M20 16h80l-8 44H28z" fill="#0b0706"/><path d="M34 52h52" stroke="#b0583a" stroke-width="2" stroke-dasharray="3 4"/></svg>
        <p class="aj-cold-t">Le creuset est vide.</p>
        <p>Saisissez un numéro — <b>${esc(K.exemple)}</b> ou <b>${esc(K.exempleIndex)}</b> — ou un nom. La dernière carte saisie remonte toujours en tête du lot.</p>
      </div>
      <h2 class="pyro-t">Dernières arrivées, en un toucher</h2>
      <div class="aj-picks">${picks.map((c) => `<button type="button" class="pick ch" data-act="aj-pick" data-i="${c.index}" aria-label="Ajouter ${esc(c.name)}, n° ${c.index}">
        <span class="pick-img">${pic(c)}</span><span class="pick-t"><b>${pad(c.index)}</b><span>${esc(c.name)}</span></span>${icon('i-plus', 'pick-plus')}</button>`).join('')}</div>`;
  }
  $('#aj-sum').innerHTML = n ? `<b>${plural(ex, 'exemplaire', 'exemplaires')}</b><span>${plural(n, 'carte', 'cartes')}</span>` : '<b>Lot vide</b><span>rien à couler</span>';
  $('#aj-valider').disabled = !n;
}

export function ajAdd(i) {
  const at = S.lot.findIndex((l) => l.i === i);
  if (!KB.booster.accepte(S.lot, 'n', at < 0)) { toast(KB.booster.refus()); return false; }
  if (at >= 0) {
    const [l] = S.lot.splice(at, 1);
    l.n = Math.min(99, l.n + 1);
    S.lot.unshift(l);
  } else {
    S.lot.unshift({ i, n: 1 });
  }
  S.hot = i;
  KB.effet('ajout');
  renderLot();
  const input = $('#aj-q');
  if (input) { input.value = ''; renderSugg(); }
  return true;
}
export function ajRetirer(i) {
  const at = S.lot.findIndex((x) => x.i === i);
  if (at >= 0) { S.lot[at].n--; if (!S.lot[at].n) S.lot.splice(at, 1); renderLot(); }
}

export function ajValider() {
  if (!S.lot.length) return;
  KB.ajouterLot(S.lot.map((l) => ({ index: l.i, qty: l.n, tirages: l.tirages })));
  let ex = 0;
  S.lot.slice().reverse().forEach((l) => {
    const c = byIndex.get(l.i);
    c.qty += l.n; c.lastAt = TODAY; c.firstAt = c.firstAt || TODAY; c.seq = prochaineSeq();
    ex += l.n;
  });
  const n = S.lot.length;
  S.lot = [];
  renderLot();
  toast(`Lot frappé : ${plural(ex, 'exemplaire', 'exemplaires')} sur ${plural(n, 'carte', 'cartes')}.`);
}

export function mountAjout() {
  const input = $('#aj-q');
  // La caméra verse dans le même creuset que la saisie.
  KB.lecteur.brancher({
    ajouter: (c) => (ajAdd(c.index) ? undefined : 'plein'),
    retirer: (c) => ajRetirer(c.index),
    ligne: (c) => S.lot.find((l) => l.i === c.index),
    valider: ajValider,
  });
  input.addEventListener('input', renderSugg);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); const first = suggestions(input.value)[0]; if (first) ajAdd(first.index); }
    if (e.key === 'Escape' && input.value) { e.stopPropagation(); input.value = ''; renderSugg(); }
  });
  renderLot();
}
