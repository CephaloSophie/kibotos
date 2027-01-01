/** Les réglages du classeur. */
import { esc, ico, pluriel } from '../outils.js';
import { COLS, SERIE, aTrouver, nbPages, pageInfo, prochaineManquante, state } from '../donnees.js';

export function reglagesHTML() {
  const infos = []; for (let p = 1, np = nbPages(); p <= np; p++) infos.push(pageInfo(p));
  const n = { complete: 0, partielle: 0, vide: 0 };
  infos.forEach(function (i) { n[i.status]++; });
  const proch = prochaineManquante();
  const STAT = { complete: 'complète', partielle: 'incomplète', vide: 'vide' };
  const vign = infos.map(function (i) {
    let mini = '';
    KB.classeur.pochettes(i.page).forEach(function (c) { mini += '<i class="' + (!c ? 'x' : !c.qty ? 'v' : aTrouver(c) ? 'r' : '') + '"></i>'; });
    return '<button class="vignette ' + (i.status === 'complete' ? 'complete' : i.status === 'vide' ? 'vide' : '') + (i.page === state.page ? ' ici' : '') + '" type="button" data-page="' + i.page + '"' +
      (i.page === state.page ? ' aria-current="page"' : '') + ' aria-label="Page ' + i.page + ' : ' + i.owned + ' sur ' + i.slots + ', ' + STAT[i.status] + '">' +
      '<b>' + i.page + '</b><span class="mini" aria-hidden="true" style="--c:' + COLS + '">' + mini + '</span>' +
      '<span class="vignette-jauge" aria-hidden="true"><i style="--p:' + (i.owned / (i.slots || 1) * 100).toFixed(0) + '%"></i></span></button>';
  }).join('');
  return '<div class="fb-tete"><div><h2>Réglages du classeur</h2><span class="main">fiche n° ' + esc(SERIE.setNumber || SERIE.code) + ' — ' + esc(SERIE.name) + '</span></div>' +
      '<button class="fermer" type="button" data-action="fermer-feuille" aria-label="Fermer les réglages">' + ico('fermer') + '</button></div>' +
    '<label class="coche-ligne"><input type="checkbox" data-reglage="marquer"' + (state.marquer ? ' checked' : '') + '><span class="coche-case">' + ico('coche') + '</span>' +
      '<span class="coche-txt">Marquer les pages complètes<small>un coup de tampon « COMPLÈTE » sur la page</small></span></label>' +
    '<label class="coche-ligne"><input type="checkbox" data-reglage="noms"' + (state.noms ? ' checked' : '') + '><span class="coche-case">' + ico('coche') + '</span>' +
      '<span class="coche-txt">Écrire le nom des manquantes<small>au crayon, dans la pochette vide</small></span></label>' +
    '<div class="carte-pages-tete"><h3>Carte des pages</h3><p>' + pluriel(n.complete, 'complète', 'complètes') + ' · ' + pluriel(n.partielle, 'incomplète', 'incomplètes') + ' · ' + pluriel(n.vide, 'vide', 'vides') + '</p></div>' +
    '<div class="carte-pages">' + vign + '</div>' +
    '<div class="legende-pages" aria-hidden="true"><span><i style="background:#f3dcd4;box-shadow:0 0 0 1.3px #b0362b"></i>complète</span><span><i style="background:var(--creme);box-shadow:0 0 0 1.3px rgba(34,26,20,.55)"></i>incomplète</span><span><i style="box-shadow:inset 0 0 0 1.5px var(--crayon)"></i>vide</span><span>▪ pochette garnie</span>' + (infos.some(function (i) { return i.cards.some(function (c) { return c.qty && aTrouver(c); }); }) ? '<span><i class="demi"></i>tirage à trouver</span>' : '') + '</div>' +
    (proch ? '<button class="btn btn--encre btn-manquante" type="button" data-action="prochaine">' + ico('manquante') + '<span>Aller à la prochaine manquante<small>page ' + proch.page + ' · n° ' + proch.carte.index + ' ' + esc(proch.carte.name) + '</small></span></button>' : '<p class="main">Plus rien à trouver !</p>');
}
