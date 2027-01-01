/** Les messages, sur un billet ; le fond figé sous une feuille. */
import { $ } from './outils.js';

let billetMinuteur;
export function billet(txt) {
  const b = $('#billet');
  b.textContent = txt;
  b.classList.add('vu');
  clearTimeout(billetMinuteur);
  billetMinuteur = setTimeout(function () { b.classList.remove('vu'); }, 2600);
}
export function verrou(on) { document.body.style.overflow = on ? 'hidden' : ''; }
