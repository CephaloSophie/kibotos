/** La surface : où en est la série. */
import { K, dateCourte, esc, eur, ico, nb, src } from '../outils.js';
import { cartes, objectifs, serieReelle, totaux } from '../donnees.js';
import { tete } from '../lieux.js';
import { echelleSVG, graphiqueSondes, isobathes } from './sondes.js';
import { prochaineManquante } from './classeur.js';

export function ecranAccueil(el) {
  const t = totaux(), o = objectifs.actif(), choix = objectifs.liste().length > 0;
  const possedees = cartes.filter(function (c) { return c.qty > 0; });
  const chere = possedees.slice().sort(function (a, b) { return b.price - a.price || a.index - b.index; })[0];
  const repetee = possedees.slice().sort(function (a, b) { return b.qty - a.qty || b.price - a.price || a.index - b.index; })[0];
  const derniere = possedees.slice().sort(function (a, b) { return (b.lastAt || '').localeCompare(a.lastAt || '') || (b.firstAt || '').localeCompare(a.firstAt || '') || b.index - a.index; })[0];
  // Groupé par tranches au-delà de 8 exemplaires (KB.repartition) : une sonde par quantité ne tient plus.
  const hist = KB.repartition(possedees).map(function (d) { return { n: d.court, long: d.long, v: d.n }; });
  const prochaine = prochaineManquante(0);

  function tresor(c, k, v, i) {
    return '<a class="tresor" href="#/carte/' + c.index + '" style="--i:' + i + '">' +
      '<span class="tresor__img"><img src="' + src(c) + '" alt="" decoding="async"></span>' +
      '<span class="tresor__k">' + k + '</span><span class="tresor__n">' + esc(c.name) + '</span><span class="tresor__v">' + v + '</span></a>';
  }

  // Le grand chiffre est celui de l'objectif : il en porte le nom, et l'ouvre.
  const progression = '<span class="hero__pct num">' + Math.floor(o.pct) + '<small> %</small></span>' +
    '<span class="hero__label">' + (choix ? esc(o.nom) + ico('i-suiv') : 'progression') + '</span>';

  const ici = K.mesClasseurs.find(function (x) { return x.courant; }) || K.mesClasseurs[0];
  el.innerHTML = tete('accueil') +
    '<button type="button" class="classeur-affiche" data-kb="choisir-classeur" aria-haspopup="dialog">' +
      '<span class="ca-dos" aria-hidden="true" style="background:' + ici.fond + ';color:' + ici.couverture.ink + '">' + esc(serieReelle.code) + '</span>' +
      '<span class="ca-txt"><small>Classeur affiché' + (serieReelle.accueil === K.niveau ? ' · celui de l’accueil' : '') + '</small><b>' + esc(K.niveauTitre) + '</b></span>' +
      '<span class="ca-go">Changer' + ico('i-suiv') + '</span></button>' +
    '<div class="hero">' +
      '<div class="hero__txt">' +
        '<h1 class="kicker">Tableau de bord</h1>' +
        (choix
          ? '<button type="button" class="hero__but" data-kb="objectifs" aria-haspopup="dialog" aria-label="' + Math.floor(o.pct) + ' %, ' + esc(o.nom) + ' : changer d’objectif">' + progression + '</button>'
          : '<p class="hero__but">' + progression + '</p>') +
        '<p class="hero__diff"><b class="num">' + o.owned + '</b><span>/ ' + o.total + ' <strong>' + (o.total > o.cartes ? 'cartes et tirages' : 'cartes différentes') + '</strong></span></p>' +
        '<p class="hero__serie">' + esc(serieReelle.name) + ' · <strong>' + serieReelle.code + '</strong></p>' +
      '</div>' + echelleSVG(o.owned, o.total) +
    '</div>' +
    '<section class="releve" aria-labelledby="rel-t">' + isobathes() +
      '<div class="releve__tete"><h2 id="rel-t">Le relevé</h2><span>sondages du jour</span></div>' +
      '<dl>' +
        '<div class="sondage" style="display:flex;flex-direction:column-reverse"><dt>exemplaires<span>doublons compris</span></dt><dd class="num">' + nb(t.qty) + '</dd></div>' +
        '<div class="sondage" style="display:flex;flex-direction:column-reverse"><dt>cartes en double<span>détenues plus d’une fois</span></dt><dd class="num">' + nb(t.doubles) + '</dd></div>' +
        '<div class="sondage" style="display:flex;flex-direction:column-reverse"><dt>exemplaires en trop<span>au-delà du premier</span></dt><dd class="num">' + nb(t.trop) + '</dd></div>' +
        '<div class="sondage" style="display:flex;flex-direction:column-reverse"><dt>manquantes<span>sur ' + o.total + (o.cle ? ', ' + esc(o.nom) : ' au catalogue') + '</span></dt><dd class="num">' + nb(o.manque) + '</dd></div>' +
        '<div class="sondage sondage--large"><dt>valeur<span>de tout ce qui est détenu</span></dt><dd class="num">' + eur(t.valeur) + '</dd></div>' +
      '</dl>' +
    '</section>' +
    (chere ? '<section class="section" aria-labelledby="tr-t">' +
      '<div class="section__tete"><h2 id="tr-t">Trésors remontés</h2><p>trois pièces</p></div>' +
      '<div class="tresors">' +
        tresor(chere, 'la plus chère', eur(chere.price), 0) +
        tresor(repetee, 'la plus répétée', '×' + repetee.qty, 1) +
        tresor(derniere, 'la dernière arrivée', dateCourte(derniere.lastAt), 2) +
      '</div>' +
    '</section>' : '') +
    '<section class="section" aria-labelledby="so-t">' +
      '<div class="section__tete"><h2 id="so-t">Le sondage</h2><p>cartes par nombre<br>d’exemplaires</p></div>' +
      '<figure class="sondes">' + graphiqueSondes(hist) +
        '<figcaption class="sondes__legende">Chaque sonde descend d’autant de cartes : ×3 = détenues trois fois.</figcaption></figure>' +
    '</section>' +
    (prochaine ? '<a class="plonger-cta" href="#/classeur/' + prochaine + '">' + ico('i-hublot') +
      '<span><strong>Plonger au classeur</strong><small>Prochaine carte à trouver : page ' + prochaine + '</small></span>' + ico('i-suiv', 'fleche') + '</a>' : '');
  return {};
}
