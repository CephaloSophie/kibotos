/** Ouvrir un thème : la session, la série, puis son application. */
import { CLE, RACINE, ecrire, lire, natif, serveur } from './config.js';
import { moi } from './compte.js';
import { chargerPartie } from './parties.js';
import { el } from './systeme.js';
import { bandeauNiveau, cacherVoile, montrerVoile, voileErreur } from './voile.js';
import { ouvrirFeuille } from './feuille.js';
import { chargerDonnees } from './chargement.js';
import { connexionDuJour } from './economie.js';
import { blocCatalogue } from './feuilles/catalogue.js';
import { reglages } from './feuilles/reglages.js';

/** Aucune série suivie : rien à montrer tant qu'on n'en a pas choisi une. */
function sansSerie() {
  const corps = el('<div class="reglages"><p>Choisissez au moins une série à suivre : son classeur, ses cartes et son tableau de bord apparaîtront ici.</p></div>');
  corps.appendChild(blocCatalogue(function () {
    let b = corps.querySelector('.bouton--continuer');
    if (!b) {
      b = el('<button type="button" class="bouton bouton--large bouton--plein bouton--continuer">Continuer</button>');
      b.addEventListener('click', function () { location.replace(location.pathname + '#/series'); location.reload(); });
      corps.appendChild(b);
    }
  }));
  const lien = el('<button type="button" class="bouton bouton--large">Réglages et compte</button>');
  lien.addEventListener('click', function () { reglages(); });
  corps.appendChild(lien);
  ouvrirFeuille('Aucune série suivie', corps, { fixe: true });
}

export function demarrerTheme(themeId) {
  ecrire(CLE.theme, themeId);
  montrerVoile(themeId);
  function essayer() {
    const rate = 'L’application n’a pas pu se charger';
    Promise.all([moi(), chargerPartie('regles', rate)]).then(function (r) {
      if (!(r[0].categoryIds || []).length) { location.replace(RACINE + 'index.html'); return null; }
      return Promise.all([chargerDonnees(), chargerPartie('classeur', rate), chargerPartie('livre/pose', rate)]).then(function (x) { return x[0]; });
    }).then(function (r) {
      if (!r) return;
      if (r.vide) {
        window.KIBOTOS = null;
        cacherVoile();
        sansSerie();
        return;
      }
      window.KIBOTOS = r.kibotos;
      const s = document.createElement('script');
      s.src = 'app.js';
      s.onload = function () { cacherVoile(); bandeauNiveau(r.kibotos); connexionDuJour(); window.dispatchEvent(new Event('kb-theme-pret')); };
      s.onerror = function () { voileErreur('Le thème n’a pas pu se charger.', function () { location.reload(); }); };
      document.body.appendChild(s);
    }).catch(function (err) {
      if (err.statut === 401) { ecrire(CLE.jeton, null); location.replace(RACINE + 'index.html'); return; }
      voileErreur(err.message, function () { location.reload(); }, !err.statut);
    });
  }
  if (natif && (!serveur() || !lire(CLE.jeton))) { location.replace(RACINE + 'index.html'); return; }
  essayer();
}
