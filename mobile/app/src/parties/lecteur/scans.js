/** Les scans du jour. */
import { KB } from './reglages.js';
import { etat, signaler, verifie } from './etat.js';
import { retirerUne } from './plateau.js';
import { fermerConfirmation } from './grande.js';

/* Les scans du jour.
   Une carte confirmée compte pour un scan. Le compte se fait après coup, sans faire attendre :
   la carte est déjà dans le lot. À zéro, le viseur se referme ; le clavier reste libre. */
export function compterScan(carte) {
  const e = etat;
  KB.requete('/economy/scans', { methode: 'POST', corps: { scanId: KB.nouvelleOperation() } }).then(function (s) {
    suivreScans(e, s);
  }, function (err) {
    if (err.code === 'limite-scans') finDesScans(e, err.message);
    // Sans réseau ou face à un serveur plus ancien, on ne retient pas le collectionneur.
  });
  signaler('confirme', { carte: carte.id, numero: carte.number });
}
export function suivreScans(e, s) {
  if (etat !== e || !s || s.limit === null || s.limit === undefined) return;
  e.ui.scans.hidden = false;
  e.ui.scans.textContent = s.remaining + (s.remaining > 1 ? ' scans' : ' scan');
  e.ui.scans.setAttribute('aria-label', 'Encore ' + s.remaining + ' cartes à scanner aujourd’hui');
  if (s.remaining <= 0) finDesScans(e, 'Vos scans du jour sont utilisés. La saisie au clavier reste libre.');
}
function finDesScans(e, message) {
  // Vérifier n'ajoute rien : c'est libre, même quand les scans du jour sont utilisés.
  if (etat !== e || verifie(e)) return;
  // Une carte affichée en grand attend une réponse : elle n'est pas encore comptée, on la retire.
  const attente = e.attente;
  if (attente && !attente.plein && !e.ui.confirmation.hidden) retirerUne(attente.carte);
  fermerConfirmation();
  e.attente = null;
  signaler('limite');
  e.seance.fermer(true);
  KB.toast(message);
}
