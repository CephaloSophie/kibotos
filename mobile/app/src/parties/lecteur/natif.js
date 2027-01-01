/** La caméra de l'APK : présence, rafale, lecture par ML Kit. */
import { DIFFERENTE_MOTS, PRESENCE_LIGNES, PRESENCE_TOURS, RAFALE_MS, RAFALE_N } from './reglages.js';
import { etat, plugin, signaler, verifie } from './etat.js';
import { communs, lireImage, motsDe } from './identifier.js';
import { poser, signalTenu, signalerUnMoment, vibrer } from './viseur.js';
import { avancerRideau, baisserRideau, finirRideau } from './rideau.js';
import { reconnue } from './confirmation.js';
import { autreSerie } from './lot.js';
import { conclureVerification, designer } from './verification.js';
import { cadreFractions, direRate, lignesLues, natifMode, nettetes } from './rafale.js';

export function demarrerNatif(e) {
  const P = plugin();
  document.documentElement.classList.add('kb-scan-natif');
  e.ecoutes = ['veille', 'prise', 'lecture', 'fin', 'erreur'].map(function (nom) {
    return P.addListener(nom, function (d) { if (etat === e) surNatif(e, nom, d || {}); });
  });
  return P.ouvrir({ cadre: cadreFractions(e) }).then(function (r) {
    e.lampeDispo = !!(r && r.lampe);
    e.resolution = r && r.largeur ? [r.largeur, r.hauteur] : null;
    e.phase = 'veille';
  });
}
export function arreterNatif(e) {
  const P = plugin();
  (e.ecoutes || []).forEach(function (h) { Promise.resolve(h).then(function (x) { if (x && x.remove) x.remove(); }); });
  e.ecoutes = [];
  document.documentElement.classList.remove('kb-scan-natif');
  if (P) P.fermer().catch(function () {});
}

function surNatif(e, type, d) {
  if (type === 'erreur') { e.mesures.erreur = d.erreur; signaler('erreur', d); return; }
  if (type === 'veille') { veilleNatif(e, d); return; }
  if (d.rafale !== e.rafale) return;
  if (type === 'prise') {
    // Les images sont prises : l'utilisateur peut relâcher, la lecture continue sans lui.
    // Reconnue avant la fin de la rafale : la carte s'affiche déjà, sans rideau.
    if (e.phase !== 'rafale') return;
    e.mesures.prise = d.ms;
    poser('analyse');
    if (verifie(e)) { vibrer(12); return; }
    baisserRideau(e);
    avancerRideau(e, e.lectures.length / RAFALE_N);
    signaler('prise', { ms: d.ms, n: d.n });
  } else if (type === 'lecture') {
    if (e.phase !== 'rafale') return;
    e.lectures.push(d);
    avancerRideau(e, e.lectures.length / RAFALE_N);
    e.mesures.lecture = d.ms;
    e.mesures.nettete = d.nettete;
    const id = designer(e, e.lectures, false);
    signaler('lecture', Object.assign({
      texte: (d.lignes || []).map(function (l) { return l.t; }).join('\n'), ms: d.ms, nettete: d.nettete, index: d.index, moteur: 'mlkit',
      decision: id && (id.carte ? id.carte.number : id.autre), mode: id && id.mode
    }, verifie(e) ? {} : {
      exactes: lireImage(d, e.savoir).lu.exactes.map(function (c) { return c.number; }),
      noms: Array.from(lireImage(d, e.savoir).noms.values()).map(function (c) { return c.number; })
    }));
    if (id && id.sure) {
      plugin().stop().catch(function () {});
      conclure(e, id);
    }
  } else if (type === 'fin') {
    if (e.phase !== 'rafale') return;
    conclure(e, designer(e, e.lectures, true));
  }
}

/** Une rafale finie (ou arrêtée tôt) : la carte, ou un signal, et la veille reprend. */
function conclure(e, id) {
  e.phase = 'conclusion';
  e.presents = 0;
  if (verifie(e)) { conclureVerification(e, id); return; }
  const nets = nettetes(e), lignes = lignesLues(e);
  signaler('rafale', { decision: id && (id.carte ? id.carte.number : id.autre), mode: id && id.mode, lues: e.lectures.length, nettete: nets[nets.length - 1] || 0, lignes: lignes });
  finirRideau(e, !!(id && id.carte), function () {
    e.phase = 'veille';
    if (id && id.carte) {
      e.motsDepart = e.motsVeille;
      reconnue(id.carte, { mode: id.mode, moteur: 'mlkit' });
      return;
    }
    natifMode(e, 'veille');
    if (id && id.autre) { e.attenteDepart = id.autre; e.motsDepart = e.motsVeille; autreSerie(id.autre); return; }
    direRate(nets, lignes);
  });
}
/** Le moteur ne répond plus (ou, dans un navigateur, les clichés n'ont rien donné) : on recommence. */
export function sansReponse(e) {
  if (e.natif) { plugin().stop().catch(function () {}); conclure(e, null); return; }
  e.cliches = null;
  finirRideau(e, false, function () { signalerUnMoment('illisible'); vibrer([20, 60, 20]); });
}

/** La veille : y a-t-il une carte dans le cadre ? Si oui, deux fois de suite, la rafale. */
function veilleNatif(e, d) {
  if (e.phase !== 'veille' || e.enPause || !e.ui.confirmation.hidden) return;
  e.mesures.veille = d.ms;
  const lignes = (d.lignes || []).filter(function (l) { return String(l.t || '').replace(/\s/g, '').length >= 2; });
  const presente = lignes.length >= PRESENCE_LIGNES;
  const mots = motsDe(lignes);
  if (presente) e.derniereVue = Date.now();
  // Après une carte : on attend qu'elle parte, ou qu'une autre la remplace. Deux cartes d'une
  // série partagent beaucoup de mots (Faiblesse, Retraite, Illus.) : le nom ou le numéro lus
  // en veille le disent mieux, quand ils sont lisibles.
  if (e.attenteDepart) {
    const vue = presente ? designer(e, [{ lignes: lignes }], true) : null;
    const autreCarte = vue && !vue.plusieurs && (vue.carte ? String(vue.carte.id) : vue.autre) !== String(e.attenteDepart);
    if (!presente) e.absences = (e.absences || 0) + 1;
    else if (autreCarte || (e.motsDepart && e.motsDepart.size >= 3 && communs(mots, e.motsDepart) < DIFFERENTE_MOTS)) e.absences = 2;
    else e.absences = 0;
    if (e.absences >= 2) { e.attenteDepart = null; e.absences = 0; }
    else {
      if (!signalTenu()) poser(verifie(e) ? e.ton : 'suivante');
      return;
    }
  }
  if (signalTenu()) return;
  if (!presente) {
    e.presents = 0;
    poser('cherche');
    return;
  }
  e.motsVeille = mots;
  e.presents++;
  if (e.presents < PRESENCE_TOURS) { poser('vise'); return; }
  lancerRafale(e);
}
function lancerRafale(e) {
  const P = plugin();
  e.phase = 'rafale';
  e.lectures = [];
  poser('vise');
  // La jauge : la mise au point (≤ 0,6 s) puis la rafale.
  e.ui.viseur.style.setProperty('--duree', (RAFALE_MS + 450) + 'ms');
  const jauge = e.ui.cadre.querySelector('.jauge i');
  jauge.style.animation = 'none';
  void jauge.offsetWidth;
  jauge.style.animation = '';
  P.rafale({ n: RAFALE_N, duree: RAFALE_MS, cadre: cadreFractions(e) }).then(function (r) {
    if (etat !== e) return;
    e.rafale = r && r.rafale;
  }, function () {
    if (etat !== e) return;
    e.phase = 'veille';
    natifMode(e, 'veille');
  });
}

export function natifReprendre(e, carte) {
  e.phase = 'veille';
  e.presents = 0;
  e.tenuJusqua = 0;
  if (carte) { e.attenteDepart = carte.id; e.absences = 0; }
  natifMode(e, 'veille');
  poser(carte ? 'suivante' : 'cherche');
}
