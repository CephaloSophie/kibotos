/** Le voile derrière une feuille : un toucher la referme. */
import { $ } from './outils.js';

const demandes = new Map(); // qui l'a tiré → comment refermer ce qui est devant

export function poserVoile(qui, fermer, leger) {
  const v = $('#voile');
  demandes.set(qui, fermer);
  v.hidden = false;
  v.style.background = leger ? 'rgba(34,26,20,.28)' : '';
}
export function leverVoile(qui) {
  demandes.delete(qui);
  $('#voile').hidden = !demandes.size;
}
$('#voile').addEventListener('click', function () {
  const dernier = Array.from(demandes.values()).pop();
  if (dernier) dernier();
});
