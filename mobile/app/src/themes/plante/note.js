/** Une note qui passe. */
import { $, creer } from './outils.js';

export function noter(html) {
  const zone = $('#notes');
  const n = creer('<div class="note">' + html + '</div>');
  zone.innerHTML = '';
  zone.appendChild(n);
  clearTimeout(noter.t);
  noter.t = setTimeout(function () { n.classList.add('sort'); setTimeout(function () { n.remove(); }, 320); }, 3200);
}
