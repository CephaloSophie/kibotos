/** Les messages de la borne. */
import { esc, nums } from './outils.js';
import { toastEl } from './pieces.js';

let toastTimer = null;
export function toast(msg) {
  toastEl.innerHTML = nums(esc(msg));
  toastEl.classList.remove('show');
  void toastEl.offsetWidth;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
}
