/** Ce que fait chaque bouton, chaque touche. */
import { $, TODAY, motion } from './outils.js';
import { DEFAULT_F, FAV_MAIN, byIdx, state, store } from './donnees.js';
import { commanderBaie, reglerBaie } from './vues/baie.js';
import { binderChrome, closeSheet, goPage, nextMissingPage, openSheet, sheetOpen } from './vues/classeur.js';
import { SORTS, applyPreset, cmdOpen, renderGrid, setCmd, syncCmd } from './vues/cartes.js';
import { addToLot, renderLot, validateLot } from './vues/ajout.js';
import { closeMenu } from './menu.js';
import { go, onRoute } from './routeur.js';
import { toast } from './toast.js';
import { breaker, menu } from './page.js';
import { cur } from './adresse.js';

/** Un geste, une fonction : la valeur de data-act la nomme. */
const GESTES = {
  'menu-close': () => closeMenu(),
  kb(el) {
    closeMenu(); KB.aller(el.dataset.k);
  },
  settings: () => openSheet(),
  'settings-close': () => closeSheet(),
  prev: () => goPage(state.page - 1, -1),
  next: () => goPage(state.page + 1, 1),
  mark(el) {
    state.markComplete = !state.markComplete;
    store.set('markComplete', state.markComplete);
    el.setAttribute('aria-checked', String(state.markComplete));
    binderChrome(true);
  },
  goto(el) {
    const p = Number(el.dataset.page);
    closeSheet();
    goPage(p);
  },
  'next-missing'() {
    const p = nextMissingPage(state.page);
    closeSheet();
    if (p) goPage(p, p > state.page ? 1 : -1);
    else toast('Plus rien à trouver : le classeur est complet.');
  },
  'f-state'(el) {
    state.f.state = el.dataset.v; syncCmd();
  },
  'f-sort'(el) {
    const s = SORTS.find((x) => x[0] === el.dataset.v);
    if (state.f.sort !== s[0]) { state.f.sort = s[0]; state.f.dir = s[2]; }
    syncCmd();
  },
  'f-dir'() {
    state.f.dir = state.f.dir === 'asc' ? 'desc' : 'asc'; syncCmd();
  },
  'f-fav'(el) {
    const id = el.dataset.v;
    const i = state.f.favs.indexOf(id);
    if (i >= 0) state.f.favs.splice(i, 1); else state.f.favs.push(id);
    syncCmd();
  },
  'f-reset'() {
    const q = state.f.q;
    state.f = DEFAULT_F();
    state.f.q = q;
    syncCmd();
  },
  'filters-close'() {
    setCmd(false); $('#cmd-btn').focus();
  },
  'q-clear'(el) {
    const q = $('#q'); q.value = ''; state.f.q = ''; el.hidden = true; renderGrid(); q.focus();
  },
  'biblio-fermer'(el, e) {
    e.preventDefault();
    $('#bb').removeAttribute('data-cherche');
    if ($('[data-biblio-q]').value) { $('[data-biblio-q]').value = ''; reglerBaie({ q: '' }); }
    $('[data-biblio-chercher]').focus();
  },
  back(el, e) {
    if (state.nav > 1) { e.preventDefault(); history.back(); }
  },
  'add-one'(el) {
    const c = byIdx.get(Number(el.dataset.i));
    KB.ajouterExemplaire(c);
    if (!c.qty) c.firstAt = TODAY;
    c.qty++;
    c.lastAt = TODAY;
    c.seq = ++state.seq;
    cur.key = null;
    onRoute();
    toast(`${c.name} : un exemplaire de plus, ×${c.qty}.`);
  },
  fav(el) {
    const c = byIdx.get(Number(el.dataset.i));
    if (!KB.peutFavori(c)) return;
    const i = c.favorites.indexOf(FAV_MAIN.id);
    KB.favori(c, FAV_MAIN.id, i < 0);
    if (i >= 0) c.favorites.splice(i, 1); else c.favorites.push(FAV_MAIN.id);
    cur.key = null;
    onRoute();
    const b = $('.btn-fav');
    if (b) b.focus({ preventScroll: true });
    toast(i >= 0 ? `Retirée de « ${FAV_MAIN.name} ».` : `Ajoutée à « ${FAV_MAIN.name} ».`);
  },
  'lot-inc': (el) => addToLot(Number(el.dataset.i)),
  'lot-dec'(el) {
    const idx = Number(el.dataset.i);
    const at = state.lot.findIndex((l) => l.i === idx);
    if (at >= 0) { state.lot[at].n--; if (!state.lot[at].n) state.lot.splice(at, 1); }
    renderLot();
  },
  validate: () => validateLot(),
};

document.addEventListener('click', (e) => {
  const biblio = e.target.closest('[data-biblio-filtre], [data-biblio-tri], [data-biblio-chercher]');
  if (biblio) { commanderBaie(biblio); return; }
  const el = e.target.closest('[data-act], [data-preset], a[href^="#/"]');
  if (!el) return;
  const inMenu = !!el.closest('#menu');
  if (el.dataset.preset) applyPreset(el.dataset.preset);

  // Dans le schéma : le courant file vers le nœud choisi, le disjoncteur retombe, on y va.
  if (inMenu && el.tagName === 'A') {
    e.preventDefault();
    const href = el.getAttribute('href');
    el.classList.add('chosen');
    setTimeout(() => go(href), motion() ? 190 : 0);
    return;
  }
  const act = el.dataset.act;
  if (!act) return;
  GESTES[act]?.(el, e);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (menu.open) { closeMenu(); breaker.focus(); } else if (sheetOpen) closeSheet(); else if (cmdOpen) setCmd(false);
    return;
  }
  if (cur.name !== 'classeur' || menu.open || sheetOpen) return;
  const tag = (e.target && e.target.tagName ? e.target.tagName : '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); goPage(state.page + 1, 1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); goPage(state.page - 1, -1); }
});
