/** Les messages gravés. */
import { $ } from './outils.js';

let annonceT = 0;
export function annonce(txt) {
  const a = $('#annonce');
  a.textContent = txt; a.classList.add('vue-annonce');
  clearTimeout(annonceT); annonceT = setTimeout(function () { a.classList.remove('vue-annonce'); }, 2800);
}
