/** Les messages brefs, en bas de l'écran. */
import { couche, el } from './systeme.js';

let zoneMessages = null;
export function toast(texte, ton) {
  if (!document.body) return;
  if (!zoneMessages) { zoneMessages = el('<div class="messages" role="status" aria-live="polite"></div>'); couche().appendChild(zoneMessages); }
  const m = el('<p class="message' + (ton === 'erreur' ? ' message--erreur' : '') + '"></p>');
  m.textContent = texte;
  zoneMessages.appendChild(m);
  setTimeout(function () { m.classList.add('message--part'); }, 2600);
  setTimeout(function () { m.remove(); }, 3000);
}
