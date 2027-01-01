/** La fiche d'une carte. */
import { K, dateFr, esc, eur, ico, p3, pluriel, src } from '../outils.js';
import { FAV1, parIndex, serie } from '../donnees.js';
import { BANDES } from '../cachets.js';
import { VUES } from './registre.js';
import { ligne } from './accueil.js';

VUES.carte = function (a) {
  const c = parIndex.get(parseInt(a.arg, 10));
  const prev = KB.objectifs.voisine(c, -1), next = KB.objectifs.voisine(c, 1);
  const tirages = KB.objectifs.tirages(c), page = KB.objectifs.page(c.index);
  const estFav = c.favorites.indexOf(FAV1) >= 0;
  const listes = K.favorites.filter(function (f) { return c.favorites.indexOf(f.id) >= 0; });
  return '' +
    '<nav class="fiche-nav" aria-label="Parcourir les fiches">' +
    '<a class="retour" href="' + KB.retourFiche().hash + '" data-kb="retour">' + ico('i-prec') + esc(KB.retourFiche().libelle) + '</a>' +
    '<div class="duo">' +
    (prev ? '<a class="btn-rond" href="#/carte/' + prev.index + '" data-kb-carte="precedente" aria-label="Fiche précédente : n° ' + p3(prev.index) + '">' + ico('i-prec') + '</a>' : '') +
    (next ? '<a class="btn-rond" href="#/carte/' + next.index + '" data-kb-carte="suivante" aria-label="Fiche suivante : n° ' + p3(next.index) + '">' + ico('i-suiv') + '</a>' : '') +
    '</div></nav>' +
    '<div class="fiche-scene' + (c.qty ? '' : ' absente') + '"><span class="monture"><img src="' + src(c) + '" alt="' + esc(c.name) + ', carte n° ' + c.number + '" width="444" height="620">' + BANDES + '</span>' +
    (c.qty > 1 ? '<span class="qte" aria-hidden="true">×' + c.qty + '</span>' : '') +
    (c.qty ? '' : '<span class="tampon-absente">À récolter</span>') + '</div>' +
    '<div class="fiche-id"><p class="surtitre">Spécimen n° ' + p3(c.index) + ' · ' + esc(serie.name) + '</p><h1 class="titre">' + esc(c.name) + '</h1>' +
    '<p>' + c.number + ' · ' + esc(c.rarity) + ' · ' + (c.qty ? pluriel(c.qty, 'exemplaire', 'exemplaires') : 'manquante') + '</p></div>' +
    '<div class="fiche-actions">' +
    '<button type="button" class="btn fleuri" data-act="un-de-plus" data-i="' + c.index + '">' + ico('i-plus') + 'Ajouter un exemplaire</button>' +
    '<button type="button" class="btn" data-act="favori" data-i="' + c.index + '" aria-pressed="' + estFav + '">' + ico('i-favori') + 'Favori</button>' +
    '</div>' +
    (tirages.length ? '<button type="button" class="tirages" data-kb="tirages:' + c.index + '" aria-haspopup="dialog"><b>Tirages</b><span>' +
      tirages.map(function (t) { return '<span class="tirage' + (t.n ? ' la' : t.manque ? ' du' : '') + '">' + ico(t.n ? 'i-coche' : 'i-graine', 'petit') + esc(t.nom) + ' <em>' + (t.n ? '×' + t.n : t.manque ? 'à trouver' : 'aucun') + '</em></span>'; }).join('') +
      '</span>' + ico('i-chevron', 'chevron') + '</button>' : '') +
    ((c.qtyTotale || c.qty) ? '<div class="fiche-actions"><button type="button" class="btn ceder" data-kb="ceder:' + c.index + '" aria-haspopup="dialog">' + ico('i-echanges') + 'Échanger, donner, vendre…</button></div>' : '') +
    '<section class="etiq-specimen" aria-labelledby="t-etiq"><h2 id="t-etiq">Herbier Kibôtos · étiquette</h2><dl>' +
    ligne('Nom', '<span class="serif-i">' + esc(c.name) + '</span>') +
    ligne('Numéro', c.number) +
    ligne('Rareté', esc(c.rarity)) +
    ligne('Illustrateur', esc(c.illustrator)) +
    ligne('Valeur', eur(c.price), 'valeur') +
    ligne('Exemplaires', c.qty ? '×' + c.qty : 'aucun') +
    ligne('Récoltée le', dateFr(c.firstAt)) +
    ligne('Dernier ajout', dateFr(c.lastAt)) +
    ligne('Favoris', listes.length ? '<span class="fav-liste">' + listes.map(function (f) { return '<span><i style="--c:' + f.color + '"></i>' + esc(f.name) + '</span>'; }).join('') + '</span>' : 'aucune liste') +
    '</dl></section>' +
    (page ? '<a class="btn voir-classeur" href="#/classeur/' + page + '">' + ico('i-classeur') + 'Voir dans le classeur · page ' + page + '</a>' : '');
};
