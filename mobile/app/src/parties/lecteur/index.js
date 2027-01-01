/** Le lecteur de cartes par la caméra (mobile/LECTEUR.md) : ce que window.KBLecteur offre. */
import { HAUTEUR_BANDE_MAX, HAUTEUR_BANDE_MIN, KB, LANGUES } from './reglages.js';
import { etat, verifie } from './etat.js';
import { preparerMoteur } from './moteurWeb.js';
import { chiffres, connaissance } from './numero.js';
import { analyser } from './analyser.js';
import { normal } from './noms.js';
import './references.js';
import { identifier } from './identifier.js';
import { bande, hauteurSource, largeurSource } from './image.js';
import './icones.js';
import './style.js';
import './viseur.js';
import { avancerRideau, baisserRideau, leverRideau, phaseRideau } from './rideau.js';
import './plateau.js';
import { repondre } from './confirmation.js';
import './scans.js';
import './lot.js';
import './natif.js';
import './camera.js';
import './veille.js';
import { conclureVerification, designer } from './verification.js';
import { fermer, ouvrir } from './session.js';

window.KBLecteur = {
  /** Ce que kb/verifier/reconnaitre.js reprend : lire et décider, série par série. */
  outils: { identifier: identifier, analyser: analyser, normal: normal, chiffres: chiffres, langues: LANGUES },
  ouvrir: ouvrir,
  // Retour d'Android, sortie de l'écran : le clavier ne s'ouvre pas tout seul.
  fermer: function () { const verifiait = etat && verifie(etat), ferme = fermer(false); if (verifiait) KB.rattraper(); return ferme; },
  actif: function () { return !!etat; },
  // Exposés pour les essais : les mêmes analyses que pendant la lecture.
  analyser: function (texte) { return analyser(texte, connaissance()); },
  /** lectures : [{ lignes: [{ t, b: [x, y, l, h] en millièmes }] }], comme les rend la caméra native. */
  identifier: function (lectures, final) {
    const id = identifier(lectures.map(function (d) { return { lignes: d.lignes }; }), connaissance(), final !== false);
    return id && { numero: id.carte && id.carte.number, nom: id.carte && id.carte.name, autre: id.autre || null, sure: !!id.sure, mode: id.mode || null };
  },
  // Ce que fait le lecteur ouvert : moteur, résolution, dernières durées (ms) et netteté.
  diagnostic: function () {
    if (!etat) return null;
    const e = etat, p = e.piste, v = e.ui.video;
    const lire = function (f) { try { return p && p[f] ? p[f]() : null; } catch (x) { return null; } };
    return {
      moteur: e.natif ? 'mlkit' : 'tesseract', etat: e.etatAffiche, phase: e.phase || null,
      video: e.natif ? e.resolution : [v.videoWidth, v.videoHeight],
      mesures: Object.assign({}, e.mesures),
      prises: e.prises.map(function (x) { return { numero: x.carte.number, n: x.n }; }),
      confirmation: !e.ui.confirmation.hidden,
      reglages: lire('getSettings'), capacites: lire('getCapabilities')
    };
  },
  /** Pour les essais : fige le rideau dans une phase (« analyse », « trouvee », « rien ») ; null le lève. */
  rideau: function (phase, lu) {
    const e = etat;
    if (!e) return false;
    if (!phase) { leverRideau(e); return true; }
    baisserRideau(e);
    clearTimeout(e.minuteurRideau);
    avancerRideau(e, lu === undefined ? 0.5 : lu);
    phaseRideau(e, phase);
    return true;
  },
  /** Pour les essais : en mode « Vérifier », une rafale lue par le moteur natif (`lectures`, comme `identifier`), jusqu'à sa réponse. */
  verifier: function (lectures) {
    const e = etat;
    if (!e || !e.recon) return false;
    e.lectures = lectures.map(function (d) { return { lignes: d.lignes, nettete: 90 }; });
    conclureVerification(e, designer(e, e.lectures, true));
    return true;
  },
  /** Pour les essais : répondre à la carte affichée en grand, comme d'un toucher. */
  repondre: function (oui) { return repondre(!!oui); },
  /**
   * Pour les essais : lit une image fixe (photo, capture du viseur) comme le moteur du
   * navigateur lit la vidéo. zone : en pixels de l'image ; hauteurs : de la bande.
   */
  lire: function (source, zone, hauteurs) {
    const hs = hauteurs || [{ min: HAUTEUR_BANDE_MIN, max: HAUTEUR_BANDE_MAX }];
    const z = zone || { x: 0, y: 0, w: largeurSource(source), h: hauteurSource(source) };
    return preparerMoteur().then(function (moteurPret) {
      const savoir = connaissance(), toile = document.createElement('canvas'), resultats = [];
      const faire = function (k) {
        if (k >= hs.length * 2) return resultats;
        const inverser = k % 2 === 1, t = performance.now();
        bande(source, z, toile, inverser, hs[k >> 1]);
        const capture = Math.round(performance.now() - t), net = toile.nettete, debut = performance.now();
        return moteurPret.recognize(toile).then(function (r) {
          const lu = analyser(r.data.text, savoir);
          resultats.push({
            passe: (inverser ? 'i' : 'n') + (k >> 1), texte: r.data.text, nettete: net, capture: capture,
            ms: Math.round(performance.now() - debut),
            candidats: lu.candidats.map(function (x) { return x.carte.number; }), exactes: lu.exactes.map(function (c) { return c.number; })
          });
          return faire(k + 1);
        });
      };
      return faire(0);
    });
  },
  // La dernière bande envoyée au moteur du navigateur.
  apercu: function () { return etat && etat.toileBande.width ? etat.toileBande.toDataURL('image/png') : null; }
};
