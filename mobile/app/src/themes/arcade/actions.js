/** Ce que fait chaque bouton. */
import { $, reduced } from './outils.js';
import { BY, FAVS, TODAY, nextMissing, state } from './donnees.js';
import { VIEWS } from './registre.js';
import { rayon, reglerRayon } from './vues/rayon.js';
import { turn } from './vues/tourner.js';
import { FAVOPTS, TRIS, refreshCheats } from './vues/cartes.js';
import { addFirst, addToLot, paintSugg, retirerDuLot, validerLot } from './vues/ajout.js';
import { toast } from './toast.js';
import { cur, fermerPuis, setFlag } from './adresse.js';
import { screen } from './pieces.js';
import { paintBinder } from './vues/pochettes.js';
import { syncPanel } from './panneau.js';

export const ACT = {
  reglages: function () { setFlag('reglages', true); },
  'close-sheet': function () { setFlag('reglages', false); },
  prev: function () { turn(-1); },
  next: function () { turn(1); },
  'toggle-mark': function (b) {
    state.mark = !state.mark;
    b.setAttribute('aria-checked', String(state.mark));
    paintBinder(cur.page, state.mark);
  },
  'next-missing': function () {
    const p = nextMissing(cur.page, 1);
    if (!p) return;
    fermerPuis('reglages', function () { turn(0, p); });
  },
  cheats: function () { setFlag('filtres', cur.q.filtres !== '1'); },
  tri: function (b) {
    const i = TRIS.findIndex(function (x) { return x.id === state.filters.tri; });
    const t = TRIS[(i + Number(b.dataset.step) + TRIS.length) % TRIS.length];
    state.filters.tri = t.id; state.filters.dir = t.dir;
    refreshCheats();
  },
  dir: function () { state.filters.dir = state.filters.dir === 'asc' ? 'desc' : 'asc'; refreshCheats(); },
  fav: function (b) {
    const i = FAVOPTS.findIndex(function (x) { return x.id === state.filters.fav; });
    state.filters.fav = FAVOPTS[(i + Number(b.dataset.step) + FAVOPTS.length) % FAVOPTS.length].id;
    refreshCheats();
  },
  'reset-cheats': function () {
    state.filters.vue = 'toutes'; state.filters.tri = 'numero'; state.filters.dir = 'asc'; state.filters.fav = '';
    refreshCheats();
    toast('Codes désactivés');
  },
  'add-copy': function () {
    const c = BY.get(cur.card);
    KB.ajouterExemplaire(c);
    c.qty++;
    c.firstAt = c.firstAt || TODAY;
    c.lastAt = TODAY;
    state.credits++;
    const y = screen.scrollTop;
    screen.innerHTML = '<div class="view">' + VIEWS.carte(cur) + '</div>';
    screen.scrollTop = y;
    const art = $('.f-art');
    if (art && !reduced()) art.insertAdjacentHTML('beforeend', '<span class="oneup" aria-hidden="true">1UP</span>');
    syncPanel();
    toast(c.name + ' : ×' + c.qty);
  },
  'fav-toggle': function () {
    const c = BY.get(cur.card), id = FAVS[0] && FAVS[0].id;
    if (!id) { toast('Créez d’abord une liste de favoris'); return; }
    if (!KB.peutFavori(c)) return;
    const i = c.favorites.indexOf(id);
    KB.favori(c, id, i < 0);
    if (i >= 0) c.favorites.splice(i, 1); else c.favorites.push(id);
    const y = screen.scrollTop;
    screen.innerHTML = '<div class="view">' + VIEWS.carte(cur) + '</div>';
    screen.scrollTop = y;
    const fb = $('.btn-fav'); if (fb) fb.focus({ preventScroll: true });
    toast(i >= 0 ? 'Retirée de « ' + FAVS[0].name + ' »' : 'Ajoutée à « ' + FAVS[0].name + ' »');
  },
  filtrer: function (b) { reglerRayon({ filtre: b.dataset.biblioFiltre }); },
  trier: function () {
    const t = KB.bibliotheque.tris(), i = t.findIndex(function (x) { return x.actif; });
    reglerRayon({ tri: t[(i + 1) % t.length].cle });
    // Trier, c'est vouloir voir la première : le noyau, lui, garde la cartouche d'avant.
    rayon.aller($('.livre'), 'auto');
  },
  chercher: function () {
    const q = $('#biQ'), b = $('.bi-loupe');
    state.cherche = !state.cherche;
    $('#biBarre').classList.toggle('cherche', state.cherche);
    b.setAttribute('aria-expanded', String(state.cherche));
    b.setAttribute('aria-label', state.cherche ? 'Fermer la recherche' : 'Chercher un classeur');
    if (state.cherche) { q.focus(); return; }
    if (q.value) { q.value = ''; reglerRayon({ q: '' }); }
    b.focus();
  },
  'add-first': addFirst,
  sugg: function (b) {
    if (addToLot(Number(b.dataset.i))) { const input = $('#addq'); input.value = ''; paintSugg(); input.focus(); }
  },
  'lot-plus': function (b) { addToLot(Number(b.dataset.i)); },
  'lot-minus': function (b) { retirerDuLot(Number(b.dataset.i)); },
  validate: function () { validerLot(); },
};
