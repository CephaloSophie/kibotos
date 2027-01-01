/** Ce qui écrit sur le serveur : l'écran a déjà répondu, un refus se dit et se répare. */
import { RACINE } from './config.js';
import { requete } from './requete.js';
import { relireTirages, tiragesTenus } from './tirages.js';
import { toast } from './messages.js';
import { carte, lotTirages } from './lot.js';
import { sons } from './sons.js';

/* Les thèmes confirment eux-mêmes une action, tout de suite : le noyau ne parle
   qu'en cas d'échec. L'écran a alors déjà changé : on recharge, pour qu'il
   redise ce que le serveur a vraiment. */
export function echec(err) {
  toast(err.message || 'Échec de l’enregistrement', 'erreur');
  if (err.statut === 401) { setTimeout(function () { location.replace(RACINE + 'index.html'); }, 1400); return; }
  setTimeout(function () { location.reload(); }, 2200);
  throw err;
}

/* Dans le classeur n, une carte vaut max(0, quantité − (n − 1)) : après une
   écriture, on recale ce que le thème a déjà compté sur la quantité réelle. */
function recaler(c, delta, tirages) {
  const K = window.KIBOTOS;
  c.tirages = c.tirages || {};
  (tirages || []).forEach(function (v) { if (v) c.tirages[v] = (c.tirages[v] || 0) + 1; });
  c.qtyTotale = Math.max(0, (c.qtyTotale || 0) + delta);
  c.tirages = tiragesTenus(c, c.qtyTotale);
  if (K && K.niveau > 1) c.qty = Math.max(0, c.qtyTotale - (K.niveau - 1));
}

export const KB_ACTIONS = {
  /** Un lot : [{ index | card, qty, tirages }], dans la limite du booster (KIBOTOS.lot), que le serveur vérifie. */
  ajouterLot: function (lignes) {
    const touchees = [], lines = [];
    lignes.forEach(function (l) {
      const c = carte(l.card || l.index);
      if (!c) return;
      const q = Math.max(1, l.qty || 1), tirages = lotTirages.lire({ qty: q, tirages: l.tirages });
      touchees.push([c, q, tirages]);
      // Une ligne du serveur par tirage : l'historique les montre, et les corrige, séparément.
      [null].concat(c.versions || []).forEach(function (v) {
        const n = tirages.filter(function (t) { return t === v; }).length;
        if (n) lines.push(v ? { cardId: c.id, quantity: n, version: v } : { cardId: c.id, quantity: n });
      });
    });
    if (!lines.length) return Promise.resolve(null);
    return requete('/collection/batches', { methode: 'POST', corps: { lines: lines } }).then(function (r) {
      touchees.forEach(function (x) { recaler(x[0], x[1], x[2]); });
      sons.jouer('lot');
      return r;
    }).catch(echec);
  },
  /** +1 (ou −1) exemplaire d'une carte. */
  ajouterExemplaire: function (ref, delta) {
    const c = carte(ref);
    if (!c) return Promise.resolve(null);
    const d = delta === undefined ? 1 : delta;
    if (d > 0) sons.jouer('ajout');
    return requete('/collection/cards/' + c.id + '/increment', { methode: 'POST', corps: { delta: d } }).then(function (r) {
      recaler(c, d);
      relireTirages(c, r);
      return r;
    }).catch(echec);
  },
  /** Le serveur ne range en favori qu'une carte possédée : on le dit avant de toucher à l'écran. */
  peutFavori: function (ref) {
    const c = carte(ref);
    if (c && c.qty > 0) return true;
    toast('Ajoutez d’abord la carte à votre collection', 'erreur');
    return false;
  },
  /** Met une carte dans une liste de favoris, ou l'en retire. */
  favori: function (ref, listeId, mettre) {
    const c = carte(ref);
    if (!c) return Promise.resolve(null);
    return requete('/favorites/' + listeId + '/cards/' + c.id, { methode: 'POST', corps: { remove: !mettre } }).catch(echec);
  }
};
