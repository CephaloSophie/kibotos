/** Mes cartes : recherche, vues, tri. */
import { $, $$, K, NF0, dateFr, esc, eur, fold, nums, pad, src } from '../outils.js';
import { CARDS, FAVS, OBJ, state } from '../donnees.js';
import { direManque, legendeTirage, marqueTirage } from '../objectif.js';
import { ic } from '../sprites.js';
import { MOUNT, VIEWS } from '../registre.js';

export const VUES = [
  { id: 'toutes', label: 'Toutes', icon: 'cartes', test: function () { return true; } },
  { id: 'possedees', label: 'Possédées', icon: 'coche', test: function (c) { return c.qty > 0; } },
  // Un objectif poursuivi demande aussi des tirages : une carte qu'on a peut rester à trouver.
  { id: 'manquantes', get label() { return OBJ.actif().cle ? 'À trouver' : 'Manquantes'; }, icon: 'question', test: OBJ.aTrouver },
  { id: 'double', label: 'En double', icon: 'doublons', test: function (c) { return c.qty > 1; } },
];
export const TRIS = [
  { id: 'numero', label: 'Numéro', dir: 'asc' },
  { id: 'valeur', label: 'Valeur', dir: 'desc' },
  { id: 'quantite', label: 'Quantité', dir: 'desc' },
  { id: 'date', label: 'Date', dir: 'desc' },
];
export const FAVOPTS = [{ id: '', name: 'Toutes les cartes' }].concat(FAVS.map(function (f) { return { id: f.id, name: f.name }; }));

function filtered() {
  const f = state.filters;
  const vue = VUES.find(function (v) { return v.id === f.vue; }) || VUES[0];
  const q = fold(f.q.trim());
  const qn = q.match(/^0*(\d+)(?:\s*\/\s*[A-Za-z0-9]*)?$/);
  const list = CARDS.filter(function (c) {
    if (!vue.test(c)) return false;
    if (f.fav && c.favorites.indexOf(f.fav) < 0) return false;
    if (!q) return true;
    if (qn) return String(c.index) === qn[1] || c.number.indexOf(q) === 0;
    return fold(c.name).indexOf(q) >= 0;
  });
  const key = {
    numero: function (c) { return c.index; },
    valeur: function (c) { return c.price; },
    quantite: function (c) { return c.qty; },
    date: function (c) { return c.lastAt ? Date.parse(c.lastAt) : -Infinity; },
  }[f.tri];
  const s = f.dir === 'asc' ? 1 : -1;
  list.sort(function (a, b) {
    const ka = key(a), kb = key(b);
    if (ka === kb) return a.index - b.index;
    if (f.tri === 'date' && (ka === -Infinity || kb === -Infinity)) return ka === -Infinity ? 1 : -1;
    return ka < kb ? -s : s;
  });
  return list;
}
function activeCheats() {
  const f = state.filters;
  let n = 0;
  if (f.vue !== 'toutes') n++;
  if (f.tri !== 'numero' || f.dir !== 'asc') n++;
  if (f.fav) n++;
  return n;
}

VIEWS.cartes = function () {
  return '' +
    '<header class="scr-head row"><h1 class="ttl-xl">Mes cartes</h1><p class="count" aria-live="polite"><b id="nRes">0</b> <span id="nResL">cartes</span></p></header>' +
    '<label class="search">' + ic('loupe', 'se-ic') +
      '<input id="q" type="search" autocomplete="off" spellcheck="false" enterkeyhint="search" placeholder="Nom ou numéro (' + esc(K.exemple) + ')" aria-label="Rechercher une carte par nom ou numéro" value="' + esc(state.filters.q) + '">' +
      '<span class="caret" aria-hidden="true"></span></label>' +
    '<div class="cheatbar">' +
      '<button class="cheat-btn" type="button" data-act="cheats" aria-controls="cheats" aria-expanded="false">' + ic('manette') + '<span>Filtres et tri</span><b class="cheat-n" id="cheatN">0</b></button>' +
      '<p class="cheat-sum" id="cheatSum"></p>' +
    '</div>' +
    '<section class="cheats" id="cheats" aria-label="Codes de triche : filtres et tri" hidden></section>' +
    '<button class="lien-histo" type="button" data-kb="historique" aria-haspopup="dialog">' + ic('sablier') + '<span>Historique : ajouts, échanges, ventes</span></button>' +
    '<p class="legende" id="legende"></p>' +
    '<ul class="grid" id="grid"></ul>';
};

export function cheatsHTML() {
  const f = state.filters;
  const tri = TRIS.find(function (x) { return x.id === f.tri; });
  const fav = FAVOPTS.find(function (x) { return x.id === f.fav; }) || FAVOPTS[0];
  const favCount = f.fav ? CARDS.filter(function (c) { return c.favorites.indexOf(f.fav) >= 0; }).length : null;
  return '' +
    '<p class="ch-k">Vue · choisissez votre joueur</p>' +
    '<div class="roster" role="radiogroup" aria-label="Vue">' +
      VUES.map(function (v) {
        const on = v.id === f.vue;
        return '<button type="button" role="radio" aria-checked="' + on + '" class="fighter' + (on ? ' sel' : '') + '" data-vue="' + v.id + '">' +
          ic(v.icon, 'fg-ic') + '<span class="fg-t"><span class="fg-l">' + v.label + '</span><b class="fg-n">' + CARDS.filter(v.test).length + '</b></span></button>';
      }).join('') +
    '</div>' +
    '<div class="opt">' +
      '<button type="button" class="opt-a" data-act="tri" data-step="-1" aria-label="Tri précédent">' + ic('gauche') + '</button>' +
      '<button type="button" class="opt-v" data-act="tri" data-step="1" aria-label="Tri : ' + tri.label + ' (changer)"><span class="opt-k">Tri</span><span class="ov"><span>' + tri.label + '</span></span></button>' +
      '<button type="button" class="opt-a" data-act="tri" data-step="1" aria-label="Tri suivant">' + ic('droite') + '</button>' +
      '<button type="button" class="opt-d" data-act="dir" aria-label="' + (f.dir === 'asc' ? 'Ordre croissant (inverser)' : 'Ordre décroissant (inverser)') + '">' + ic(f.dir === 'asc' ? 'haut' : 'bas') + '</button>' +
    '</div>' +
    '<div class="opt opt-fav">' +
      '<button type="button" class="opt-a" data-act="fav" data-step="-1" aria-label="Liste précédente">' + ic('gauche') + '</button>' +
      '<button type="button" class="opt-v" data-act="fav" data-step="1" aria-label="Liste de favoris : ' + esc(fav.name) + ' (changer)"><span class="opt-k">Liste de favoris</span><span class="ov">' + (f.fav ? ic('coeur') : '') + '<span>' + esc(fav.name) + (favCount !== null ? ' · ' + nums(favCount) : '') + '</span></span></button>' +
      '<button type="button" class="opt-a" data-act="fav" data-step="1" aria-label="Liste suivante">' + ic('droite') + '</button>' +
    '</div>' +
    '<div class="ch-foot"><button type="button" class="btn btn-ghost" data-act="reset-cheats"' + (activeCheats() ? '' : ' disabled') + '>' + ic('croix') + 'Désactiver</button>' +
      '<button type="button" class="btn btn-mag" data-act="cheats">' + ic('coche') + 'Fermer</button></div>';
}

function paintGrid() {
  const list = filtered();
  const f = state.filters;
  $('#nRes').textContent = NF0.format(list.length);
  $('#nResL').textContent = list.length > 1 ? 'cartes' : 'carte';
  const vue = VUES.find(function (v) { return v.id === f.vue; });
  const tri = TRIS.find(function (x) { return x.id === f.tri; });
  const fav = FAVOPTS.find(function (x) { return x.id === f.fav; });
  $('#cheatSum').innerHTML = esc(vue.label) + ' · ' + esc(tri.label.toLowerCase()) + (f.dir === 'asc' ? ' croissant' : ' décroissant') + (f.fav ? ' · ' + esc(fav.name) : '');
  const n = activeCheats();
  $('#cheatN').textContent = n;
  $('#cheatN').classList.toggle('on', n > 0);
  $('#legende').innerHTML = legendeTirage(list);
  const g = $('#grid');
  if (!list.length) {
    g.innerHTML = '<li class="empty-res">' + ic('question') + '<p><b>Game over.</b> Aucune carte ne répond à ces codes.</p></li>';
    return;
  }
  g.innerHTML = list.map(function (c) {
    const own = c.qty > 0;
    const stat = f.tri === 'valeur' ? eur(c.price) : f.tri === 'date' ? (c.lastAt ? dateFr(c.lastAt).slice(0, 5) : '—') : '';
    return '<li><a class="tc' + (own ? ' own' : ' miss') + '" href="#/carte/' + c.index + '" aria-label="' + esc(c.name) + ', n° ' + c.index + (own ? ', ' + c.qty + (c.qty > 1 ? ' exemplaires' : ' exemplaire') + esc(direManque(c)) : ', manquante') + '">' +
      '<span class="tc-art">' + (own
        ? '<img src="' + src(c) + '" alt="" width="63" height="88" loading="lazy" decoding="async">' + marqueTirage(c) + (c.qty > 1 ? '<span class="qty">×' + c.qty + '</span>' : '')
        : ic('question', 'pk-q') + '<span class="pk-no">' + pad(c.index) + '</span>') +
        (c.favorites.length ? '<span class="tc-fav">' + ic('coeur') + '</span>' : '') +
      '</span>' +
      '<span class="tc-cap"><b>' + pad(c.index) + '</b><span>' + esc(c.name) + '</span></span>' +
      (stat ? '<span class="tc-stat">' + stat + '</span>' : '') +
    '</a></li>';
  }).join('');
}
MOUNT.cartes = function () {
  paintGrid();
  const q = $('#q');
  q.addEventListener('input', function () { state.filters.q = q.value; paintGrid(); });
};
export function refreshCheats() {
  const box = $('#cheats');
  if (box && !box.hidden) {
    const focusKey = document.activeElement && (document.activeElement.dataset.act + ':' + (document.activeElement.dataset.step || document.activeElement.dataset.vue || ''));
    box.innerHTML = cheatsHTML();
    if (focusKey) {
      const again = $$('#cheats button').find(function (b) { return (b.dataset.act + ':' + (b.dataset.step || b.dataset.vue || '')) === focusKey; });
      if (again) again.focus({ preventScroll: true });
    }
  }
  paintGrid();
}
