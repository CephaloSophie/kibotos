/** Ce que fait chaque bouton, chaque champ, chaque touche. */
import { $, K, esc, ico, reduit, src } from './outils.js';
import { FAV1, TODAY, byIndex, prochaineManquante, prochaineSeq, state } from './donnees.js';
import { billet } from './billet.js';
import { Etagere } from './vues/etagere.js';
import { Feuille } from './vues/feuille.js';
import { Classeur } from './vues/classeur.js';
import { majGrille } from './vues/cartes.js';
import { Sommaire } from './sommaire.js';
import { Ajout } from './vues/ajout.js';
import { poserQuery, rafraichir, vueCle, vueNom } from './adresse.js';
import { TRIS } from './vues/filtres.js';

/** Un geste, une fonction : la valeur de data-action la nomme. */
const GESTES = {
  sommaire: () => poserQuery('menu', !Sommaire.ouvert),
  'fermer-sommaire'() {
    poserQuery('menu', false); $('.onglet--sommaire').focus({ preventScroll: true });
  },
  reglages: () => poserQuery('reglages', true),
  filtres: () => poserQuery('filtres', Feuille.actuelle !== 'filtres'),
  'fermer-feuille': () => poserQuery(Feuille.actuelle === 'reglages' ? 'reglages' : 'filtres', false),
  prec: () => Classeur.tourner(state.page - 1),
  suiv: () => Classeur.tourner(state.page + 1),
  prochaine() {
    const pr = prochaineManquante(); if (!pr) return;
    poserQuery('reglages', false);
    setTimeout(function () { Classeur.tourner(pr.page); billet('Page ' + pr.page + ' : il manque ' + (pr.carte.qty ? '« ' + KB.objectifs.manque(pr.carte).join(' », « ') + ' » au' : 'le') + ' n° ' + pr.carte.index + ', ' + pr.carte.name + '.'); }, reduit() ? 0 : 200);
  },
  sens() {
    state.sens = state.sens === 'asc' ? 'desc' : 'asc'; majGrille();
  },
  'tout-decoller'() {
    state.vue = 'toutes'; state.tri = 'numero'; state.sens = 'asc'; state.fav = null; majGrille();
  },
  effacer() {
    state.q = ''; const ch = $('#champRecherche'); ch.value = ''; majGrille(); ch.focus();
  },
  'plus1'() {
    const c = byIndex.get(+vueCle.split('/')[1]);
    KB.ajouterExemplaire(c);
    if (!c.qty) c.firstAt = TODAY;
    c.qty++; c.lastAt = TODAY; c.seq = prochaineSeq();
    rafraichir(); billet('Un exemplaire de plus : ' + c.name + ' ×' + c.qty + '.');
  },
  favori() {
    if (FAV1) basculerListe(FAV1.id); else billet('Créez d’abord une liste de favoris dans la version complète.');
  },
  loupe() {
    const cc = byIndex.get(+vueCle.split('/')[1]), lv = $('#loupeVue');
    lv.innerHTML = '<img src="' + src(cc) + '" alt="' + esc(cc.name) + ', en grand"><button class="fermer" type="button" data-action="fermer-loupe" aria-label="Fermer la vue en grand">' + ico('fermer') + '</button>';
    lv.hidden = false; lv.querySelector('.fermer').focus();
  },
  'fermer-loupe': () => $('#loupeVue').hidden = true,
  'fermer-ajout': () => Ajout.quitter(),
  valider: () => Ajout.valider(),
  main(el) {
    const g = document.documentElement.dataset.main === 'gauche' ? 'droite' : 'gauche';
    document.documentElement.dataset.main = g;
    try { localStorage.setItem('kibotos-craft-main', g); } catch (err) { /* sans mémoire */ }
    el.setAttribute('aria-checked', String(g === 'gauche'));
    billet(g === 'gauche' ? 'Les onglets passent à gauche, sous le pouce gauche.' : 'Les onglets reviennent à droite.');
  },
};

document.addEventListener('click', function (e) {
  const el = e.target.closest('[data-action], [data-vue], [data-tri], [data-fav], [data-page], [data-ajoute], [data-plus], [data-moins], [data-liste], [data-secondaire], [data-vue-lien], [data-biblio-filtre], [data-biblio-tri], [data-biblio-chercher], .onglet[data-sec]');
  if (!el) return;
  if (el.matches('.onglet[data-sec]')) { el.classList.add('tire'); setTimeout(function () { el.classList.remove('tire'); }, 320); return; }
  if (el.dataset.vueLien) { state.vue = el.dataset.vueLien; state.fav = null; state.q = ''; return; }
  if (el.dataset.vue) {
    state.vue = el.dataset.vue; majGrille();
    const tag = $('.etiq-ficelle[data-vue="' + state.vue + '"]'); if (tag && !reduit()) tag.classList.add('balance');
    return;
  }
  if (el.dataset.tri) { if (state.tri !== el.dataset.tri) { state.tri = el.dataset.tri; state.sens = TRIS.filter(function (x) { return x[0] === state.tri; })[0][2]; } majGrille(); return; }
  if (el.dataset.fav) { state.fav = state.fav === el.dataset.fav ? null : el.dataset.fav; majGrille(); return; }
  if (el.dataset.page) { const p = +el.dataset.page; poserQuery('reglages', false); setTimeout(function () { Classeur.tourner(p); }, reduit() ? 0 : 200); return; }
  if (el.dataset.ajoute) { Ajout.ajouter(+el.dataset.ajoute); return; }
  if (el.dataset.plus) { Ajout.regler(+el.dataset.plus, 1); return; }
  if (el.dataset.moins) { Ajout.regler(+el.dataset.moins, -1); return; }
  if (el.dataset.liste) { basculerListe(el.dataset.liste); return; }
  if (el.dataset.secondaire) { secondaire(el.dataset.secondaire); return; }
  if (el.dataset.biblioFiltre) { Etagere.regler({ filtre: el.dataset.biblioFiltre }); return; }
  if (el.hasAttribute('data-biblio-tri')) { Etagere.trier(); return; }
  if (el.hasAttribute('data-biblio-chercher')) { Etagere.chercher(el.getAttribute('aria-expanded') !== 'true'); return; }
  GESTES[el.dataset.action]?.(el, e);
});
function basculerListe(id) {
  const c = byIndex.get(+vueCle.split('/')[1]), i = c.favorites.indexOf(id);
  const f = K.favorites.filter(function (x) { return x.id === id; })[0];
  if (!KB.peutFavori(c)) return;
  KB.favori(c, id, i < 0);
  if (i >= 0) c.favorites.splice(i, 1); else c.favorites.push(id);
  rafraichir();
  billet((i >= 0 ? 'Retirée de « ' : 'Épinglée dans « ') + f.name + ' ».');
}
function secondaire(cle) { KB.aller(cle); }
$('#loupeVue').addEventListener('click', function (e) { if (e.target === e.currentTarget) e.currentTarget.hidden = true; });

document.addEventListener('input', function (e) {
  if (e.target.id === 'champRecherche') { state.q = e.target.value; majGrille(); }
  if (e.target.id === 'champAjout') Ajout.majSugg();
  if (e.target.id === 'champEtagere') Etagere.regler({ q: e.target.value });
});
document.addEventListener('change', function (e) {
  const r = e.target.dataset && e.target.dataset.reglage;
  if (!r) return;
  state[r] = e.target.checked;
  const E = Classeur.els();
  if (E) { E.dessus.innerHTML = Classeur.page(state.page); Classeur.frapper(); }
});
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') {
    if (!$('#loupeVue').hidden) { $('#loupeVue').hidden = true; return; }
    if (Ajout.ouvert) { Ajout.quitter(); return; }
    if (Sommaire.ouvert) { poserQuery('menu', false); return; }
    if (Feuille.actuelle) { poserQuery(Feuille.actuelle, false); return; }
  }
  if (e.target.id === 'champEtagere' && e.key === 'Escape') { Etagere.chercher(false); return; }
  if (e.target.id === 'champAjout' && e.key === 'Enter') {
    e.preventDefault();
    const b = $('#suggestions .sugg'); if (b) Ajout.ajouter(+b.dataset.ajoute);
    return;
  }
  const champ = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  if (vueNom === 'classeur' && !champ && !Sommaire.ouvert && !Ajout.ouvert && !e.altKey && !e.ctrlKey && !e.metaKey) {
    if (e.key === 'ArrowRight') { e.preventDefault(); Classeur.tourner(state.page + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); Classeur.tourner(state.page - 1); }
  }
});
