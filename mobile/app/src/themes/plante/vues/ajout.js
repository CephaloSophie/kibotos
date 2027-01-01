/** Planter des cartes : le lot. */
import { $, K, esc, ico, p3, pluriel, src } from '../outils.js';
import { AUJOURDHUI, cartes, etat, parIndex } from '../donnees.js';
import { rendre } from '../routeur.js';
import { MONTER, VUES } from './registre.js';
import { lireAdresse } from '../adresse.js';
import { noter } from '../note.js';
import { correspond } from './grille.js';

const MAX_LOT = KB.booster.max();
VUES.ajout = function () {
  const freq = cartes.filter(function (c) { return c.qty > 0; }).sort(function (a, b) { return b.qty - a.qty || a.index - b.index; }).slice(0, 6);
  return '' +
    '<header class="ajout-tete"><div><p class="surtitre">Ajouter des cartes</p><h1 class="titre">Carnet de <em>récolte</em></h1>' +
    '<p>Tapez « ' + esc(K.exemple) + ' », « ' + esc(K.exempleIndex) + ' » ou un nom. ' + MAX_LOT + ' ' + KB.booster.unite(MAX_LOT) + ' au plus par lot.</p></div>' +
    '<a class="btn-rond" href="' + etat.precedente + '" aria-label="Fermer le carnet">' + ico('i-fermer') + '</a></header>' +
    '<div class="saisie"><label for="champ-ajout">Numéro ou nom de la carte</label>' +
    '<div class="recherche" style="margin-top:0" data-kb-champ>' + ico('i-loupe') +
    '<input id="champ-ajout" class="champ" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(K.exemple + ', ' + K.exempleIndex) + ' ou un nom" role="combobox" aria-expanded="false" aria-controls="sugg" aria-autocomplete="list">' +
    '<button type="button" class="loupe-camera" data-kb="camera" aria-label="Lire une carte avec la caméra">' + ico('i-camera') + '</button></div>' +
    '<ul class="suggestions" id="sugg" role="listbox" aria-label="Suggestions" hidden></ul></div>' +
    '<p class="alerte" id="alerte" role="alert" hidden></p>' +
    '<section class="frequentes"><h3>Souvent ajoutées · un toucher = +1</h3><div>' +
    freq.map(function (c) { return '<button type="button" class="pastille" data-act="ajouter" data-i="' + c.index + '"><img src="' + src(c) + '" alt="" width="444" height="620"><b>' + p3(c.index) + '</b>' + esc(c.name) + '</button>'; }).join('') +
    '</div></section>' +
    '<div class="lot-info"><span><b>Le lot</b></span><span id="lot-n"></span></div>' +
    '<div class="lot-jauge" id="lot-jauge" aria-hidden="true"></div>' +
    '<ul class="carnet" id="carnet" aria-label="Le lot en cours"></ul>' +
    '<div class="ajout-pied"><button type="button" class="btn" data-act="lot-vider">Vider</button>' +
    '<button type="button" class="btn fleuri" data-act="lot-valider" id="valider">' + ico('i-fleur') + 'Valider le lot</button></div>';
};

export function majLot(neuve) {
  const lot = etat.lot;
  const ex = lot.reduce(function (s, l) { return s + l.n; }, 0);
  const charge = KB.booster.charge(lot, 'n');
  $('#lot-n').textContent = charge + ' ' + KB.booster.unite(charge) + ' sur ' + MAX_LOT + ' · ' + pluriel(ex, 'exemplaire', 'exemplaires');
  // Dix feuilles au plus sur la jauge : au-delà, chacune vaut une part du booster.
  const nj = Math.min(10, MAX_LOT), pj = charge ? Math.max(1, Math.round(charge / MAX_LOT * nj)) : 0;
  let jg = ''; for (let i = 0; i < nj; i++) jg += '<i class="' + (i < pj ? 'p' : '') + '"></i>';
  $('#lot-jauge').innerHTML = jg;
  $('#carnet').innerHTML = lot.length ? lot.map(function (l, k) {
    const c = parIndex.get(l.index);
    return '<li class="lot-ligne' + (k === 0 && neuve ? ' neuve' : '') + '"><img src="' + src(c) + '" alt="" width="444" height="620">' +
      '<span class="l-txt"><b>' + esc(c.name) + '</b><small>' + c.number + ' · ' + (c.qty ? 'déjà ×' + c.qty : 'nouvelle') + '</small>' + KB.lot.puce(l) + '</span>' +
      '<span class="compteur"><button type="button" data-act="moins" data-i="' + c.index + '" aria-label="' + (l.n > 1 ? 'Un de moins' : 'Retirer') + ' : ' + esc(c.name) + '">' + ico(l.n > 1 ? 'i-moins' : 'i-fane') + '</button>' +
      '<output aria-live="polite">' + l.n + '</output>' +
      '<button type="button" data-act="plus" data-i="' + c.index + '" aria-label="Un de plus : ' + esc(c.name) + '">' + ico('i-plus') + '</button></span></li>';
  }).join('') : '<li class="carnet-vide">' + ico('i-pousse') + 'Le carnet est vierge. Chaque carte saisie s’y inscrit en tête ; la même carte saisie deux fois remonte et compte un exemplaire de plus.</li>';
  $('#valider').disabled = !lot.length;
}

export function ajouterAuLot(index) {
  const c = parIndex.get(index); if (!c) return false;
  const al = $('#alerte');
  const k = etat.lot.findIndex(function (l) { return l.index === index; });
  if (!KB.booster.accepte(etat.lot, 'n', k < 0)) {
    al.hidden = false; al.textContent = KB.booster.refus();
    return false;
  }
  al.hidden = true;
  const l = k >= 0 ? etat.lot.splice(k, 1)[0] : { index: index, n: 0 };
  l.n++;
  etat.lot.unshift(l);
  KB.effet('ajout');
  majLot(true);
  return true;
}
export function retirerDuLot(index) {
  const kk = etat.lot.findIndex(function (l) { return l.index === index; });
  if (kk >= 0) { etat.lot[kk].n--; if (!etat.lot[kk].n) etat.lot.splice(kk, 1); }
  $('#alerte').hidden = true;
  majLot(false);
}
export function validerLot() {
  if (!etat.lot.length) return;
  KB.ajouterLot(etat.lot.map(function (l) { return { index: l.index, qty: l.n, tirages: l.tirages }; }));
  let n = 0;
  etat.lot.slice().reverse().forEach(function (l) {
    const cv = parIndex.get(l.index);
    cv.qty += l.n; n += l.n; cv.lastAt = AUJOURDHUI; if (!cv.firstAt) cv.firstAt = AUJOURDHUI; cv.seq = ++etat.seq;
  });
  const lignes = etat.lot.length;
  etat.lot = [];
  rendre(lireAdresse(), true);
  noter('Lot validé : <b>' + pluriel(n, 'exemplaire', 'exemplaires') + '</b> sur ' + pluriel(lignes, 'ligne', 'lignes') + ', pressés dans l’herbier.');
}

function suggestions(q) {
  if (!q.trim()) return [];
  const m = q.trim().match(/^0*(\d+)\s*(\/\s*[A-Za-z0-9]*)?$/);
  const l = cartes.filter(function (c) { return correspond(c, q); });
  if (m) l.sort(function (a, b) { return (b.index === Number(m[1])) - (a.index === Number(m[1])) || a.index - b.index; });
  return l.slice(0, 6);
}

MONTER.ajout = function () {
  majLot(false);
  // La caméra récolte dans le même lot que la saisie.
  KB.lecteur.brancher({
    ajouter: function (c) { return ajouterAuLot(c.index) ? undefined : 'plein'; },
    retirer: function (c) { retirerDuLot(c.index); },
    ligne: function (c) { return etat.lot.find(function (l) { return l.index === c.index; }); },
    valider: validerLot
  });
  const champ = $('#champ-ajout'), ul = $('#sugg');
  let actif = 0, liste = [];
  function dessiner() {
    liste = suggestions(champ.value);
    if (!liste.length) { ul.hidden = true; champ.setAttribute('aria-expanded', 'false'); return; }
    actif = Math.min(actif, liste.length - 1);
    ul.innerHTML = liste.map(function (c, i) {
      return '<li role="presentation"><button type="button" class="sugg" role="option" id="sg-' + i + '" aria-selected="' + (i === actif) + '" data-act="ajouter-sugg" data-i="' + c.index + '">' +
        '<img src="' + src(c) + '" alt="" width="444" height="620"><span><b>' + esc(c.name) + '</b><small>' + c.number + ' · ' + esc(c.rarity) + '</small></span><em>' + (c.qty ? '×' + c.qty : 'nouvelle') + '</em></button></li>';
    }).join('');
    ul.hidden = false; champ.setAttribute('aria-expanded', 'true');
    champ.setAttribute('aria-activedescendant', 'sg-' + actif);
  }
  champ.addEventListener('input', function () { actif = 0; dessiner(); });
  champ.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' && liste.length) { e.preventDefault(); actif = (actif + 1) % liste.length; dessiner(); }
    else if (e.key === 'ArrowUp' && liste.length) { e.preventDefault(); actif = (actif - 1 + liste.length) % liste.length; dessiner(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (liste[actif]) { ajouterAuLot(liste[actif].index); champ.value = ''; dessiner(); } }
    else if (e.key === 'Escape') { champ.value = ''; dessiner(); }
  });
};
