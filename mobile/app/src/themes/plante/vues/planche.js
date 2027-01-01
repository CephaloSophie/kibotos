/** Une planche du classeur : ses poches, son résumé, sa navigation. */
import { $, esc, p3, reduit, src } from '../outils.js';
import { cachet, contour } from '../cachets.js';
import { cartesPage, etat, nbPages, resteTxt, serie, statutPage } from '../donnees.js';
import { majSol } from '../sol.js';

function poche(c, place) {
  if (c.qty) {
    return '<a class="poche pleine" href="#/carte/' + c.index + '" data-i="' + c.index + '" aria-label="' + libelleCarte(c) + '">' +
      '<img src="' + src(c) + '" alt="" width="444" height="620" draggable="false"><span class="bande b1"></span>' + (bandeTirage(c) || '<span class="bande b2"></span>') +
      (c.qty > 1 ? '<span class="qte">×' + c.qty + '</span>' : '') + KB.classeur.marque(c) + '</a>';
  }
  return '<a class="poche vide" href="#/carte/' + c.index + '" data-i="' + c.index + '"' + place + ' aria-label="n° ' + p3(c.index) + ', ' + esc(c.name) + ' : manquante">' + contour(c.index) +
    '<span class="vide-num">' + p3(c.index) + '</span><span class="vide-etiq"><small>à récolter</small><span>' + esc(c.name) + '</span></span>' + KB.classeur.marque(c) + '</a>';
}

export function planche(p) {
  const cs = cartesPage(p), st = statutPage(p), o = KB.objectifs.actif();
  const complete = st.statut === 'complete';
  const marque = complete && etat.marquer;
  const places = KB.classeur.pochettes(p), derniere = places.reduce(function (m, c, i) { return c ? i : m; }, -1);
  const html = places.map(function (c, k) {
    if (c) return poche(c, KB.classeur.poche(p, k));
    return '<div class="poche fin" aria-hidden="true"' + KB.classeur.poche(p, k) + '>' + (p === nbPages() && derniere >= 0 && k === derniere + 2 ? '<p class="fin-note">' + (o.cle ? 'Fin de l’objectif' : 'Fin de la série') + '</p>' : '') + '</div>';
  }).join('');
  const de = KB.classeur.plage(p), plage = de ? 'n° ' + p3(de.de) + '–' + p3(de.a) : 'aucune carte';
  return '<article class="planche courante' + (marque ? ' liseree' : '') + '" data-page="' + p + '" aria-label="Page ' + p + ' sur ' + nbPages() + ' : ' + st.owned + ' cartes sur ' + st.slots + (complete ? ', page complète' : '') + '">' +
    '<div class="poches" style="--cols:' + serie.binder.cols + '" data-cols="' + KB.classeur.colonnes() + '">' + html + '</div>' +
    '<footer class="planche-pied">' + (marque ? cachet(p) : '') +
    '<p class="etiq-herbier"><b>' + (o.cle ? esc(o.nom) : 'Herbier Kibôtos') + '</b><i>' + esc(serie.name) + '</i> · ' + KB.classeur.etiquette(p).replace(/page /i, 'p.\u00a0') + '<br>' + plage + '<s> · </s>' +
    (complete ? '<span class="ok">complète</span>' : cs.length ? st.owned + ' sur ' + st.slots : 'vide') + '</p></footer>' +
    '<span class="reflet" aria-hidden="true"></span></article>';
}

function resumePage(p) {
  const st = statutPage(p);
  return st.statut === 'complete' ? 'complète · ' + st.owned + '/' + st.slots : st.owned + '/' + st.slots + ' · ' + resteTxt(st.reste);
}

export function majNav() {
  const p = etat.page, nb = nbPages(), b = $('#cl-page');
  if (!b) return;
  b.innerHTML = '<b>' + KB.classeur.etiquette(p) + ' sur ' + KB.classeur.tome(nb).page + '</b><small>' + resumePage(p) + '</small>';
  b.setAttribute('aria-label', 'Page ' + p + ' sur ' + nb + ', ' + resumePage(p) + ' : ouvrir la carte des pages');
  $('#prec').disabled = p <= 1;
  $('#suiv').disabled = p >= nb;
  const pile = $('#pile'); if (pile) pile.dataset.reste = Math.min(2, nb - p);
  majSol();
}

export function arrivee(pl) {
  const c = $('.cachet', pl);
  if (c && !reduit()) { c.classList.remove('eclot'); void c.offsetWidth; c.classList.add('eclot'); }
}
/** Les tirages qui manquent à une carte qu'on a : la bande gommée qui la tient porte leur nom. */
export function bandeTirage(c) {
  const m = KB.objectifs.manque(c);
  if (!m.length) return '';
  // « Tampon (Professor Program) » ne tient pas sur la bande : le nom entier est sur la fiche.
  const court = m.length > 1 ? m.length + ' tirages' : m[0].split(' (')[0];
  return '<span class="bande due" data-kb-manque="' + c.index + '" title="' + esc('À trouver : ' + m.join(', ')) + '"><i>+ ' + esc(court) + '</i><i>+' + m.length + '</i></span>';
}

export function libelleCarte(c) {
  const m = KB.objectifs.manque(c);
  return esc(c.name + ', n° ' + p3(c.index) + (c.qty > 1 ? ', ' + c.qty + ' exemplaires' : '') + (m.length ? ', à trouver : ' + m.join(', ') : ''));
}
