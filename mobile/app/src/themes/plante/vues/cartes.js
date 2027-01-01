/** Mes cartes : chercher, filtrer, trier. */
import { $, esc, ico } from '../outils.js';
import { etat, serie, totaux } from '../donnees.js';
import { MONTER, VUES } from './registre.js';
import { ouvrirJardiniere } from './jardiniere.js';
import { majGrille } from './grille.js';

VUES.cartes = function () {
  const t = totaux();
  return '' +
    '<header class="tete"><div><p class="surtitre">' + esc(serie.name) + ' · ' + serie.code + '</p><h1 class="titre">Mes <em>cartes</em></h1></div>' +
    '<p class="tete-date"><b>' + t.distinct + ' possédées</b>sur ' + t.catalogue + '</p></header>' +
    '<div class="recherche" role="search">' + ico('i-loupe') +
    '<label class="vh" for="champ-cartes">Chercher une carte par nom ou numéro</label>' +
    '<input id="champ-cartes" class="champ" type="search" inputmode="search" autocomplete="off" placeholder="Chercher : nom ou numéro" value="' + esc(etat.q) + '">' +
    '<button type="button" class="effacer" data-act="effacer" aria-label="Effacer la recherche"' + (etat.q ? '' : ' hidden') + '>' + ico('i-fermer') + '</button>' +
    '</div>' +
    '<p class="resume" id="resume" aria-live="polite"></p>' +
    '<button class="lien-histo" type="button" data-kb="historique" aria-haspopup="dialog">' + ico('i-historique') + 'Historique : ajouts, échanges, ventes</button>' +
    '<div class="grille" id="grille"></div>';
};

MONTER.cartes = function (a) {
  $('#flottants').innerHTML = '<button type="button" class="bordure" id="bordure" data-act="filtres" aria-expanded="false" aria-controls="jardiniere">' + ico('i-sachet', 'grand') +
    '<span class="b-txt"><b>Filtres et tri</b><small id="b-s"></small></span><span class="b-n" id="b-n" aria-label="cartes affichées"></span></button>';
  majGrille();
  const champ = $('#champ-cartes');
  champ.addEventListener('input', function () { etat.q = champ.value; $('.effacer').hidden = !etat.q; majGrille(); });
  if (a.q.get('filtres') === '1') ouvrirJardiniere(true);
};
