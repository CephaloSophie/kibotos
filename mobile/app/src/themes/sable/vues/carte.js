/** La fiche d'une carte. */
import { K, dateCourte, esc, eur, ic, n3, src } from '../outils.js';
import { BUT, parIndex } from '../donnees.js';
import { ligneReg } from './ajout.js';
import { scene } from '../page.js';

export function vueCarte(i) {
  const c = parIndex.get(i), prec = BUT.voisine(c, -1), suiv = BUT.voisine(c, 1);
  const tirages = BUT.tirages(c), page = BUT.page(i);
  let tailles = '';
  if (c.qty) {
    let w = 0, traits = '';
    for (let k = 0; k < Math.min(c.qty, 15); k++) {
      const grp = Math.floor(k / 5), pos = k % 5, x0 = grp * 26;
      if (pos < 4) traits += '<path d="M' + (x0 + 3 + pos * 5) + ' 3v16"/>';
      else traits += '<path d="M' + (x0 + 0) + ' 15 ' + (x0 + 22) + ' 6"/>';
      w = x0 + 24;
    }
    tailles = '<svg class="entailles" width="' + w + '" height="22" viewBox="0 0 ' + w + ' 22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">' + traits + '</svg>';
  }
  const fav = K.favorites[0];
  const dansCoeur = !!fav && c.favorites.indexOf(fav.id) >= 0;
  const h = '<section class="vue vue-carte">' +
    '<div class="barre-fiche"><a class="retour" href="' + KB.retourFiche().hash + '" data-kb="retour">' + ic('retour') + esc(KB.retourFiche().libelle) + '</a>' +
    '<div class="fleches">' +
    (prec ? '<a class="rond" href="#/carte/' + prec.index + '" data-kb-carte="precedente" aria-label="Carte précédente : ' + n3(prec) + '">' + ic('prec') + '</a>' : '') +
    (suiv ? '<a class="rond" href="#/carte/' + suiv.index + '" data-kb-carte="suivante" aria-label="Carte suivante : ' + n3(suiv) + '">' + ic('suiv') + '</a>' : '') +
    '</div></div>' +
    '<div class="scene-carte"><div class="carte-debout' + (c.qty ? '' : ' manque') + '"><span class="ombre-longue" aria-hidden="true"></span>' +
    '<img src="' + src(c) + '" alt="' + esc(c.name) + ', carte ' + c.number + '" width="630" height="880">' +
    (c.qty ? '' : '<span class="etiquette-manque">Manquante</span>') + '</div></div>' +
    '<p class="fiche-num">' + esc(c.number) + '</p><h1 class="fiche-nom">' + esc(c.name) + '</h1><p class="fiche-rarete">' + esc(c.rarity) + '</p>' +
    '<div class="fiche-actions"><button type="button" class="pierre pierre-soleil" data-action="ajouter-ex">' + ic('plus') + 'Ajouter un exemplaire</button>' +
    '<button type="button" class="pierre" data-action="favori" aria-pressed="' + dansCoeur + '">' + ic('coeur') + 'Favori</button></div>' +
    ((c.qtyTotale || c.qty) ? '<div class="fiche-actions"><button type="button" class="pierre ceder" data-kb="ceder:' + c.index + '" aria-haspopup="dialog">' + ic('echanges') + 'Échanger, donner, vendre…</button></div>' : '') +
    '<dl class="registre">' +
    ligneReg('Exemplaires', tailles + '<span>' + c.qty + '</span>') +
    (tirages.length ? '<div class="reg-tirages"><dt>Tirages</dt><dd><button type="button" data-kb="tirages:' + c.index + '" aria-haspopup="dialog" aria-label="Tirages : ' +
      tirages.map(function (t) { return esc(t.nom) + ', ' + (t.n ? t.n : t.manque ? 'à trouver' : 'aucun'); }).join(' ; ') + '. Modifier">' +
      '<span class="tirages">' + tirages.map(function (t) { return '<span class="tirage' + (t.n ? ' tirage--la' : '') + '">' + esc(t.nom) + ' <b>' + (t.n ? '×' + t.n : t.manque ? 'à trouver' : '–') + '</b></span>'; }).join('') + '</span>' + ic('suiv') + '</button></dd></div>' : '') +
    ligneReg('Valeur', eur.format(c.price)) +
    ligneReg('Rareté', esc(c.rarity), true) +
    ligneReg('Illustrateur', esc(c.illustrator), true) +
    ligneReg('Première arrivée', dateCourte(c.firstAt)) +
    ligneReg('Dernière arrivée', dateCourte(c.lastAt)) +
    (page ? ligneReg('Page du classeur', '<a class="lien-page" href="#/classeur/' + page + '">page ' + page + '</a>') : '') +
    '</dl>' +
    '<div class="bloc-titre" style="margin-top:28px"><h2>Favoris</h2><p>listes de cette carte</p></div>' +
    '<div class="listes">' + K.favorites.map(function (l) {
      const on = c.favorites.indexOf(l.id) >= 0;
      return '<button type="button" class="galet" aria-pressed="' + on + '" aria-checked="' + on + '" data-action="liste-carte" data-v="' + l.id + '">' + ic(on ? 'coche' : 'plus') + esc(l.name) + '</button>';
    }).join('') + '</div>' +
    '</section>';
  scene.innerHTML = h;
}
