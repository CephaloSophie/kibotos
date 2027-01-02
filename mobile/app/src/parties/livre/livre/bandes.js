/** Téléphone debout, une page laisse de la place dessus et dessous : le titre du classeur, et le fil de ses pages. */
import { titre } from './pages.js';

const KB = window.KB, C = KB.classeur, esc = KB.esc;
/** En dessous, la bande serait plus serrée que ce qu'elle dit. */
const AIR_MIN = 66;

export function htmlBandes() {
  return '<div class="bande bande--titre" aria-hidden="true"><h2>' + esc(titre()) + '</h2><p></p></div>' +
    '<div class="bande bande--fil" aria-hidden="true"><div class="fil"></div><p></p></div>';
}

/** `air` : la hauteur libre au-dessus du classeur, et autant dessous. */
export function mesurerBandes(racine, air) {
  racine.toggleAttribute('data-air', air >= AIR_MIN);
  racine.style.setProperty('--air', Math.floor(air) + 'px');
}

export function direBandes(racine, ici) {
  if (!racine.hasAttribute('data-air')) return;
  const o = KB.objectifs.actif(), t = C.tome(ici[0]), combien = { complete: 0, partielle: 0, vide: 0 }, fil = [];
  for (let p = t.premiere; p <= t.derniere; p += 1) {
    const s = C.etat(p).statut;
    combien[s] += 1;
    fil.push('<i class="' + s + (ici.indexOf(p) < 0 ? '' : ' ici') + '"></i>');
  }
  const dit = function (n, un, plusieurs) { return n ? '<span>' + n + ' ' + (n > 1 ? plusieurs : un) + '</span>' : ''; };
  racine.querySelector('.bande--titre p').innerHTML = (o.cle ? esc(o.nom) + ' · ' : '') + '<b>' + o.owned + '</b> sur ' + o.total + ' · <b>' + Math.floor(o.pct) + ' %</b>';
  racine.querySelector('.fil').innerHTML = fil.join('');
  racine.querySelector('.fil').dataset.long = fil.length > 40 ? '' : 'non';
  racine.querySelector('.bande--fil p').innerHTML = dit(combien.complete, 'page complète', 'pages complètes') + dit(combien.partielle, 'en cours', 'en cours') + dit(combien.vide, 'vide', 'vides');
}
