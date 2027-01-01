/** Ouvrir, mettre en pause, reprendre, fermer. */
import { KB, PAUSE_MS, VEILLE_MS } from './reglages.js';
import { etat, plugin, poserEtat, signaler, verifie } from './etat.js';
import { preparerMoteur } from './moteurWeb.js';
import { connaissance } from './numero.js';
import { precharger } from './references.js';
import { construire, habiller, poser, styleDocument } from './viseur.js';
import { DECOR, chargerDecor, leverRideau, poserDecor } from './rideau.js';
import { rendrePlateau } from './plateau.js';
import { repondre } from './confirmation.js';
import { validerLot } from './lot.js';
import { arreterNatif, demarrerNatif, natifReprendre, sansReponse } from './natif.js';
import { arreterCamera, demarrerCamera, erreurCamera } from './camera.js';
import { boucle, veille, webReprendre } from './veille.js';
import { changerMode, poserMode } from './verification.js';
import { natifMode } from './rafale.js';

function reprendreLecture(e, carte) { leverRideau(e); if (e.natif) natifReprendre(e, carte); else webReprendre(e, carte); }

function lancer() {
  const e = etat;
  e.ui.refus.hidden = true;
  e.ui.pause.hidden = true;
  e.ui.prepa.hidden = false;
  poser('prepare');
  const depart = e.natif ? demarrerNatif(e).then(function () { return null; }) : Promise.all([demarrerCamera(e), preparerMoteur()]).then(function (r) { return r[1]; });
  depart.then(function (moteurWeb) {
    if (etat !== e) return;
    e.ui.prepa.hidden = true;
    e.ui.lampe.hidden = !e.lampeDispo;
    e.derniereLecture = Date.now();
    poser('cherche');
    signaler('pret', { moteur: e.natif ? 'mlkit' : 'tesseract', resolution: e.resolution });
    if (e.natif) return;
    e.moteur = moteurWeb;
    if (!verifie(e)) precharger(e);
    clearTimeout(e.veille);
    e.veille = setTimeout(function () { veille(e); }, VEILLE_MS);
    // Une seule boucle de lecture : après une pause, la lecture d'avant peut encore être en cours.
    clearTimeout(e.minuteur);
    e.jeton = (e.jeton || 0) + 1;
    boucle(e, e.jeton);
  }, function (err) {
    if (etat !== e) return;
    if (e.natif) arreterNatif(e); else arreterCamera(e);
    e.ui.prepa.hidden = true;
    const nom = err && (err.name || err.code);
    e.ui.refusTxt.textContent = nom ? erreurCamera({ name: nom, message: err.message }) : 'Le lecteur n’a pas pu démarrer : ' + (err && err.message || 'erreur inconnue') + '.';
    e.ui.refus.hidden = false;
    e.ui.$('.reessayer').hidden = nom === 'NonSecurise';
    poser('refus');
    signaler('refus', { raison: err && (nom || err.message) });
  });
}

function mettreEnPause() {
  const e = etat;
  if (!e || e.enPause) return;
  e.enPause = true;
  e.enCliches = false;
  e.cliches = null;
  leverRideau(e);
  if (e.natif) arreterNatif(e); else arreterCamera(e);
  e.ui.pause.hidden = false;
  poser('pause');
  signaler('pause');
}
function reprendre() {
  const e = etat;
  if (!e) return;
  e.enPause = false;
  e.derniereLecture = Date.now();
  lancer();
}
// En arrière-plan, la caméra s'arrête ; pas pendant son démarrage : la boîte
// de permission d'Android peut elle-même masquer la page.
function quandCache() {
  const e = etat;
  if (document.hidden && e && !e.enPause && (e.flux || (e.natif && e.phase))) mettreEnPause();
}
// Le moteur natif n'a pas de boucle à lui : sans carte depuis 2 minutes, la pause.
function surveiller() {
  const e = etat;
  if (!e || e.enPause || !e.natif || !e.phase) return;
  if (Date.now() - Math.max(e.derniereVue || 0, e.derniereLecture || 0) > PAUSE_MS && e.ui.confirmation.hidden) mettreEnPause();
}

/** `mode` : « ajouter » (par défaut), depuis l'écran d'ajout ; « verifier », de partout. */
export function ouvrir(depuis, mode) {
  if (etat) fermer();
  const rappels = KB.lecteur.rappels();
  const champ = (depuis && depuis.closest && depuis.closest('[data-kb-champ]')) || document.querySelector('[data-kb-champ]');
  if (!rappels && mode !== 'verifier') { KB.toast('La caméra s’ouvre depuis l’écran d’ajout.'); return; }
  styleDocument();
  const natif = !!plugin();
  const ui = construire(natif);
  habiller(ui.hote, champ || document.body);
  const savoir = connaissance();
  poserEtat({
    // Ce que les étapes demandent à la séance, sans avoir à l'importer.
    seance: { fermer: fermer, pause: mettreEnPause, reprendre: reprendreLecture, sansReponse: sansReponse },
    ui: ui, champ: champ, savoir: savoir, natif: natif, votes: [], exactesVues: [], bloque: null, reference: null, ecarts: 0,
    occupe: false, tour: 0, enPause: false, connues: {}, prises: [], mesures: {}, lectures: [], presents: 0,
    toileBande: document.createElement('canvas'), toileEmpreinte: document.createElement('canvas'),
    derniereLecture: Date.now()
  });
  document.body.appendChild(ui.hote);
  poserDecor(etat, DECOR);
  chargerDecor().then(function (d) { const e = etat; if (e && e.ui === ui && !e.rideau) poserDecor(e, d); });
  document.documentElement.classList.add('kb-scan');
  rendrePlateau(null);

  ui.$('.fermer').addEventListener('click', function () { fermer(true); KB.rattraper(); });
  ui.clavier.addEventListener('click', function () {
    if (!verifie(etat)) { fermer(true); return; }
    fermer(false);
    KB.carnet.ouvrir({ onglet: 'tout', recherche: true });
  });
  ui.modes.addEventListener('click', function (x) { const b = x.target.closest('button'); if (b) changerMode(b.dataset.mode); });
  ui.$('.reessayer').addEventListener('click', lancer);
  ui.$('.reprendre').addEventListener('click', reprendre);
  ui.$('.oui').addEventListener('click', function () { repondre(true); });
  ui.$('.non').addEventListener('click', function () { repondre(false); });
  ui.validerLot.addEventListener('click', validerLot);
  ui.lampe.addEventListener('click', function () {
    const e = etat, allumee = ui.lampe.getAttribute('aria-pressed') !== 'true';
    const fait = e.natif ? plugin().lampe({ allumee: allumee }) : e.piste ? e.piste.applyConstraints({ advanced: [{ torch: allumee }] }) : Promise.reject();
    fait.then(function () { e.lampeAllumee = allumee; ui.lampe.setAttribute('aria-pressed', String(allumee)); }, function () { ui.lampe.hidden = true; });
  });
  // Le cadre bouge avec la fenêtre (rotation, clavier) : la caméra native doit le savoir.
  etat.auRedimensionnement = function () { if (etat && etat.natif && etat.phase) natifMode(etat, etat.ui.confirmation.hidden && etat.phase === 'veille' ? 'veille' : 'arret'); };
  window.addEventListener('resize', etat.auRedimensionnement);
  document.addEventListener('visibilitychange', quandCache);
  etat.surveillance = setInterval(surveiller, 5000);
  poserMode(etat, mode === 'verifier' ? 'verifier' : 'ajouter');
  lancer();
}

/**
 * Ferme le viseur ; rend true s'il était ouvert (pour le bouton retour d'Android). La carte
 * affichée en grand est alors gardée : le retour referme d'abord la carte, puis le viseur.
 */
export function fermer(versClavier) {
  if (!etat) return false;
  const e = etat;
  if (!versClavier && !e.ui.confirmation.hidden) { repondre(true); return true; }
  if (e.natif) arreterNatif(e); else arreterCamera(e);
  clearTimeout(e.minuteurBulle);
  clearTimeout(e.minuteurRideau);
  clearInterval(e.surveillance);
  window.removeEventListener('resize', e.auRedimensionnement);
  document.removeEventListener('visibilitychange', quandCache);
  poserEtat(null);
  e.ui.hote.remove();
  document.documentElement.classList.remove('kb-scan', 'kb-scan-natif');
  signaler('ferme', { prises: e.prises.reduce(function (t, p) { return t + p.n; }, 0) });
  if (versClavier && !verifie(e)) {
    const champ = document.querySelector('[data-kb-champ] input');
    if (champ) champ.focus({ preventScroll: true });
  }
  return true;
}
