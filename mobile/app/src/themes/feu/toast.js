/** Les messages de la forge. */
import { $ } from './outils.js';
import { S } from './donnees.js';

export function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('is-on');
  clearTimeout(S.toastT);
  S.toastT = setTimeout(() => t.classList.remove('is-on'), 2800);
}
