/** Vérifier une carte : l'ai-je, combien ? Rien n'est écrit. */
import { KB, VOTES } from './reglages.js';
import { etat, plugin, signaler, verifie } from './etat.js';
import { MARGE_IMAGE, SEUIL_IMAGE, correlation, precharger, pretes, reference } from './references.js';
import { identifier } from './identifier.js';
import { poser, signalerUnMoment, vibrer } from './viseur.js';
import { suivreScans } from './scans.js';
import { direRate, lignesLues, natifMode, nettetes } from './rafale.js';
import { compterVue, direVue, majoritaire } from './vue.js';

export function designer(e, lectures, final) {
  if (!verifie(e)) return identifier(lectures, e.savoir, final);
  return e.recon ? e.recon.identifier(lectures, final) : null;
}
/** « Ajouter » écrit dans le lot de l'écran d'ajout : ailleurs, il faut d'abord y aller. */
function surAjout() { return !!KB.lecteur.rappels() && !!document.querySelector('[data-kb-champ]'); }

export function poserMode(e, mode) {
  e.mode = mode;
  e.ui.viseur.setAttribute('data-mode', mode);
  [].forEach.call(e.ui.modes.children, function (b) { b.setAttribute('aria-checked', String(b.dataset.mode === mode)); });
  e.ui.serie.textContent = mode === 'verifier' ? 'Toutes vos séries' : [e.savoir.serie.name, e.savoir.serie.code, e.savoir.langue].filter(Boolean).join(' · ');
  e.ui.clavier.lastChild.textContent = mode === 'verifier' ? 'Chercher au clavier' : 'Revenir au clavier';
  if (mode === 'verifier') preparerVerification(e);
  else KB.requete('/economy/scans').then(function (s) { suivreScans(e, s); }, function () { /* serveur d'avant la 2.5.0 : sans limite */ });
}
export function changerMode(mode) {
  const e = etat;
  if (!e || e.mode === mode) return;
  if (mode === 'ajouter' && !surAjout()) { e.seance.fermer(false); KB.lecteur.ajouter(); return; }
  if (e.natif && e.phase === 'rafale') plugin().stop().catch(function () {});
  Object.assign(e, { votes: [], exactesVues: [], lectures: [], bloque: null, reference: null, ecarts: 0, attenteDepart: null, absences: 0, presents: 0, tenuJusqua: 0, cliches: null });
  poserMode(e, mode);
  vibrer(12);
  if (e.enPause || !e.ui.prepa.hidden || !e.ui.refus.hidden) return;
  poser('cherche');
  if (e.natif) { e.phase = 'veille'; natifMode(e, 'veille'); } else if (mode === 'ajouter' && !e.deckPret) precharger(e);
}

function preparerVerification(e) {
  if (e.verif) { e.verif.attendre(); return; }
  const rate = 'La vérification n’a pas pu se charger';
  Promise.all([KB.partie('carnet/monde', rate), KB.partie('verifier/reconnaitre', rate), KB.partie('verifier/verifier', rate)]).then(function () {
    if (etat !== e) return;
    e.verif = window.KBVerifier(e.ui, {
      choisie: function (c) { repondreVerification(e, c); },
      ouvrirCarnet: function () { e.seance.fermer(false); KB.carnet.ouvrir({ onglet: 'tout', recherche: true }); },
      echanger: function (c) { e.seance.fermer(false); KB.carnet.echanger(c, KB.lecteur.verifier); }
    });
    e.verif.attendre();
    function connaitre(monde) { e.monde = monde; e.recon = window.KBReconnaitre(monde); }
    return window.KBMonde.charger({
      provisoire: function (monde) { if (etat === e) { connaitre(monde); e.verif.dire('Mise à jour de vos cartes…'); } },
      avance: function (part) { if (etat === e) e.verif.dire('Chargement de vos cartes, ' + Math.round(part * 100) + ' %'); }
    }).then(function (monde) {
      if (etat !== e) return;
      connaitre(monde);
      const n = KB.nb(monde.cartes().length) + ' cartes de ' + monde.series.length + (monde.series.length > 1 ? ' séries' : ' série');
      e.verif.dire(monde.horsLigne ? 'Hors ligne : votre collection du ' + new Date(monde.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : n);
      signaler('carnet', { cartes: monde.cartes().length, series: monde.series.length, horsLigne: monde.horsLigne });
    });
  }).catch(function (err) { if (etat === e) { if (e.verif) e.verif.dire(err.message); else KB.toast(err.message, 'erreur'); } });
}

function repondreVerification(e, carte, doute) {
  e.ton = e.verif.repondre(carte, doute);
  poser(e.ton);
  e.attenteDepart = carte.id;
  e.motsDepart = e.motsVeille;
  e.absences = 0;
  signaler('verifie', { carte: carte.id, numero: carte.number, nom: carte.name, n: carte.qty, ton: e.ton, doute: !!doute });
}

/** Rien chez moi, ou le numéro seul a parlé : le catalogue entier tranche, s'il y a du réseau. */
function demanderAuCatalogue(e, lectures, autre, siRien) {
  poser('analyse');
  const vague = e.vague = (e.vague || 0) + 1;
  (e.recon ? e.recon.demander(lectures, autre) : Promise.resolve(null)).then(function (r) {
    if (etat !== e || !verifie(e) || vague !== e.vague) return;
    if (e.natif) { e.phase = 'veille'; natifMode(e, 'veille'); }
    if (r) repondreVerification(e, e.monde.carte(r.series.id, r.card.index) || e.verif.inconnue(r));
    else siRien();
  });
}
export function conclureVerification(e, id) {
  signaler('rafale', { decision: id && id.carte && id.carte.number, lues: e.lectures.length });
  if (id && (id.plusieurs || (id.carte && !id.doute))) {
    e.phase = 'veille';
    natifMode(e, 'veille');
    if (id.carte) { repondreVerification(e, id.carte); return; }
    proposerVerification(e, id.plusieurs);
    return;
  }
  const nets = nettetes(e), lignes = lignesLues(e);
  demanderAuCatalogue(e, e.lectures, id && id.autre, function () {
    if (id && id.carte) repondreVerification(e, id.carte, true);
    else if (!e.recon) signalerUnMoment('analyse', 'Chargement…');
    else direRate(nets, lignes);
  });
}
function proposerVerification(e, cartes) {
  e.verif.proposer(cartes);
  e.ton = 'suivante';
  e.attenteDepart = '?';
  e.motsDepart = e.motsVeille;
  e.absences = 0;
  signaler('choix', { cartes: cartes.map(function (c) { return c.id; }) });
}

/** Dans un navigateur, la référence seule se lit ; l'illustration départage les séries de même total. */
export function traiterVerification(e, brut, emp, duree, mesure) {
  if (!e.recon) { poser('analyse', 'Chargement…'); return; }
  const lu = e.recon.lire(brut);
  lu.cartes.forEach(reference);
  const notes = lu.cartes.filter(function (c) { return pretes.get(String(c.id)); }).map(function (c) { return { c: c, s: correlation(emp, pretes.get(String(c.id))) }; }).sort(function (a, b) { return b.s - a.s; });
  const image = notes.length && notes[0].s >= SEUIL_IMAGE && (notes.length < 2 || notes[0].s - notes[1].s >= MARGE_IMAGE) ? notes[0].c : null;
  const vote = image ? 'c:' + image.id : lu.cartes.length === 1 ? 't:' + lu.cartes[0].id : lu.cartes.length ? 't:?' : lu.identifiant ? 'a:' + lu.identifiant : null;
  e.votes.push(vote);
  while (e.votes.length > VOTES) e.votes.shift();
  signaler('lecture', { texte: brut, vote: vote, ms: duree, moteur: 'tesseract', nettete: mesure && mesure.nettete, exactes: lu.cartes.map(function (c) { return c.number; }) });
  const presente = compterVue(e, vote || lu.brut, mesure), stable = majoritaire(e.votes);
  if (!stable || (e.bloque && e.bloque.slice(2) === stable.slice(2))) { direVue(e, presente); return; }
  Object.assign(e, { votes: [], bloque: stable, reference: emp, ecarts: 0 });
  if (stable === 't:?') { proposerVerification(e, lu.cartes); return; }
  if (stable.charAt(0) === 'a') { demanderAuCatalogue(e, [], stable.slice(2), function () { e.ton = 'illisible'; signalerUnMoment('illisible', 'Carte inconnue'); }); return; }
  const carte = lu.cartes.find(function (c) { return String(c.id) === stable.slice(2); }) || e.monde.carte(stable.slice(2).split(':')[0], stable.slice(2).split(':')[1]);
  // L'image ne confirme pas (reflets, visuel absent) : le numéro, lu trois fois, reste à comparer d'un œil.
  if (carte) repondreVerification(e, carte, stable.charAt(0) === 't');
}
