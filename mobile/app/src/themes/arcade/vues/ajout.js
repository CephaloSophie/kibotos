/** Insérer des cartes dans le lot. */
import { $, K, esc, fold, nums, pad, src } from '../outils.js';
import { BY, CARDS, SERIE, TODAY, state } from '../donnees.js';
import { ic } from '../sprites.js';
import { MOUNT, VIEWS } from '../registre.js';
import { toast } from '../toast.js';
import { syncPanel } from '../panneau.js';

VIEWS.ajout = function () {
  return '' +
    '<header class="a-head"><h1 class="coin-t">Insert coin</h1><p class="sub">Ajouter des cartes · ' + esc(SERIE.name) + ' (' + SERIE.code + ')</p></header>' +
    '<div class="entry">' +
      '<label class="a-lbl" for="addq">Numéro ou nom de la carte</label>' +
      '<div class="a-field" data-kb-champ>' + ic('piece', 'af-ic') +
        '<input id="addq" type="text" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="' + esc(K.exemple + ', ' + K.exempleIndex + ' ou ' + K.exempleNom) + '" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="sugg">' +
        '<button type="button" class="a-ok" data-act="add-first" aria-label="Ajouter la première suggestion au lot">' + ic('plus') + '</button>' +
        '<button type="button" class="a-cam" data-kb="camera" aria-label="Lire une carte avec la caméra">' + ic('camera') + '</button>' +
      '</div>' +
      '<ul class="sugg" id="sugg" role="listbox" aria-label="Suggestions" hidden></ul>' +
    '</div>' +
    '<div class="lot-head"><h2 class="ttl"><span>Le lot</span></h2><p class="lot-c" id="lotC"></p></div>' +
    '<ol class="lot" id="lot"></ol>' +
    '<div class="a-foot"><button type="button" class="btn btn-yel wide" data-act="validate" id="validate">' + ic('coche') + '<span>Valider le lot</span></button></div>';
};

function paintLot(flash) {
  const lot = state.lot;
  const total = lot.reduce(function (s, l) { return s + l.n; }, 0);
  const charge = KB.booster.charge(lot, 'n'), max = KB.booster.max();
  $('#lotC').innerHTML = KB.booster.repetitions()
    ? '<b>' + charge + '</b>/' + max + ' ' + KB.booster.unite(max) + ' · <b>' + lot.length + '</b> ' + (lot.length > 1 ? 'cartes' : 'carte')
    : '<b>' + charge + '</b>/' + max + ' ' + KB.booster.unite(max) + ' · <b>' + total + '</b> ' + (total > 1 ? 'exemplaires' : 'exemplaire');
  // Dix fentes au départ, une de plus à chaque carte, jamais au-delà du booster.
  const fentes = Math.min(max, Math.max(10, lot.length + (KB.booster.plein(lot, 'n') ? 0 : 1)));
  let html = '';
  for (let i = 0; i < Math.max(fentes, lot.length); i++) {
    const l = lot[i];
    if (!l) {
      html += '<li class="slot empty"><span class="sl-rk">' + pad(i + 1, 2) + '</span><span class="sl-dash">' + (i === lot.length ? 'Prochaine carte ici' : '— — —') + '</span></li>';
      continue;
    }
    const c = BY.get(l.index);
    html += '<li class="slot fill' + (i === 0 && flash ? ' flash' : '') + '">' +
      '<span class="sl-rk">' + pad(i + 1, 2) + '</span>' +
      '<img class="sl-img" src="' + src(c) + '" alt="" width="63" height="88">' +
      '<span class="sl-info"><b>' + esc(c.name) + '</b><span>' + c.number + ' · ' + (c.qty ? 'déjà ×' + c.qty : 'nouvelle') + '</span>' + KB.lot.puce(l) + '</span>' +
      '<span class="sl-q">' +
        '<button type="button" class="q-b" data-act="lot-minus" data-i="' + c.index + '" aria-label="' + (l.n > 1 ? 'Un de moins' : 'Retirer du lot') + ' : ' + esc(c.name) + '">' + ic(l.n > 1 ? 'moins' : 'croix') + '</button>' +
        '<b class="q-n" aria-label="' + l.n + ' exemplaires">' + l.n + '</b>' +
        '<button type="button" class="q-b" data-act="lot-plus" data-i="' + c.index + '" aria-label="Un de plus : ' + esc(c.name) + '">' + ic('plus') + '</button>' +
      '</span></li>';
  }
  $('#lot').innerHTML = html;
  $('#validate').disabled = !lot.length;
}

export function addToLot(index) {
  const i = state.lot.findIndex(function (l) { return l.index === index; });
  const c = BY.get(index);
  if (!KB.booster.accepte(state.lot, 'n', i < 0)) { toast(KB.booster.refus()); return false; }
  if (i >= 0) {
    const l = state.lot.splice(i, 1)[0];
    l.n++;
    state.lot.unshift(l);
  } else {
    state.lot.unshift({ index: index, n: 1 });
  }
  KB.effet('ajout');
  paintLot(true);
  toast(c.name + ' · ' + c.number + ' entre dans le lot');
  return true;
}

function suggestions(q) {
  q = fold(q.trim());
  if (!q) return [];
  const m = q.match(/^0*(\d+)(?:\s*\/\s*[A-Za-z0-9]*)?$/);
  if (m) {
    const n = parseInt(m[1], 10);
    const exact = BY.get(n);
    const rest = CARDS.filter(function (c) { return c !== exact && String(c.index).indexOf(m[1]) === 0; });
    return (exact ? [exact] : []).concat(rest).slice(0, 6);
  }
  const starts = [], has = [];
  CARDS.forEach(function (c) {
    const nm = fold(c.name);
    if (nm.indexOf(q) === 0) starts.push(c); else if (nm.indexOf(q) > 0) has.push(c);
  });
  return starts.concat(has).slice(0, 6);
}
export function paintSugg() {
  const input = $('#addq'), box = $('#sugg');
  const list = suggestions(input.value);
  if (!input.value.trim()) { box.hidden = true; input.setAttribute('aria-expanded', 'false'); return; }
  box.hidden = false;
  input.setAttribute('aria-expanded', 'true');
  box.innerHTML = list.length ? list.map(function (c, i) {
    return '<li role="option" aria-selected="' + (i === 0) + '"><button type="button" class="sg' + (i === 0 ? ' first' : '') + '" data-act="sugg" data-i="' + c.index + '">' +
      '<img src="' + src(c) + '" alt="" width="63" height="88"><span class="sg-no">' + c.number + '</span><span class="sg-nm">' + esc(c.name) + '</span>' +
      '<span class="sg-q">' + (c.qty ? '×' + c.qty : 'nouvelle') + '</span></button></li>';
  }).join('') : '<li class="sg-none">' + nums('Aucune carte : essayez un numéro (1 à ' + CARDS.length + ') ou un autre nom.') + '</li>';
}
MOUNT.ajout = function () {
  paintLot(false);
  // La caméra remplit le même lot que la saisie.
  KB.lecteur.brancher({
    ajouter: function (c) { return addToLot(c.index) ? undefined : 'plein'; },
    retirer: function (c) { retirerDuLot(c.index); },
    ligne: function (c) { return state.lot.find(function (l) { return l.index === c.index; }); },
    valider: validerLot
  });
  const input = $('#addq');
  input.addEventListener('input', paintSugg);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); addFirst(); }
    if (e.key === 'Escape') { input.value = ''; paintSugg(); }
  });
};
export function addFirst() {
  const input = $('#addq');
  const list = suggestions(input.value);
  if (!list.length) { toast(input.value.trim() ? 'Aucune carte ne correspond' : 'Tapez un numéro ou un nom'); return; }
  if (addToLot(list[0].index)) { input.value = ''; paintSugg(); input.focus(); }
}

export function retirerDuLot(index) {
  const i = state.lot.findIndex(function (l) { return l.index === index; });
  if (i < 0) return;
  if (state.lot[i].n > 1) state.lot[i].n--; else state.lot.splice(i, 1);
  paintLot(false);
}
export function validerLot() {
  if (!state.lot.length) { toast('Le lot est vide'); return; }
  KB.ajouterLot(state.lot.map(function (l) { return { index: l.index, qty: l.n, tirages: l.tirages }; }));
  let n = 0;
  const k = state.lot.length;
  state.lot.forEach(function (l) {
    const c = BY.get(l.index);
    c.qty += l.n; n += l.n;
    c.firstAt = c.firstAt || TODAY; c.lastAt = TODAY;
  });
  state.credits += n;
  state.lot = [];
  paintLot(false);
  syncPanel();
  celebrate('Lot validé', '+' + n + ' ' + (n > 1 ? 'exemplaires' : 'exemplaire') + ' · ' + k + ' ' + (k > 1 ? 'cartes' : 'carte'));
}

function celebrate(title, sub) {
  const el = document.createElement('div');
  el.className = 'bonus';
  el.setAttribute('role', 'status');
  el.innerHTML = '<p class="bn-t">' + title + '</p><p class="bn-s">' + sub + '</p>';
  $('#crt').appendChild(el);
  setTimeout(function () { el.classList.add('leaving'); }, 1700);
  setTimeout(function () { el.remove(); }, 1950);
}
