/** Ce que disent les boutons de la borne, selon l'écran. */
import { cur } from './adresse.js';
import { $, pad } from './outils.js';
import { state } from './donnees.js';

const DPAD_LABEL = { accueil: 'Écrans', series: 'Séries', classeurs: 'Classeurs', classeur: 'Pages', cartes: 'Vues', carte: 'Cartes', ajout: 'Écrans' };

export function syncPanel() {
  const menu = cur.q.menu === '1';
  $('#lblDpad').textContent = menu ? 'Curseur' : DPAD_LABEL[cur.name];
  $('#lblA').textContent = menu ? 'OK' : 'Menu';
  $('#lblB').textContent = menu || cur.q.reglages || cur.q.filtres ? 'Fermer' : 'Retour';
  $('#btnA').setAttribute('aria-label', menu ? 'A — entrer dans l’écran choisi' : 'A — ouvrir le menu');
  $('#btnB').setAttribute('aria-label', menu ? 'B — fermer le menu' : 'B — retour');
  $('#btnA').setAttribute('aria-expanded', String(menu));
  document.body.classList.toggle('menu-open', menu);
  document.body.classList.toggle('on-ajout', cur.name === 'ajout');
  $('#credit').textContent = pad(Math.min(99, state.credits), 2);
}
