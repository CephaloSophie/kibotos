/** Diamants, boutique et connexion du jour. */
import { fmtNb } from './format.js';
import { requete } from './requete.js';
import { chargerPartie } from './parties.js';
import { toast } from './messages.js';

/* Diamants, VIP, scans (kb/boutique.js).
   `economie` : la dernière réponse du serveur. Sans réglage publié par le back-office, ou face
   à un serveur d'avant la 2.5.0, `enabled` manque et rien ne s'affiche. */
export let economie = null;
export function retenirEconomie(e) { economie = e; }
export function boutiqueOuverte() { return !!(economie && economie.enabled); }
export function connexionDuJour() {
  requete('/economy/connexion', { methode: 'POST', corps: {} }).then(function (r) {
    economie = r.state;
    if (r.granted) toast('+' + fmtNb.format(r.granted) + (r.granted > 1 ? ' diamants' : ' diamant') + ' pour votre connexion du jour');
  }, function () { /* la collection s'ouvre sans eux */ });
}
export function boutique() {
  chargerPartie('boutique', 'La boutique n’a pas pu se charger').then(function () { window.KBBoutique.ouvrir(); }, function (e) { toast(e.message, 'erreur'); });
}
/** Identifiant d'une opération : le serveur ne la fait qu'une fois. */
export function nouvelleOperation() {
  const o = crypto.getRandomValues(new Uint8Array(16));
  return [].map.call(o, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
}
