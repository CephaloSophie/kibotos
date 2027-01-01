/** La fiche d'une carte. */
import { AUJOURDHUI, K, clamp, dateFr, esc, eur, ico, pad3, src } from '../outils.js';
import { cartes, objectifs, parIndex } from '../donnees.js';
import { LIEUX, fmtProf } from '../lieux.js';
import { bulle } from '../eau.js';

export function ecranCarte(el, r) {
  const c = parIndex.get(clamp(r.param || 1, 1, cartes.length));
  const prec = objectifs.voisine(c, -1), suiv = objectifs.voisine(c, 1);
  // Au bout de l'objectif, pas de bouton : le balayage du noyau n'y trouve rien à toucher.
  function lienVoisine(v, sens) {
    if (!v) return '';
    return '<a class="scene__nav scene__nav--' + sens.charAt(0) + '" href="#/carte/' + v.index + '" data-kb-carte="' + sens + '" aria-label="Carte ' + (sens === 'suivante' ? sens : 'précédente') + ', n° ' + pad3(v.index) + '">' + ico(sens === 'suivante' ? 'i-suiv' : 'i-prec') + '</a>';
  }
  function ligneTirages() {
    const tirages = objectifs.tirages(c);
    if (!tirages.length) return '';
    return '<div class="pleine-largeur"><dt>Tirages</dt><dd><button type="button" class="tirages" data-kb="tirages:' + c.index + '" aria-haspopup="dialog">' +
      tirages.map(function (t) {
        return '<span class="tirage' + (t.n ? '' : t.manque ? ' tirage--manque' : ' tirage--sans') + '">' + esc(t.nom) + ' <b class="num">' + (t.n ? '×' + t.n : t.manque ? 'à trouver' : 'aucun') + '</b></span>';
      }).join('') + ico('i-suiv') + '</button></dd></div>';
  }
  function rendre() {
    const manque = c.qty === 0, fav = c.favorites.indexOf(K.favorites[0].id) >= 0;
    let bulles = ''; for (let i = 0; i < Math.min(c.qty, 12); i++) bulles += '<i></i>';
    const rt = KB.retourFiche(), plus = LIEUX[rt.nom] && LIEUX[rt.nom].prof > LIEUX.carte.prof;
    el.innerHTML = '<div class="fiche-tete"><a class="remonter" href="' + rt.hash + '" data-kb="retour">' + ico(plus ? 'i-plonger' : 'i-retour') + (plus ? 'Redescendre ' : 'Remonter ') + rt.vers + '</a>' +
      '<span class="sonde">' + ico('i-sonde') + '<span class="vh">Profondeur : </span><span class="sonde__m" data-prof="40">' + fmtProf(40) + '</span></span></div>' +
      '<div class="scene">' +
        lienVoisine(prec, 'precedente') +
        '<div class="specimen' + (manque ? ' specimen--manque' : '') + '"><img src="' + src(c) + '" alt="Carte ' + esc(c.name) + ', n° ' + c.number + '" decoding="async">' +
          '<div class="specimen__lumiere" aria-hidden="true"></div>' + (manque ? '<div class="specimen__manque"><span>manquante</span></div>' : '') + '</div>' +
        lienVoisine(suiv, 'suivante') +
      '</div>' +
      '<article class="cartel" aria-labelledby="nom-carte">' +
        '<p class="cartel__no num">N° ' + c.number + ' <span class="rarete">' + esc(c.rarity) + '</span></p>' +
        '<h1 id="nom-carte">' + esc(c.name) + '</h1>' +
        '<dl>' +
          '<div><dt>Valeur</dt><dd class="gros num">' + eur(c.price) + '</dd></div>' +
          '<div><dt>Exemplaires</dt><dd class="gros num">' + (manque ? '0<small>manquante</small>' : '×' + c.qty + (c.qty > 1 ? '<small>' + eur(c.price * c.qty) + '</small>' : '')) + '</dd>' + (bulles ? '<div class="bulles-qte" aria-hidden="true">' + bulles + '</div>' : '') + '</div>' +
          ligneTirages() +
          '<div class="pleine-largeur"><dt>Illustrateur</dt><dd>' + esc(c.illustrator) + '</dd></div>' +
          '<div class="pleine-largeur"><dt>Arrivée</dt><dd>' + (c.firstAt ? 'premier exemplaire le ' + dateFr(c.firstAt) + (c.lastAt && c.lastAt !== c.firstAt ? ', dernier le ' + dateFr(c.lastAt) : '') : 'pas encore remontée') + '</dd></div>' +
          '<div class="pleine-largeur"><dt>Favoris</dt><dd><div class="listes-fav" role="group" aria-label="Listes de favoris">' +
            K.favorites.map(function (f) { return '<button type="button" data-liste="' + f.id + '" aria-pressed="' + (c.favorites.indexOf(f.id) >= 0) + '" style="--c:' + f.color + '"><i aria-hidden="true"></i>' + esc(f.name) + '</button>'; }).join('') +
          '</div></dd></div>' +
        '</dl>' +
      '</article>' +
      '<div class="actions">' +
        '<button type="button" class="bouton-plein" data-act="ajouter">' + ico('i-plus') + 'Ajouter un exemplaire</button>' +
        '<button type="button" class="bouton-ligne" data-act="favori" aria-pressed="' + fav + '">' + ico(fav ? 'i-favori-plein' : 'i-favori') + 'Favori</button>' +
      '</div>' +
      ((c.qtyTotale || c.qty) ? '<div class="actions"><button type="button" class="bouton-ligne ceder" data-kb="ceder:' + c.index + '" aria-haspopup="dialog">' + ico('i-echanges') + 'Échanger, donner, vendre…</button></div>' : '');
  }
  rendre();
  el.addEventListener('click', function (e) {
    const b = e.target.closest('button');
    if (!b) return;
    const y = el.scrollTop;
    if (b.dataset.act === 'ajouter') {
      KB.ajouterExemplaire(c);
      c.qty++; c.lastAt = AUJOURDHUI; if (!c.firstAt) c.firstAt = AUJOURDHUI;
      rendre(); el.scrollTop = y;
      bulle('Un exemplaire de ' + c.name + ' remonte : ×' + c.qty + '.');
    } else if (b.dataset.act === 'favori' || b.dataset.liste) {
      if (!KB.peutFavori(c)) return;
      const id = b.dataset.liste || K.favorites[0].id, f = K.favorites.find(function (x) { return x.id === id; });
      const k = c.favorites.indexOf(id);
      KB.favori(c, id, k < 0);
      if (k >= 0) c.favorites.splice(k, 1); else c.favorites.push(id);
      rendre(); el.scrollTop = y;
      bulle(k >= 0 ? 'Retirée de « ' + f.name + ' ».' : 'Ajoutée à « ' + f.name + ' ».');
    }
  });
  // Le balayage d'une carte à l'autre vient du noyau (data-kb-carte), sur toute la fiche.
  return {
    maj: function (r2) { return r2.param === c.index; },
    sens: function (r2) { return prec && r2.param === prec.index ? -1 : 1; },
    touche: function (e) {
      const vers = e.key === 'ArrowRight' ? suiv : e.key === 'ArrowLeft' ? prec : null;
      if (vers) location.hash = '#/carte/' + vers.index;
      return !!vers;
    }
  };
}
