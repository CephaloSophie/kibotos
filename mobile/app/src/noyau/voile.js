/** Le voile de chargement, ses erreurs, et le bandeau du classeur n. */
import { CLE, RACINE, THEME_PAR_DEFAUT, ecrire, lire, natif, themeCourant, themeInfo } from './config.js';
import { esc } from './format.js';
import { couche, el } from './systeme.js';
import { carnet } from './espaces.js';
import { ajusterBarres, devant } from './barres.js';
import { ouvrirClasseur } from './passer.js';

let voile = null;
export function montrerVoile(themeId) {
  const t = themeInfo(themeId);
  voile = el('<div class="voile" style="--fond:' + t.fond + ';--encre:' + t.encre + ';--accent:' + t.accent + '" role="status" aria-live="polite">' +
    '<div class="voile__marque">Kibôtos</div><div class="voile__barre"><span></span></div><p class="voile__texte">Ouverture de la collection…</p></div>');
  couche().appendChild(voile);
  devant.add('voile');
}
export function cacherVoile() {
  if (!voile) return;
  const v = voile; voile = null;
  devant.delete('voile');
  v.classList.add('voile--part');
  setTimeout(function () { v.remove(); }, 320);
  ajusterBarres();
}
/** `horsLigne` : le serveur ne répond pas ; ce que le téléphone garde se lit quand même. */
export function voileErreur(message, reessayer, horsLigne) {
  if (!voile) montrerVoile(themeCourant() || THEME_PAR_DEFAUT);
  voile.querySelector('.voile__barre').remove();
  voile.querySelector('.voile__texte').textContent = message;
  const actions = el('<div class="voile__actions"></div>');
  const b1 = el('<button type="button" class="bouton bouton--plein">Réessayer</button>');
  b1.addEventListener('click', reessayer);
  const b2 = el('<button type="button" class="bouton">' + (natif ? 'Changer de serveur' : 'Se reconnecter') + '</button>');
  b2.addEventListener('click', function () { ecrire(CLE.jeton, null); location.replace(RACINE + 'index.html'); });
  actions.appendChild(b1);
  if (horsLigne && lire('kb.carnet')) {
    const b3 = el('<button type="button" class="bouton">Mon carnet d’échange, hors ligne</button>');
    b3.addEventListener('click', function () { cacherVoile(); carnet.ouvrir({ aLaFermeture: function () { location.reload(); } }); });
    actions.appendChild(b3);
  }
  actions.appendChild(b2);
  voile.appendChild(actions);
}

export function bandeauNiveau(K) {
  if (!K || !(K.niveau > 1)) return;
  const b = el('<div class="bandeau-niveau" role="status"><span><b>Classeur ' + K.niveau + '</b> · ' + esc(K.niveauTitre || '') + '</span>' +
    '<button type="button" aria-label="Revenir au classeur 1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>');
  b.querySelector('button').addEventListener('click', function () { ouvrirClasseur(K.currentSeriesId, 1, location.hash); });
  couche().appendChild(b);
}
