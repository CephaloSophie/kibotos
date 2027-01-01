/** Ce que fait chaque bouton, chaque champ, chaque touche. */
import { $, K, aujourdhui, n3, reduit } from './outils.js';
import { FAV1, etat, parIndex } from './donnees.js';
import { PAS } from './heures.js';
import { chercherStele, tamiser } from './vues/fouille.js';
import { htmlRevers, retourner, tourner } from './vues/tourner.js';
import { TRIS, majGrille, majStrates, ouvrirStrates } from './vues/cartes.js';
import { vueCarte } from './vues/carte.js';
import { ajouterAuLot, majLot, majSuggestions, validerLot } from './vues/ajout.js';
import { animerRot, cad, elPlateau, fermerCadran } from './cadran.js';
import { poussiere } from './grains.js';
import { annonce } from './annonce.js';
import { lireAdresse } from './adresse.js';
import { majSceau, prochaineManquante } from './vues/niches.js';

function favori(t) {
  const cc = parIndex.get(+lireAdresse().parts[1]), id = t.dataset.action === 'favori' ? FAV1 && FAV1.id : t.dataset.v;
  if (!id) { annonce('Créez d’abord une liste de favoris dans la version complète.'); return; }
  if (!KB.peutFavori(cc)) return;
  const k = cc.favorites.indexOf(id);
  KB.favori(cc, id, k < 0);
  if (k >= 0) cc.favorites.splice(k, 1); else cc.favorites.push(id);
  const nomL = K.favorites.filter(function (l) { return l.id === id; })[0].name;
  vueCarte(cc.index);
  annonce(k >= 0 ? 'Retirée de « ' + nomL + ' ».' : 'Ajoutée à « ' + nomL + ' ».');
  const again = $('[data-action="' + t.dataset.action + '"]' + (t.dataset.action === 'liste-carte' ? '[data-v="' + id + '"]' : '')); if (again) again.focus();
}

function changerLot(t) {
  const l = etat.lot, j = l.findIndex(function (x) { return x.index === +t.dataset.i; });
  if (j < 0) return;
  if (t.dataset.action === 'lot-plus') { if (!KB.booster.accepte(l, 'n', false)) { annonce(KB.booster.refus()); return; } const lg = l.splice(j, 1)[0]; lg.n++; l.unshift(lg); }
  else { l[j].n--; if (!l[j].n) l.splice(j, 1); }
  majLot(t.dataset.action === 'lot-plus');
  const foc = $('#lot [data-action="' + t.dataset.action + '"][data-i="' + t.dataset.i + '"]'); if (foc) foc.focus({ preventScroll: true });
}

/** Un geste, une fonction : la valeur de data-action la nomme. */
const GESTES = {
  'fermer-cadran': () => fermerCadran(),
  prec: () => tourner(etat.page - 1),
  suiv: () => tourner(etat.page + 1),
  revers: () => retourner(!etat.revers),
  page(t) {
    const p = +t.dataset.page;
    retourner(false);
    setTimeout(function () { tourner(p); }, reduit.matches ? 0 : 420);
  },
  manquante() {
    const m = prochaineManquante();
    retourner(false);
    if (!m) { annonce('Plus aucune manquante : la série est complète.'); return; }
    setTimeout(function () {
      if (m.page === etat.page) { const el = $('#niches [data-i="' + m.carte.index + '"]'); if (el) { el.classList.add('reperee'); setTimeout(function () { el.classList.remove('reperee'); }, 3600); } }
      else tourner(m.page, { reperer: m.carte.index });
      annonce('Prochaine manquante : ' + n3(m.carte) + ', ' + m.carte.name + ' (page ' + m.page + ').');
    }, reduit.matches ? 0 : 420);
  },
  chercher: () => chercherStele(true),
  'fermer-recherche': () => chercherStele(false),
  tamis(t) {
    tamiser({ filtre: t.dataset.biblioFiltre });
    const choisi = $('#tamis [aria-pressed="true"]'); choisi.focus({ preventScroll: true }); choisi.scrollIntoView({ block: 'nearest', inline: 'center' });
  },
  trier() {
    const ordres = KB.bibliotheque.tris(), io = ordres.findIndex(function (x) { return x.actif; });
    tamiser({ tri: ordres[(io + 1) % ordres.length].cle });
  },
  strates: () => ouvrirStrates(!$('#strates').classList.contains('ouverte')),
  voir(t) {
    etat.f.voir = t.dataset.v; majStrates(); majGrille(); refocus('voir', etat.f.voir);
  },
  tri(t) {
    etat.f.tri = t.dataset.v; etat.f.sens = TRIS.filter(function (x) { return x[0] === etat.f.tri; })[0][2];
    majStrates(); majGrille(); refocus('tri', etat.f.tri);
  },
  sens() {
    etat.f.sens = -etat.f.sens; majStrates(); majGrille(); const s = $('#strates .sens'); if (s) s.focus();
  },
  liste(t) {
    etat.f.liste = t.dataset.v; majStrates(); majGrille(); refocus('liste', etat.f.liste);
  },
  reinit() {
    etat.f = { voir: 'toutes', tri: 'numero', sens: 1, liste: '', q: '' }; $('#q').value = ''; $('[data-action="vider-q"]').hidden = true; majStrates(); majGrille();
  },
  'vider-q'(t) {
    etat.f.q = ''; $('#q').value = ''; t.hidden = true; majGrille(); $('#q').focus();
  },
  'ajouter-ex'() {
    const c = parIndex.get(+lireAdresse().parts[1]);
    KB.ajouterExemplaire(c);
    c.qty++; c.lastAt = aujourdhui(); if (!c.firstAt) c.firstAt = c.lastAt;
    vueCarte(c.index); annonce('Un exemplaire de plus : ' + c.name + ' ×' + c.qty + '.');
    const btn = $('[data-action="ajouter-ex"]'); if (btn) { btn.focus(); const r = btn.getBoundingClientRect(); poussiere(r.left + 30, r.top + r.height / 2, 26); }
  },
  favori,
  'liste-carte': favori,
  'fermer-ajout': () => location.hash = etat.retour || '#/accueil',
  essai(t) {
    const inp = $('#saisie'); inp.value = t.dataset.v; majSuggestions(); inp.focus();
  },
  'vider-saisie'() {
    $('#saisie').value = ''; majSuggestions(); $('#saisie').focus();
  },
  sugg: (t) => ajouterAuLot(+t.dataset.i),
  'lot-plus': changerLot,
  'lot-moins': changerLot,
  'lot-vider'() {
    etat.lot = []; etat.lotValide = null; majLot();
  },
  'lot-valider': () => validerLot(),
};

document.addEventListener('click', function (e) {
  const t = e.target.closest('[data-action]');
  if (!t) return;
  GESTES[t.dataset.action]?.(t, e);
});
function refocus(groupe, v) { const x = $('#strates [data-action="' + groupe + '"][data-v="' + v + '"]'); if (x) x.focus({ preventScroll: true }); }
document.addEventListener('change', function (e) {
  if (e.target.id === 'marquer') {
    etat.marquer = e.target.checked;
    $('#revers-face').innerHTML = htmlRevers();
    $('#marquer').focus();
    majSceau(false);
    annonce(etat.marquer ? 'Les pages complètes porteront le sceau solaire.' : 'Plus de sceau sur les pages complètes.');
  }
});
document.addEventListener('keydown', function (e) {
  if (e.defaultPrevented) return;
  const champ = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName);
  if (cad.ouvert) {
    if (e.key === 'Escape') { fermerCadran(); elPlateau.focus(); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); animerRot(Math.round(cad.rot / PAS) * PAS + (e.key === 'ArrowRight' ? PAS : -PAS), 260); }
    return;
  }
  if (e.key === 'Escape') {
    if ($('.strates.ouverte')) { ouvrirStrates(false); $('.btn-strates').focus(); return; }
    if (etat.revers) { retourner(false); return; }
    if ($('.outils.cherche')) { chercherStele(false); return; }
  }
  if (champ) return;
  if (etat.vue === 'classeur' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
    e.preventDefault();
    tourner(etat.page + (e.key === 'ArrowRight' ? 1 : -1));
  }
});
