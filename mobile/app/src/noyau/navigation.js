/** Aller d'une série, d'un classeur ou d'un thème à l'autre. */
import { bibliotheque } from './bibliotheque.js';
import { carte, lotTirages } from './lot.js';
import { boutique } from './economie.js';
import { carnet, livre, mur } from './espaces.js';
import { revenir } from './parcours.js';
import { lecteur } from './lecteur.js';
import { habiller, reglagesClasseur } from './feuilles/couvertures.js';
import { feuilleObjectifs } from './feuilles/objectifs.js';
import { feuilleTirages } from './feuilles/tirages.js';
import { ceder } from './feuilles/ceder.js';
import { historique } from './feuilles/historique.js';
import { reglages } from './feuilles/reglages.js';
import { choisirClasseur } from './feuilles/choisirClasseur.js';
import { ouvrirClasseur, ouvrirSerie } from './passer.js';
import { el } from './systeme.js';
import { esc } from './format.js';
import { ouvrirFeuille } from './feuille.js';

/** Les mêmes codes, appelés par un thème qui doit d'abord refermer son menu. */
export function aller(v, cible) {
  if (v === 'camera') lecteur.ouvrir(cible);
  else if (v === 'verifier') lecteur.verifier();
  else if (v === 'carnet') carnet.ouvrir();
  else if (v === 'tous-les-classeurs') mur.ouvrir();
  else if (v === 'reglages') reglages();
  else if (v === 'catalogue') reglages('catalogue');
  else if (v.indexOf('serie:') === 0) ouvrirSerie(v.slice(6));
  else if (v.indexOf('classeur:') === 0) { const p = v.split(':'); ouvrirClasseur(p[1], p[2]); }
  else if (v === 'couvertures') reglages('classeurs');
  else if (v.indexOf('couverture:') === 0) { const q = v.split(':'); habiller(q[1], q[2]); }
  else if (v.indexOf('indispo:') === 0) indisponible(v.slice(8));
  else if (v === 'reglages-classeur') reglagesClasseur();
  else if (v === 'choisir-classeur') choisirClasseur();
  else if (v === 'livre') livre.ouvrir({ seul: true, pose: 'couche' });
  else if (v.indexOf('ceder:') === 0) ceder(v.slice(6));
  else if (v === 'historique') historique();
  else if (v === 'boutique') boutique();
  else if (v === 'objectifs') feuilleObjectifs();
  else if (v.indexOf('favori:') === 0) bibliotheque.favori(v.slice(7));
  else if (v.indexOf('tirages:') === 0) feuilleTirages(v.slice(8));
  else if (v.indexOf('tirage-lot:') === 0) { const l = lotTirages.ligne(carte(v.slice(11))); if (l) lotTirages.suivant(l); }
  else if (v === 'retour') revenir();
}
/**
 * Une entrée du menu qui n'existe que dans la version complète.
 */
export function indisponible(nom) {
  const corps = el('<div class="reglages"><p>« ' + esc(nom) + ' » n’est pas encore dans l’application mobile. ' +
    'Vous le trouverez dans la version complète de Kibôtos, sur ordinateur.</p></div>');
  ouvrirFeuille(nom, corps);
}
