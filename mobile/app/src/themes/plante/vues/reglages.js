/** Les pages du classeur et ses réglages. */
import { $, esc, ico, p3, pluriel, reduit } from '../outils.js';
import { aTrouver, etat, nbPages, prochaineATrouver, serie, statutPage } from '../donnees.js';
import { MINI_FLEUR } from '../fleurs.js';
import { majParam } from '../adresse.js';

function bilanPages() {
  let c = 0, i = 0, v = 0;
  for (let p = 1; p <= nbPages(); p++) { const s = statutPage(p).statut; if (s === 'complete') c++; else if (s === 'vide') v++; else i++; }
  return { c: c, i: i, v: v };
}

export function ouvrirReglages(depuisAdresse) {
  const b = bilanPages();
  const pm = prochaineATrouver(etat.page);
  let cases = '';
  for (let p = 1; p <= nbPages(); p++) {
    const st = statutPage(p), cs = KB.classeur.pochettes(p);
    let mat = '';
    for (let k = 0; k < cs.length; k++) mat += '<i class="' + (!cs[k] ? 'x' : !aTrouver(cs[k]) ? 'p' : cs[k].qty ? 'd' : '') + '"></i>';
    const lib = st.statut === 'complete' ? 'complète' : st.statut === 'vide' ? 'vide' : 'incomplète';
    cases += '<button type="button" class="cp ' + st.statut + '" data-act="aller" data-page="' + p + '"' + (p === etat.page ? ' aria-current="page"' : '') +
      ' aria-label="Page ' + p + ' : ' + lib + ', ' + st.owned + ' sur ' + st.slots + '">' +
      '<span class="cp-mat" aria-hidden="true" style="--c:' + serie.binder.cols + '">' + mat + '</span><span class="cp-num">' + p + '</span><span class="cp-ct">' + st.owned + '/' + st.slots + '</span>' +
      '<span class="cp-jauge" aria-hidden="true"><i style="width:' + Math.round(st.owned / (st.slots || 1) * 100) + '%"></i></span>' +
      (st.statut === 'complete' ? MINI_FLEUR : '') + '</button>';
  }
  const html = '<div class="volet-fond" data-act="fermer-volet"></div>' +
    '<section class="volet" role="dialog" aria-modal="true" aria-labelledby="reg-titre">' +
    '<header class="volet-tete"><div><h2 id="reg-titre">Les pages du classeur</h2><p>' + esc(serie.name) + ' · ' + serie.binder.rows + ' × ' + serie.binder.cols + ' pochettes</p></div>' +
    '<button class="btn-rond" type="button" data-act="fermer-volet" aria-label="Fermer les réglages">' + ico('i-fermer') + '</button></header>' +
    '<section><button type="button" class="coche" role="checkbox" aria-checked="' + etat.marquer + '" data-act="marquer"><span class="coche-boite">' + ico('i-coche') + '</span>' +
    '<span><b>Marquer les pages complètes</b><small>Une fleur pressée, en cachet, sur chaque planche garnie.</small></span></button></section>' +
    '<section><h3>Carte des pages</h3><p class="carte-pages-bilan"><b>' + pluriel(b.c, 'complète', 'complètes') + '</b> · ' + pluriel(b.i, 'incomplète', 'incomplètes') + ' · ' + pluriel(b.v, 'vide', 'vides') +
    (KB.objectifs.cartes().some(function (c) { return KB.objectifs.manque(c).length; }) ? '<small>Case à demi pleine : la carte est là, un tirage reste à trouver.</small>' : '') + '</p>' +
    '<div class="carte-pages">' + cases + '</div></section>' +
    (pm ? '<section><button type="button" class="btn mousse btn-manquante" data-act="manquante">' + ico('i-manquante', 'grand') + '<span><b>Aller à la prochaine ' + (KB.objectifs.actif().cle ? 'à trouver' : 'manquante') + '</b><small>n° ' + p3(pm.carte.index) + ' · ' + esc(pm.carte.name) + ' — page ' + pm.page + '</small></span></button></section>' : '') +
    '</section>';
  $('#volets').innerHTML = html;
  document.body.classList.add('fige');
  if (!depuisAdresse) majParam('reglages', true);
  if (!depuisAdresse) setTimeout(function () { const x = $('.volet .btn-rond'); if (x) x.focus({ preventScroll: true }); }, 50);
}

export function fermerVolet(puis) {
  const v = $('.volet'), f = $('.volet-fond');
  if (!v) { if (puis) puis(); return; }
  majParam('reglages', false);
  document.body.classList.remove('fige');
  if (reduit()) { $('#volets').innerHTML = ''; if (puis) puis(); return; }
  v.classList.add('sort'); if (f) f.style.opacity = '0';
  setTimeout(function () { $('#volets').innerHTML = ''; if (puis) puis(); }, 230);
}
