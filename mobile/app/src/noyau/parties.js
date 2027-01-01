/** Une partie du noyau ne se charge qu'à sa première ouverture. */
import { RACINE } from './config.js';
import { erreur } from './requete.js';

const chargements = {};
export function chargerPartie(nom, message) {
  if (!chargements[nom]) {
    chargements[nom] = new Promise(function (ok, ko) {
      const s = document.createElement('script');
      s.src = RACINE + 'kb/' + nom + '.js';
      s.async = false; // exécutées dans l'ordre demandé : une partie s'appuie sur la précédente
      s.onload = ok;
      s.onerror = function () { chargements[nom] = null; ko(erreur(message, 0)); };
      document.head.appendChild(s);
    });
  }
  return chargements[nom];
}
