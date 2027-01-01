/** Les messages du tableau. */
import { $ } from './outils.js';

let toastT;
export function toast(msg, warn) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.toggle('warn', !!warn);
  t.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('show'), 2800);
}
