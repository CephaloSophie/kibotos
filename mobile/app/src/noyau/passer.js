/** Passer à une autre série, un autre classeur, un autre thème : la page se recharge dessus. */
import { CLE, ecrire, urlTheme } from './config.js';
import { cleSerie } from './totaux.js';
import { categorieActive } from './requete.js';
import { mettreAJourCompte } from './compte.js';
import { toast } from './messages.js';

/** Ouvre le classeur d'une autre série : on recharge le thème sur elle. */
export function ouvrirSerie(id, hash) {
  const K = window.KIBOTOS;
  if (K && String(id) === K.currentSeriesId && K.niveau === 1) { location.hash = hash || '#/classeur/1'; return; }
  ecrire(CLE.niveau + id, null);
  ecrire(cleSerie(), String(id));
  location.replace(location.pathname + (hash || '#/classeur/1'));
  location.reload();
}

/** Ouvre le classeur n d'une série : le thème se recharge sur ce niveau. */
export function ouvrirClasseur(id, n, hash) {
  const K = window.KIBOTOS;
  n = Math.max(1, Number(n) || 1);
  if (K && String(id) === K.currentSeriesId && n === K.niveau && !perime) { location.hash = hash || '#/classeur/1'; return; }
  ecrire(CLE.niveau + id, n > 1 ? String(n) : null);
  ecrire(cleSerie(), String(id));
  location.replace(location.pathname + (hash || '#/classeur/1'));
  location.reload();
}

/** La même chose d'une carte de n'importe quelle collection : on y passe d'abord. */
export function allerSerie(id, categorie, hash) {
  const ailleurs = categorieActive && categorie && String(categorie) !== String(categorieActive);
  (ailleurs ? mettreAJourCompte({ activeCategoryId: String(categorie) }) : Promise.resolve()).then(function () {
    if (ailleurs || perime) { ecrire(CLE.niveau + id, null); ecrire(cleSerie(), String(id)); location.replace(location.pathname + hash); location.reload(); return; }
    ouvrirSerie(id, hash);
  }, function (e) { toast(e.message, 'erreur'); });
}

/* Un échange noté depuis le carnet change des quantités que le thème a déjà comptées : il se recharge
   quand on y revient, pas avant — à une table d'échange, on en note plusieurs à la suite. */
let perime = false;

export function marquerPerime() { perime = true; }

export function rattraper() { if (perime) location.reload(); }

export function changerTheme(id) {
  ecrire(CLE.theme, id);
  location.replace(urlTheme(id, '#/accueil'));
}
