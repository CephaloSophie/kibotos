/** Le lecteur de cartes, chargé à la première visée. */
import { CLE, ecrire, lire } from './config.js';
import { chargerPartie } from './parties.js';
import { toast } from './messages.js';
import { carnet } from './espaces.js';

/* Lecteur de cartes par la caméra (mobile/LECTEUR.md).
   Son code (kb/lecteur.js) et son moteur ne se chargent qu'au premier usage.
   Un thème branche son lot sur l'écran d'ajout :
     KB.lecteur.brancher({ ajouter(carte) → 'plein' si le lot est plein, retirer(carte), valider(),
                           ligne(carte) → sa ligne du lot, pour le tirage })
   et pose data-kb-champ sur son champ de saisie, data-kb="camera" sur son bouton. */
export let lecteurRappels = null, lecteurModule = null;
function chargerLecteur() {
  return chargerPartie('lecteur', 'Le lecteur de cartes n’a pas pu se charger').then(function () {
    lecteurModule = window.KBLecteur;
    return lecteurModule;
  });
}
/** Sans la caméra, le numéro se tape : le curseur va dans le champ. */
function versLeChamp() {
  const champ = document.querySelector('[data-kb-champ]');
  const saisie = champ && (champ.matches('input') ? champ : champ.querySelector('input'));
  if (saisie) saisie.focus();
}
export const lecteur = {
  brancher: function (rappels) { lecteurRappels = rappels; },
  rappels: function () { return lecteurRappels; },
  /** La caméra et le moteur de l'APK (KbCameraPlugin, ML Kit), ou null dans un navigateur. */
  natif: function () {
    const C = window.Capacitor;
    return KB.natif && C && C.Plugins && C.Plugins.KbCamera && typeof C.isPluginAvailable === 'function' && C.isPluginAvailable('KbCamera') ? C.Plugins.KbCamera : null;
  },
  /** L'accord donné aux mesures de ML Kit : true, false, ou null tant que rien n'est répondu. */
  accord: function () { const v = lire(CLE.accord); return v === null ? null : v === 'oui'; },
  accorder: function (oui) { ecrire(CLE.accord, oui ? 'oui' : 'non'); },
  /** `mode` : « verifier » dit si l'on a la carte, sans rien ajouter ; sinon, la carte entre dans le lot. */
  ouvrir: function (depuis, mode) {
    const auClavier = mode === 'verifier' ? function () { carnet.ouvrir({ onglet: 'tout', recherche: true }); } : versLeChamp;
    const accord = lecteur.natif() ? lecteur.accord() : true;
    if (accord === null) {
      chargerPartie('accord', 'Le lecteur de cartes n’a pas pu se charger').then(function () {
        window.KBAccord.demander(function (oui) { if (oui) lecteur.ouvrir(depuis, mode); else auClavier(); });
      }, function (e) { toast(e.message, 'erreur'); });
      return;
    }
    if (!accord) { toast('Caméra refusée : vous la rouvrez dans les Réglages.'); auClavier(); return; }
    chargerLecteur().then(function (m) { m.ouvrir(depuis, mode); }, function (e) { toast(e.message, 'erreur'); });
  },
  verifier: function () { lecteur.ouvrir(null, 'verifier'); },
  /** De n'importe quel écran : celui d'ajout, puis la caméra. */
  ajouter: function () {
    location.hash = '#/ajout';
    let essais = 0;
    (function attendre() {
      if (lecteurRappels && document.querySelector('[data-kb-champ]')) lecteur.ouvrir();
      else if (essais++ < 20) setTimeout(attendre, 100);
    })();
  },
  fermer: function () { return lecteurModule ? lecteurModule.fermer() : false; },
  actif: function () { return !!(lecteurModule && lecteurModule.actif()); }
};
