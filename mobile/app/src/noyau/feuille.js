/** La feuille qui monte du bas : une seule à la fois. */
import { esc } from './format.js';
import { couche, el } from './systeme.js';
import { ajusterBarres, devant } from './barres.js';

export let feuilleOuverte = null;
export function ouvrirFeuille(titre, contenu, options) {
  options = options || {};
  fermerFeuille(true);
  const f = el('<div class="feuille-fond"><section class="feuille" role="dialog" aria-modal="true" aria-label="' + esc(titre) + '">' +
    '<header class="feuille__tete"><h2>' + esc(titre) + '</h2>' +
    (options.fixe ? '' : '<button type="button" class="fermer" aria-label="Fermer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>') +
    '</header><div class="feuille__corps"></div></section></div>');
  f.querySelector('.feuille__corps').appendChild(contenu);
  if (!options.fixe) {
    f.querySelector('.fermer').addEventListener('click', function () { fermerFeuille(); });
    f.addEventListener('click', function (e) { if (e.target === f) fermerFeuille(); });
  }
  couche().appendChild(f);
  feuilleOuverte = { el: f, fixe: !!options.fixe, retour: document.activeElement, aLaFermeture: options.aLaFermeture };
  requestAnimationFrame(function () { f.classList.add('feuille-fond--ouverte'); });
  devant.add('feuille');
  ajusterBarres('DARK');
  // Le focus va à la feuille elle-même : un lecteur d'écran l'annonce, et
  // aucun anneau ne s'allume sous le doigt.
  const feuille = f.querySelector('.feuille');
  feuille.tabIndex = -1;
  feuille.focus({ preventScroll: true });
  return f;
}
export function fermerFeuille(immediat) {
  if (!feuilleOuverte) return false;
  if (feuilleOuverte.fixe && !immediat) return false;
  const f = feuilleOuverte; feuilleOuverte = null;
  devant.delete('feuille');
  if (immediat) f.el.remove();
  else { f.el.classList.remove('feuille-fond--ouverte'); setTimeout(function () { f.el.remove(); }, 260); }
  if (f.retour && f.retour.focus) f.retour.focus({ preventScroll: true });
  if (f.aLaFermeture) f.aLaFermeture();
  ajusterBarres();
  return true;
}
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && feuilleOuverte) { e.stopPropagation(); fermerFeuille(); } }, true);
