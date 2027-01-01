/** Le menu : les onglets du carnet. */
import { $, K, ico, pct, reduit } from './outils.js';
import { totaux } from './donnees.js';
import { verrou } from './billet.js';
import { poserQuery, vueNom } from './adresse.js';
import { leverVoile, poserVoile } from './voile.js';

// Doublons et favoris sont des filtres de « Mes cartes » ; échanges et historique vivent sur la fiche et dans « Mes cartes ».
const SECONDAIRES = [
  ['Outils et catalogue', [['verifier', 'Vérifier une carte', 'verifier'], ['carnet', 'Carnet d’échange', 'echanges'], ['catalogue', 'Catalogue des séries', 'catalogue'], ['reglages', 'Réglages', 'reglages']]]
];
export const Sommaire = {
  ouvert: false,
  html: function () {
    const t = totaux(), gauche = document.documentElement.dataset.main === 'gauche';
    const rot = [-.8, .6, .4, -.5, .7, -.4, .5, -.6];
    let ri = 0;
    const groupes = SECONDAIRES.map(function (g) {
      return '<section class="som-groupe"><h2>' + g[0] + '</h2><div class="som-liens">' + g[1].map(function (e) {
        return '<button class="som-lien" type="button" data-secondaire="' + e[0] + '" style="--r:' + rot[ri++ % 8] + 'deg">' + ico(e[2]) + '<span>' + e[1] + '</span></button>';
      }).join('') + '</div></section>';
    }).join('');
    const prim = [
      ['accueil', 'Accueil', '#/accueil', 'accueil', 'var(--corail)', pct(KB.objectifs.actif().pct) + ' faite', '100%'],
      ['series', 'Mes séries', '#/series', 'series', 'var(--moutarde)', K.mesSeries.length + (K.mesSeries.length > 1 ? ' séries' : ' série'), '95%'],
      ['classeurs', 'Mes classeurs', '#/classeurs', 'classeur', 'var(--sauge)', K.mesClasseurs.length + (K.mesClasseurs.length > 1 ? ' carnets' : ' carnet'), '90%'],
      ['cartes', 'Mes cartes', '#/cartes', 'cartes', 'var(--ciel)', t.distinct + ' / ' + t.catalogue, '85%']
    ];
    return '<button class="som-onglet" type="button" data-action="fermer-sommaire" aria-label="Refermer le sommaire">' + ico('fermer') + '<span>Refermer</span></button>' +
      '<div class="som-defile">' +
      '<div class="som-tete"><div class="marque"><span class="marque-ruban">Kibôtos</span><span class="marque-grec">ΚΙΒΩΤΟΣ</span></div>' +
        '<button class="interrupteur" type="button" role="switch" aria-checked="' + gauche + '" data-action="main">' + ico('main') + '<span>Onglets<br>à gauche</span></button></div>' +
      '<div class="som-groupes">' + groupes + '</div>' +
      '<nav class="som-intercalaires" aria-label="Sections du carnet">' + prim.map(function (p, i) {
        return '<a class="intercalaire" href="' + p[2] + '" style="--tab:' + p[4] + ';--w:' + p[6] + ';--d:' + (0.05 + i * 0.05) + 's"' + (vueNom === p[0] || (p[0] === 'classeurs' && vueNom === 'classeur') ? ' aria-current="page"' : '') + '>' + ico(p[3]) + '<b>' + p[1] + '</b><span class="main">' + p[5] + '</span></a>';
      }).join('') + '</nav>' +
      '<a class="btn btn--encre som-ajout" href="#/ajout">' + ico('ajout') + 'Ajouter des cartes</a>' +
      '</div>';
  },
  ouvrir: function (parApp) {
    if (this.ouvert) return;
    this.ouvert = true;
    const el = $('#sommaire');
    el.innerHTML = this.html(); el.classList.remove('part'); el.hidden = false;
    $('.onglet--sommaire').setAttribute('aria-expanded', 'true');
    poserVoile('menu', function () { poserQuery('menu', false); });
    verrou(true);
    if (parApp) { const a = el.querySelector('.intercalaire'); if (a) a.focus({ preventScroll: true }); }
  },
  fermer: function () {
    if (!this.ouvert) return;
    this.ouvert = false;
    const el = $('#sommaire');
    $('.onglet--sommaire').setAttribute('aria-expanded', 'false');
    leverVoile('menu'); verrou(false);
    if (reduit()) el.hidden = true;
    else { el.classList.add('part'); setTimeout(function () { if (!Sommaire.ouvert) { el.hidden = true; el.classList.remove('part'); } }, 280); }
  }
};
