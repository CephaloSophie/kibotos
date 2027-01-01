/** Ce que fait chaque bouton, chaque touche. */
import { $, creer, ecrire, esc, reduit } from './outils.js';
import { AUJOURDHUI, FAV1, FAV1_NOM, etat, parIndex, prochaineATrouver } from './donnees.js';
import { bourgeon, tige } from './page.js';
import { fermerTige } from './tige.js';
import { rendre } from './routeur.js';
import { ouvrirRecherche, reglerBiblio } from './vues/serre.js';
import { allerA, couper, tourner } from './vues/tourner.js';
import { fermerVolet, ouvrirReglages } from './vues/reglages.js';
import { fermerJardiniere, ouvrirJardiniere, rafraichirJardiniere } from './vues/jardiniere.js';
import { ajouterAuLot, majLot, retirerDuLot, validerLot } from './vues/ajout.js';
import { lireAdresse } from './adresse.js';
import { noter } from './note.js';
import { arrivee, planche } from './vues/planche.js';
import { majGrille } from './vues/grille.js';

/** Un geste, une fonction : la valeur de data-act la nomme. */
const GESTES = {
  'fermer-tige': () => fermerTige(),
  tourner: (el) => tourner(Number(el.dataset.sens)),
  reglages: () => ouvrirReglages(),
  'fermer-volet': () => fermerVolet(),
  marquer(el) {
    etat.marquer = !etat.marquer; ecrire('plante.marquer', etat.marquer);
    el.setAttribute('aria-checked', String(etat.marquer));
    const pile = $('#pile');
    if (pile) { couper(); const neuve = creer(planche(etat.page)); $('.planche.courante', pile).replaceWith(neuve); arrivee(neuve); }
  },
  aller(el) {
    const p = Number(el.dataset.page); fermerVolet(function () { allerA(p); });
  },
  manquante() {
    const pm = prochaineATrouver(etat.page);
    if (!pm) return;
    fermerVolet(function () {
      allerA(pm.page);
      setTimeout(function () {
        const cible = $('#pile .planche.courante .poche[data-i="' + pm.carte.index + '"]');
        if (cible && !reduit()) cible.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }, { transform: 'scale(1)' }, { transform: 'scale(1.07)' }, { transform: 'scale(1)' }], { duration: 900, easing: 'ease-in-out' });
      }, reduit() ? 0 : 700);
    });
  },
  effacer(el) {
    etat.q = ''; const cq = $('#champ-cartes'); cq.value = ''; el.hidden = true; majGrille(); cq.focus();
  },
  filtres: () => ouvrirJardiniere(),
  'fermer-filtres': () => fermerJardiniere(),
  filtre(el) {
    etat.filtre = el.dataset.v; rafraichirJardiniere();
  },
  tri(el) {
    if (etat.tri === el.dataset.v) etat.sens[etat.tri] *= -1; etat.tri = el.dataset.v; rafraichirJardiniere();
  },
  sens() {
    etat.sens[etat.tri] *= -1; rafraichirJardiniere();
  },
  fav(el) {
    etat.fav = el.dataset.v; rafraichirJardiniere();
  },
  'biblio-filtre': (el) => reglerBiblio({ filtre: el.dataset.biblioFiltre }),
  'biblio-tri'() {
    const tris = KB.bibliotheque.tris(), suivant = tris[(tris.findIndex(function (t) { return t.actif; }) + 1) % tris.length];
    reglerBiblio({ tri: suivant.cle });
  },
  'biblio-chercher': () => ouvrirRecherche(!$('#outils').classList.contains('cherche')),
  'un-de-plus'(el) {
    const c = parIndex.get(Number(el.dataset.i));
    KB.ajouterExemplaire(c);
    c.qty++; c.lastAt = AUJOURDHUI; if (!c.firstAt) c.firstAt = AUJOURDHUI; c.seq = ++etat.seq;
    rendre(lireAdresse(), true);
    noter('Un exemplaire de plus : <b>' + esc(c.name) + '</b> ×' + c.qty + '.');
  },
  favori(el) {
    const cf = parIndex.get(Number(el.dataset.i));
    if (!FAV1) { noter('Créez d’abord une liste de favoris dans la version complète.'); return; }
    if (!KB.peutFavori(cf)) return;
    const k = cf.favorites.indexOf(FAV1);
    KB.favori(cf, FAV1, k < 0);
    if (k >= 0) cf.favorites.splice(k, 1); else cf.favorites.push(FAV1);
    rendre(lireAdresse(), true);
    noter('<b>' + esc(cf.name) + '</b> ' + (k >= 0 ? 'quitte' : 'rejoint') + ' « ' + esc(FAV1_NOM) + ' ».');
  },
  ajouter: (el) => ajouterAuLot(Number(el.dataset.i)),
  'ajouter-sugg'(el) {
    ajouterAuLot(Number(el.dataset.i));
    const ch = $('#champ-ajout'); ch.value = ''; ch.dispatchEvent(new Event('input')); ch.focus();
  },
  plus: (el) => ajouterAuLot(Number(el.dataset.i)),
  moins: (el) => retirerDuLot(Number(el.dataset.i)),
  'lot-vider'() {
    etat.lot = []; $('#alerte').hidden = true; majLot(false);
  },
  'lot-valider': () => validerLot(),
};

document.addEventListener('click', function (e) {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  GESTES[act]?.(el, e);
});

document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') {
    if (tige.classList.contains('visible')) { fermerTige(); bourgeon.focus(); return; }
    if ($('.volet')) { fermerVolet(); return; }
    if ($('#jardiniere')) { fermerJardiniere(); return; }
  }
  if (etat.route !== 'classeur' || tige.classList.contains('visible') || $('.volet')) return;
  const cible = e.target;
  if (cible && (cible.tagName === 'INPUT' || cible.tagName === 'TEXTAREA' || cible.isContentEditable)) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); tourner(1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); tourner(-1); }
});
