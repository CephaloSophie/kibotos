/** La fiche d'une carte. */
import { K, dateFr, esc, eur, hasard, ico, pastel, src } from '../outils.js';
import { FAV1, byIndex } from '../donnees.js';
import { VUES } from '../registre.js';

function batons(n) {
  // Quatre paquets de cinq au plus : au-delà, le chiffre écrit à côté dit le compte.
  let out = '';
  const g = Math.min(4, Math.ceil(n / 5));
  for (let i = 0; i < g; i++) {
    const k = Math.min(5, n - i * 5);
    let d = '';
    for (let j = 0; j < Math.min(k, 4); j++) d += 'M' + (4 + j * 5) + ' 3l' + ((hasard(i * 7 + j) - 0.5) * 1.4).toFixed(1) + ' 13';
    if (k === 5) d += 'M1 13 22 5';
    out += '<svg viewBox="0 0 26 18" aria-hidden="true"><path class="f" d="' + d + '"/></svg>';
  }
  return '<span class="batons">' + out + (n > 20 ? '<small class="batons-plus">…</small>' : '') + '</span>';
}
VUES.carte = {
  html: function (r) {
    const c = byIndex.get(r.carte), page = KB.objectifs.page(c.index);
    const coeur = !!FAV1 && c.favorites.indexOf(FAV1.id) >= 0;
    const arrivee = c.firstAt ? (c.firstAt === c.lastAt ? dateFr(c.firstAt, true) : dateFr(c.firstAt) + ' → ' + dateFr(c.lastAt, true)) : '—';
    return '' +
      '<div class="fiche-barre"><a class="lien-retour" href="' + KB.retourFiche().hash + '" data-kb="retour">' + ico('retour') + esc(KB.retourFiche().libelle) + '</a>' +
        '<div class="fiche-nav">' + versVoisine(c, -1, 'precedente', 'Carte précédente', 'prec') + versVoisine(c, 1, 'suivante', 'Carte suivante', 'suiv') + '</div></div>' +
      '<div class="fiche-scene">' +
        '<button class="fiche-carte' + (c.qty ? '' : ' manquante') + '" type="button" data-action="loupe" aria-label="Voir ' + esc(c.name) + ' en grand">' +
          '<span class="washi washi--sauge"></span><span class="washi washi--moutarde"></span>' +
          '<span class="tuile-img"><img src="' + src(c) + '" alt="' + esc(c.name) + ', carte n° ' + c.number + '"></span>' +
          (c.qty > 1 ? '<span class="pastille">×' + c.qty + '</span>' : '') +
          (coeur ? ico('coeur', 'coeur-colle') : '') +
        '</button>' +
      '</div>' +
      '<div class="fiche-actions">' +
        '<button class="btn btn--encre" type="button" data-action="plus1">' + ico('plus') + 'Ajouter un exemplaire</button>' +
        '<button class="btn btn-coeur" type="button" data-action="favori" aria-pressed="' + coeur + '">' + ico('coeur') + 'Favori</button>' +
      '</div>' +
      ((c.qtyTotale || c.qty) ? '<div class="fiche-actions"><button class="btn ceder" type="button" data-kb="ceder:' + c.index + '" aria-haspopup="dialog">' + ico('echanges') + 'Échanger, donner, vendre…</button></div>' : '') +
      '<section class="herbier" aria-label="Fiche de la carte">' +
        '<div class="herbier-tete"><h1>' + esc(c.name) + '</h1><p class="herbier-num">N° ' + c.number + '</p><span class="rarete">' + esc(c.rarity) + '</span></div>' +
        '<dl>' +
          '<dt>exemplaires</dt><dd>' + (c.qty ? '<span class="chiffre" style="font-size:20px">' + c.qty + '</span>' + batons(c.qty) : 'aucun <small>— elle manque au classeur</small>') + '</dd>' +
          tiragesHTML(c) +
          '<dt>valeur</dt><dd>' + eur(c.price) + ' <small>l’unité' + (c.qty > 1 ? ' · ' + eur(c.price * c.qty) + ' les ' + c.qty : '') + '</small></dd>' +
          '<dt>rareté</dt><dd>' + esc(c.rarity) + '</dd>' +
          '<dt>illustration</dt><dd>' + esc(c.illustrator) + '</dd>' +
          '<dt>arrivée</dt><dd>' + arrivee + '</dd>' +
          '<dt>favoris</dt><dd><div class="listes">' + K.favorites.map(function (f) {
            const on = c.favorites.indexOf(f.id) >= 0;
            return '<button class="liste" type="button" data-liste="' + f.id + '" aria-pressed="' + on + '" style="--l:' + pastel(f.color) + '">' + ico('coeur') + esc(f.name) + '</button>';
          }).join('') + '</div></dd>' +
        '</dl>' +
      '</section>' +
      (page ? '<p class="main note-fiche">Page ' + page + ' du classeur, pochette ' + KB.classeur.place(c).pochette + '.</p>' : '');
  }
};
/** La flèche vers la carte d'à côté, dans l'objectif ; éteinte au bout. */
function versVoisine(c, sens, cote, libelle, icone) {
  const v = KB.objectifs.voisine(c, sens);
  return v ? '<a class="btn" href="#/carte/' + v.index + '" data-kb-carte="' + cote + '" aria-label="' + libelle + ', n° ' + v.index + '">' + ico(icone) + '</a>'
    : '<button class="btn" type="button" disabled aria-label="' + libelle + '">' + ico(icone) + '</button>';
}
function tiragesHTML(c) {
  const l = KB.objectifs.tirages(c);
  if (!l.length) return '';
  return '<dt>tirages</dt><dd><button class="tirages" type="button" data-kb="tirages:' + c.index + '" aria-haspopup="dialog">' + l.map(function (t) {
    return '<span class="tirage' + (t.manque ? ' tirage--manque' : '') + '">' + esc(t.nom) + ' <b>' + (t.n ? '×' + t.n : t.manque ? 'à trouver' : 'aucun') + '</b></span>';
  }).join('') + '</button></dd>';
}
