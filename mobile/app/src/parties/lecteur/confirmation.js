/** La carte reconnue, en grand : la garder ou l'annuler. */
import { KB } from './reglages.js';
import { etat, signaler } from './etat.js';
import { poser, vibrer } from './viseur.js';
import { bulle, prise, rendrePlateau, retirerUne } from './plateau.js';
import { compterScan } from './scans.js';
import { fermerConfirmation, montrerConfirmation } from './grande.js';

/**
 * Une carte reconnue : elle entre aussitôt dans le lot du thème (« +1 »), et s'affiche en
 * grand. Confirmer la garde, Annuler la retire ; la lecture attend la réponse.
 */
export function reconnue(carte, detail) {
  const e = etat;
  const r = KB.lecteur.rappels();
  if (!r || !r.ajouter) { bulle('!', 'Ajout impossible sur cet écran', true); return; }
  e.attente = { carte: carte, detail: detail || {} };
  poser('lue');
  vibrer(30);
  if (r.ajouter(carte) === 'plein') {
    e.attente.plein = true;
    montrerConfirmation(carte, null);
    signaler('plein', { carte: carte.id, numero: carte.number });
    return;
  }
  let p = prise(carte);
  if (p) { p.n++; e.prises = [p].concat(e.prises.filter(function (x) { return x !== p; })); }
  else { p = { carte: carte, n: 1 }; e.prises.unshift(p); }
  bulle('+' + p.n, carte.name);
  rendrePlateau(carte);
  montrerConfirmation(carte, p.n);
  signaler('ajout', Object.assign({ carte: carte.id, numero: carte.number, nom: carte.name, n: p.n }, detail || {}));
}

export function repondre(oui) {
  const e = etat;
  if (!e || e.ui.confirmation.hidden) return false;
  const revue = e.revue, attente = e.attente;
  if (revue) {
    fermerConfirmation();
    if (!oui) retirerUne(revue);
    e.seance.reprendre(e, null);
    return true;
  }
  if (attente && attente.plein) {
    if (!oui) {
      fermerConfirmation();
      e.attente = null;
      e.seance.reprendre(e, attente.carte);
      return true;
    }
    // Valider le lot, puis y mettre la carte qui attendait.
    const r = KB.lecteur.rappels();
    Promise.resolve(r && r.valider ? r.valider() : null).then(function () {
      if (etat !== e) return;
      e.prises = [];
      fermerConfirmation();
      signaler('valide');
      reconnue(attente.carte, attente.detail);
    });
    return true;
  }
  fermerConfirmation();
  e.attente = null;
  if (!attente) { e.seance.reprendre(e, null); return true; }
  if (oui) compterScan(attente.carte);
  else retirerUne(attente.carte);
  e.seance.reprendre(e, attente.carte);
  return true;
}
