/** Le navigateur : attendre la carte, la photographier, voter. */
import { BANDES, CLICHES_MS, CLICHES_N, DIFFERENTE, HAUTEUR_BANDE_MAX, HAUTEUR_BANDE_MIN, PAUSE_MS, VEILLE_MS, VOTES } from './reglages.js';
import { etat, signaler, verifie } from './etat.js';
import { analyser } from './analyser.js';
import { ZONE, correlation, decider, signature } from './references.js';
import { bande, sousElement } from './image.js';
import { poser, signalTenu } from './viseur.js';
import { avancerRideau, baisserRideau, finirRideau } from './rideau.js';
import { reconnue } from './confirmation.js';
import { autreSerie } from './lot.js';
import { sansReponse } from './natif.js';
import { traiterVerification } from './verification.js';
import { compterVue, direVue, majoritaire } from './vue.js';

/** L'illustration de la carte, vue par la caméra : pour confirmer, et voir qu'elle change. */
function empreinte(e) {
  const v = e.ui.video, cadre = sousElement(v, e.ui.cadre);
  return { cadre: cadre, sig: signature(v, cadre.x + ZONE.x * cadre.w, cadre.y + ZONE.y * cadre.h, ZONE.w * cadre.w, ZONE.h * cadre.h, e.toileEmpreinte) };
}

/* La veille recopie une part de l'image 4K : 200 à 800 ms sur le téléphone de l'essai
   (20 décembre), quand elle revenait toutes les 150 ms. Elle occupait alors tout le fil
   principal, et une lecture durait 7 s au lieu d'une. Elle se cale donc sur son propre
   coût : jamais plus d'un cinquième du temps. */
export function veille(e) {
  if (etat !== e || e.veille === null) return;
  const t = performance.now();
  veiller(e);
  if (etat !== e || e.veille === null) return;
  e.veille = setTimeout(function () { veille(e); }, Math.max(VEILLE_MS, (performance.now() - t) * 4));
}
/** La carte ajoutée est-elle partie ? Seulement quand on attend qu'elle parte. */
function veiller(e) {
  if (e.enPause || !e.moteur || !e.bloque || !e.reference) return;
  const v = e.ui.video;
  if (v.readyState < 2 || !v.videoWidth) return;
  const t = performance.now();
  const sig = empreinte(e).sig;
  e.mesures.veille = Math.round(performance.now() - t);
  e.ecarts = correlation(sig, e.reference) < DIFFERENTE ? e.ecarts + 1 : 0;
  if (e.ecarts >= 2) {
    e.bloque = null; e.reference = null; e.votes = [];
    if (!signalTenu()) poser('cherche');
  }
}

export function boucle(e, jeton) {
  if (etat !== e || e.enPause || jeton !== e.jeton) return;
  const suite = function (ms) { e.minuteur = setTimeout(function () { boucle(e, jeton); }, ms); };
  const v = e.ui.video;
  if (e.occupe || e.enCliches || v.readyState < 2 || !v.videoWidth) { suite(120); return; }
  if (Date.now() - e.derniereLecture > PAUSE_MS) { e.seance.pause(); return; }
  // Le rideau finit de tomber ou de se lever : rien à lire.
  if (e.rideau && !e.cliches) { suite(120); return; }

  // Derrière le rideau, on lit les clichés ; sinon, ce que voit la caméra, quatre façons à tour
  // de rôle : clair sur sombre ou l'inverse, et deux bandes (la carte n'est jamais posée au
  // millimètre dans le cadre).
  let c;
  if (e.cliches) {
    if (!e.cliches.length) { sansReponse(e); suite(120); return; }
    c = e.cliches.shift();
  } else {
    const tour = e.tour++;
    c = cliche(e, tour % 2 === 1, (tour >> 1) % BANDES.length, e.toileBande);
  }
  e.mesures.capture = c.mesure.capture;
  e.mesures.nettete = c.mesure.nettete;
  e.occupe = true;
  const debut = Date.now();
  e.moteur.recognize(c.toile).then(function (r) {
    if (etat !== e) return;
    e.occupe = false;
    e.mesures.lecture = Date.now() - debut;
    if (e.enPause || jeton !== e.jeton) return;
    if (e.cliches) avancerRideau(e, 1 - e.cliches.length / CLICHES_N);
    traiter(e, r.data.text, c.emp, Date.now() - debut, c, c.mesure);
    suite(40);
  }, function () {
    if (etat !== e) return;
    e.occupe = false;
    suite(400);
  });
}

/** Une image de la caméra, prête à lire : la bande de la référence, et l'empreinte de l'illustration. */
function cliche(e, inverser, variante, toile) {
  const debut = performance.now(), vue = empreinte(e), cadre = vue.cadre, zone = BANDES[variante];
  bande(e.ui.video, {
    x: cadre.x + zone.x0 * cadre.w, y: cadre.y + zone.y0 * cadre.h,
    w: (zone.x1 - zone.x0) * cadre.w, h: (zone.y1 - zone.y0) * cadre.h
  }, toile, inverser, { min: HAUTEUR_BANDE_MIN, max: HAUTEUR_BANDE_MAX });
  return {
    toile: toile, emp: vue.sig, inverser: inverser, variante: variante,
    mesure: { capture: Math.round(performance.now() - debut), nettete: toile.nettete }
  };
}
/**
 * Une première lecture a donné une carte : encore trois images, puis le rideau. La lecture qui
 * a réussi montre la bonne façon de lire (sens et bande) : on la garde, et on tente l'inverse
 * entre les deux. Ces images suffisent à confirmer ; l'utilisateur n'a plus à tenir la carte.
 */
function prendreCliches(e, passe) {
  const pris = [];
  e.enCliches = true;
  poser('vise');
  (function suivant() {
    if (etat !== e || e.enPause || !e.enCliches) { e.enCliches = false; return; }
    pris.push(cliche(e, pris.length === 1 ? !passe.inverser : passe.inverser, passe.variante, document.createElement('canvas')));
    if (pris.length < CLICHES_N) { setTimeout(suivant, CLICHES_MS); return; }
    e.enCliches = false;
    e.cliches = pris;
    poser('analyse');
    baisserRideau(e);
    signaler('prise', { n: pris.length });
  })();
}

function traiter(e, brut, emp, duree, passe, mesure) {
  if (verifie(e)) { traiterVerification(e, brut, emp, duree, mesure); return; }
  const lu = analyser(brut, e.savoir);
  const choix = lu.autre ? null : decider(lu, emp, e);
  const vote = lu.autre ? 'a:' + lu.autre : !choix ? null : (choix.mode === 'texte' ? 't:' : 'c:') + choix.carte.id;
  e.votes.push(vote);
  while (e.votes.length > VOTES) e.votes.shift();
  e.exactesVues.push(lu.exactes.length === 1 ? String(lu.exactes[0].id) : null);
  while (e.exactesVues.length > 4) e.exactesVues.shift();
  const arrondi = function (x) { return typeof x === 'number' ? Math.round(x * 1000) / 1000 : null; };
  signaler('lecture', {
    texte: brut, vote: vote, ms: duree, passe: (passe.inverser ? 'i' : 'n') + passe.variante, moteur: 'tesseract',
    capture: mesure && mesure.capture, nettete: mesure && mesure.nettete,
    candidats: lu.candidats.map(function (x) { return x.carte.number; }), exactes: lu.exactes.map(function (c) { return c.number; }),
    mode: choix && choix.mode, score: choix && arrondi(choix.s), marge: choix && arrondi(choix.marge)
  });
  const presente = compterVue(e, vote || lu.brut || lu.candidats.length, mesure);

  const stable = majoritaire(e.votes);
  let carte = null, mode = null;
  if (stable && stable.indexOf('a:') === 0) {
    if (stable !== e.bloque) {
      e.bloque = stable; e.reference = emp; e.ecarts = 0; e.votes = [];
      e.cliches = null;
      finirRideau(e, false, function () { autreSerie(stable.slice(2)); });
    }
    return;
  }
  if (stable) { carte = e.savoir.parId.get(stable.slice(2)); mode = choix && choix.mode; }
  if (!carte) {
    // Le numéro lu exactement deux fois, sans que l'image confirme (reflets d'une holographique) :
    // l'utilisateur confirme de toute façon.
    const id = e.exactesVues[e.exactesVues.length - 1];
    if (id && e.exactesVues.filter(function (x) { return x === id; }).length >= 2) { carte = e.savoir.parId.get(id); mode = 'texte'; }
  }
  if (carte && !(e.bloque && e.bloque.slice(2) === String(carte.id))) {
    e.votes = []; e.exactesVues = [];
    e.reference = emp;
    e.cliches = null;
    finirRideau(e, true, function () { reconnue(carte, { mode: mode, moteur: 'tesseract' }); });
    return;
  }
  if (e.rideau) return;
  if (!e.bloque && (vote || lu.exactes.length === 1)) { prendreCliches(e, passe); return; }
  direVue(e, presente);
}

export function webReprendre(e, carte) {
  e.enConfirmation = false;
  e.cliches = null;
  e.tenuJusqua = 0;
  e.votes = []; e.exactesVues = [];
  e.derniereLecture = Date.now();
  if (carte) {
    // Elle reste bloquée tant qu'elle est devant l'objectif : sinon elle reviendrait aussitôt.
    e.bloque = 'c:' + carte.id; e.ecarts = 0;
    if (!e.reference) e.reference = empreinte(e).sig;
    poser('suivante');
  } else poser('cherche');
}
