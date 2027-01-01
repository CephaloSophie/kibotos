/** La carte en grand, avec ses tirages. */
import { etat, signaler } from './etat.js';
import { pauseLecture } from './pause.js';
import { KB } from './reglages.js';
import { vibrer } from './viseur.js';

export function montrerConfirmation(carte, n, revue) {
  const e = etat, ui = e.ui, plein = n === null;
  ui.grande.querySelector('img').src = carte.image || '';
  ui.grande.querySelector('img').alt = carte.name;
  ui.grande.classList.toggle('attente', plein);
  ui.grande.querySelector('b').textContent = plein ? '…' : (revue ? '×' : '+') + n;
  ui.legende.querySelector('strong').textContent = carte.name;
  ui.legende.querySelector('span').textContent = [carte.number, carte.rarity].filter(Boolean).join(' · ');
  const em = ui.legende.querySelector('em');
  em.hidden = !plein;
  em.textContent = plein ? 'Lot plein : validez-le pour ajouter cette carte.' : '';
  montrerTirages(plein ? null : carte);
  const oui = ui.$('.oui'), non = ui.$('.non');
  oui.classList.toggle('lot-plein', plein);
  oui.lastChild.textContent = plein ? 'Valider le lot' : revue ? 'Garder' : 'Confirmer';
  non.lastChild.textContent = revue ? 'En retirer 1' : 'Annuler';
  e.revue = revue ? carte : null;
  ui.confirmation.hidden = false;
  // Reprendre l'animation d'entrée à chaque carte.
  ui.confirmation.style.animation = 'none';
  void ui.confirmation.offsetWidth;
  ui.confirmation.style.animation = '';
  ui.grande.querySelector('img').style.animation = 'none';
  void ui.grande.offsetWidth;
  ui.grande.querySelector('img').style.animation = '';
  pauseLecture(e);
  setTimeout(function () { if (etat === e && !ui.confirmation.hidden) oui.focus({ preventScroll: true }); }, 60);
}

/** Les tirages de la carte, le sien choisi : un toucher le change, sans rien confirmer. */
function montrerTirages(carte) {
  const boite = etat.ui.tirages, versions = (carte && carte.versions) || [];
  const ligne = versions.length > 1 ? KB.lot.ligne(carte) : null;
  boite.hidden = !ligne;
  boite.textContent = '';
  if (!ligne) return;
  versions.forEach(function (v) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(KB.lot.dernier(ligne) === v));
    b.textContent = v;
    b.addEventListener('click', function () {
      KB.lot.dernier(ligne, v);
      [].forEach.call(boite.children, function (x) { x.setAttribute('aria-checked', String(x === b)); });
      vibrer(12);
      signaler('tirage', { carte: carte.id, tirage: v });
    });
    boite.appendChild(b);
  });
}

export function fermerConfirmation() {
  const e = etat;
  e.ui.confirmation.hidden = true;
  e.revue = null;
}
