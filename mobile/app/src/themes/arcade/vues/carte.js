/** La fiche d'une carte. */
import { dateFr, esc, eur, nums, pad, src } from '../outils.js';
import { BY, CARDS, FAVS, OBJ, pages } from '../donnees.js';
import { marqueTirage } from '../objectif.js';
import { ic } from '../sprites.js';
import { VIEWS } from '../registre.js';

VIEWS.carte = function (r) {
  const c = BY.get(r.card);
  const prev = OBJ.voisine(c, -1), next = OBJ.voisine(c, 1);
  const suite = OBJ.cartes().indexOf(c) < 0 ? CARDS : OBJ.cartes(), rang = suite.indexOf(c);
  const page = OBJ.page(c.index);
  const tirages = OBJ.tirages(c);
  const own = c.qty > 0;
  let pips = '';
  for (let i = 0; i < Math.min(c.qty, 10); i++) pips += '<i></i>';
  const favNames = FAVS.filter(function (f) { return c.favorites.indexOf(f.id) >= 0; });
  const isFav = favNames.length > 0;
  return '' +
    '<nav class="f-nav" aria-label="Cartes voisines">' +
      (prev ? '<a class="f-step" data-replace data-kb-carte="precedente" href="#/carte/' + prev.index + '" aria-label="Carte précédente : n° ' + prev.index + '">' + ic('gauche') + '<span>' + pad(prev.index) + '</span></a>' : '<span class="f-step off"></span>') +
      '<p class="f-pos"><span class="f-k">Profil</span><span>' + nums('Carte ' + (rang + 1) + ' sur ' + suite.length) + '</span></p>' +
      (next ? '<a class="f-step" data-replace data-kb-carte="suivante" href="#/carte/' + next.index + '" aria-label="Carte suivante : n° ' + next.index + '"><span>' + pad(next.index) + '</span>' + ic('droite') + '</a>' : '<span class="f-step off"></span>') +
    '</nav>' +
    '<h1 class="f-name">' + esc(c.name) + '</h1>' +
    '<div class="f-top">' +
      '<figure class="f-art' + (own ? '' : ' locked') + '"><img src="' + src(c) + '" alt="' + esc(c.name) + ', carte n° ' + c.number + '" width="63" height="88">' +
        (own ? '' : '<figcaption class="lock">' + ic('question') + '<span>Manquante</span></figcaption>') + '</figure>' +
      '<dl class="f-stats">' +
        '<div class="st"><dt>Numéro</dt><dd class="num">' + c.number + '</dd></div>' +
        '<div class="st"><dt>Valeur</dt><dd class="num yel">' + eur(c.price) + '</dd></div>' +
        '<div class="st"><dt>Exemplaires</dt><dd class="num" id="fQty">' + (own ? '×' + c.qty : '0') + '</dd>' + (OBJ.manque(c).length ? '<dd>' + marqueTirage(c) + '</dd>' : own ? '<dd class="pips" aria-hidden="true">' + pips + '</dd>' : '') + '</div>' +
        '<div class="st"><dt>Rareté</dt><dd class="rar">' + esc(c.rarity) + '</dd></div>' +
      '</dl>' +
    '</div>' +
    '<div class="f-actions">' +
      '<button type="button" class="btn btn-yel" data-act="add-copy">' + ic('plus') + '<span>Ajouter un exemplaire</span></button>' +
      '<button type="button" class="btn btn-fav' + (isFav ? ' on' : '') + '" data-act="fav-toggle" aria-pressed="' + isFav + '">' + ic('coeur') + '<span>Favori</span></button>' +
    '</div>' +
    (tirages.length ? '<button type="button" class="tirages" data-kb="tirages:' + c.index + '" aria-haspopup="dialog"><span class="ti-k">Tirages</span><span class="ti-l">' +
      tirages.map(function (x) { return '<span class="ti' + (x.manque ? ' manque-ici' : x.n ? ' la' : '') + '">' + (x.manque ? ic('tirage') : '') + '<span>' + esc(x.nom) + '</span><b>' + (x.manque ? 'à trouver' : x.n ? '×' + x.n : 'aucun') + '</b></span>'; }).join('') +
      '</span>' + ic('droite', 'ti-go') + '</button>' : '') +
    ((c.qtyTotale || c.qty) ? '<div class="f-actions f-actions--seul"><button type="button" class="btn ceder" data-kb="ceder:' + c.index + '" aria-haspopup="dialog">' + ic('echange') + '<span>Échanger, donner, vendre…</span></button></div>' : '') +
    '<dl class="f-more">' +
      '<div><dt>Illustration</dt><dd>' + esc(c.illustrator) + '</dd></div>' +
      '<div><dt>Première arrivée</dt><dd>' + nums(dateFr(c.firstAt)) + '</dd></div>' +
      '<div><dt>Dernière arrivée</dt><dd>' + nums(dateFr(c.lastAt)) + '</dd></div>' +
      '<div><dt>Favoris</dt><dd>' + (favNames.length ? favNames.map(function (f) { return '<span class="chip">' + ic('coeur') + esc(f.name) + '</span>'; }).join(' ') : 'Dans aucune liste') + '</dd></div>' +
      (page ? '<div><dt>Classeur</dt><dd><a class="lnk" href="#/classeur/' + page + '">' + nums('Page ' + page + ' sur ' + pages() + ', pochette ' + KB.classeur.place(c).pochette) + '</a></dd></div>' : '') +
    '</dl>';
};
