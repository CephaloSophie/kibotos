/** Le grand classeur, le mur, le carnet : chargés à leur première ouverture. */
import { chargerPartie } from './parties.js';
import { toast } from './messages.js';
import { marquerPerime } from './passer.js';

export const livre = {
  /** { seul : se referme quand le téléphone se redresse, pose : 'couche' | 'debout', page, ranger } */
  ouvrir: function (options) {
    if (!window.KIBOTOS || livre.ouvert()) return Promise.resolve();
    return Promise.all(['tourner', 'carte', 'volets', 'ranger', 'livre'].map(function (n) { return chargerPartie('livre/' + n, 'Le grand classeur n’a pas pu se charger'); }))
      .then(function () { window.KBLivre.ouvrir(options); }).catch(function (e) { toast(e.message, 'erreur'); });
  },
  ouvert: function () { return !!window.KBLivre && window.KBLivre.ouvert(); },
  retour: function () { return !!window.KBLivre && window.KBLivre.retour(); }
};
export const mur = {
  /** { recherche : le clavier s'ouvre } */
  ouvrir: function (options) {
    if (!window.KIBOTOS) return Promise.resolve();
    return Promise.all(['regles', 'mur/mur'].map(function (n) { return chargerPartie(n, 'Vos classeurs n’ont pas pu se charger'); }))
      .then(function () { return window.KBMur.ouvrir(options); }).catch(function (e) { toast(e.message, 'erreur'); });
  },
  retour: function () { return !!window.KBMur && window.KBMur.retour(); },
  /** Le bouton qui y mène, aux classes du thème ; rien tant qu'un rayon se parcourt d'un geste. */
  bouton: function (classe, icone) {
    if (window.KIBOTOS.mesClasseurs.length <= 6) return '';
    return '<button type="button" class="' + classe + '" data-kb="tous-les-classeurs" aria-haspopup="dialog" aria-label="Voir tous les classeurs">' +
      '<svg class="' + icone + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h4.5v6.5H4zM10 4h4.5v6.5H10zM16 4h4v6.5h-4zM4 13.5h4.5V20H4zM10 13.5h4.5V20H10zM16 13.5h4V20h-4z"/></svg></button>';
  }
};
/** Des classeurs réglés d'un coup (PATCH /series/binders) : les séries en mémoire suivent. */
export function classeursRegles(liste, format) {
  const K = window.KIBOTOS;
  liste.forEach(function (x) {
    const s = K.series.find(function (y) { return y.id === String(x.id); });
    if (!s) return;
    if (x.level > 1) s.binders[x.level] = x.binder; else s.binder = x.binder;
    // Le classeur affiché a changé de pages : le thème les a déjà comptées.
    if (format && s.id === K.currentSeriesId) marquerPerime();
  });
}
export const carnet = {
  /** { onglet : 'cherche' | 'echange' | 'tout', recherche : le clavier s'ouvre } */
  ouvrir: function (options) { return avecCarnet(function (C) { C.ouvrir(options || {}); }); },
  /** Noter un échange où cette carte part, ou arrive ; `apres` : où revenir ensuite. */
  echanger: function (c, apres) { return avecCarnet(function (C) { C.echanger(c, apres); }); },
  retour: function () { return !!window.KBCarnet && window.KBCarnet.retour(); }
};
function avecCarnet(faire) {
  const rate = 'Le carnet d’échange n’a pas pu se charger';
  return Promise.all(['regles', 'carnet/monde', 'carnet/echange', 'carnet/carnet'].map(function (n) { return chargerPartie(n, rate); }))
    .then(function () { faire(window.KBCarnet); }).catch(function (e) { toast(e.message, 'erreur'); });
}
