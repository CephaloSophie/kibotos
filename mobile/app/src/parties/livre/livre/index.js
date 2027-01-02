/* Kibôtos mobile — le grand classeur : le vrai, ouvert devant soi.
   Téléphone couché, deux pages ; debout, une page. Un seul moteur pour les sept thèmes, un habillage
   par thème (themes/<id>/livre.css) ; ses autres pièces : pose.js (l'orientation), tourner.js (la
   feuille), carte.js (une carte en main), volets.js (trouver, plan des pages), ranger.js. Il vit dans
   son propre Shadow DOM, sous les feuilles du noyau. */
import { direBandes, htmlBandes, mesurerBandes } from './bandes.js';
import { ico } from './icones.js';
import { elCarton, elEnvers, elPage, enTrop, titre } from './pages.js';

const KB = window.KB, C = KB.classeur, R = window.KBRegles, esc = KB.esc;

const FILTRES = [{ cle: 'tout', nom: 'Tout' }, { cle: 'manquantes', nom: 'Manque' }, { cle: 'doubles', nom: 'En trop' }];

let hote = null, ombre = null, racine = null, moteur = null, ici = null, seul = false, filtre = 'tout';
const $ = function (q) { return racine.querySelector(q); };

function deux() { return racine.dataset.pages === '2'; }
function vueDe(p) {
  if (!deux()) return { d: p };
  const t = C.tome(p), gauche = t.page % 2 ? p - 1 : p;
  return { g: gauche < t.premiere ? null : gauche, d: gauche + 1 > t.derniere ? null : gauche + 1, tome: t };
}
function pagesDe(v) { return [v.g, v.d].filter(Boolean); }
function voisine(v, sens) {
  const ps = pagesDe(v), p = sens > 0 ? ps[ps.length - 1] + 1 : ps[0] - 1;
  return p < 1 || p > C.pages() ? null : vueDe(p);
}

/** La carte qu'on est en train de ranger. */
function enMain(poche) { return racine.dataset.ranger !== undefined && window.KBLivreRanger.tient(poche); }
function elCote(v, cote) {
  const p = v[cote];
  return p ? elPage(p, deux() ? cote : 'seule', { filtre: filtre, tenue: enMain }) : deux() ? elCarton(v, cote) : KB.el('<span></span>');
}
function remplir(cote, el) { const z = $('.cote--' + cote); z.replaceChildren(el); }
function dessiner() {
  if (deux()) remplir('g', elCote(ici, 'g')); else $('.cote--g').replaceChildren();
  remplir('d', elCote(ici, 'd'));
  dire();
  precharger();
}

/** Les images des pages voisines sont prêtes avant que la feuille se lève. */
function precharger() {
  [1, -1].forEach(function (sens) {
    const v = voisine(ici, sens);
    if (v) pagesDe(v).forEach(function (p) { C.cartes(p).forEach(function (c) { if (c.qty > 0) new Image().src = c.image; }); });
  });
}

function dire() {
  const ps = pagesDe(ici), t = C.tome(ps[0]), dernier = C.tome(ps[ps.length - 1]).page, n = t.derniere - t.premiere + 1;
  $('.rep__pages').textContent = ps.length > 1 ? t.page + ' – ' + dernier : t.page;
  $('.rep__sur').textContent = 'sur ' + n;
  direBandes(racine, ps);
  $('.rep__tome').textContent = C.tomes() > 1 ? 'Tome ' + t.tome : '';
  const reste = ps.reduce(function (x, p) { return x + C.cartes(p).filter(filtre === 'doubles' ? enTrop : KB.objectifs.aTrouver).length; }, 0);
  $('.rep__reste').textContent = filtre === 'doubles' ? reste + ' en trop' : reste ? reste + ' à trouver' : 'complète';
  $('[data-act="prec"]').disabled = !voisine(ici, -1);
  $('[data-act="suiv"]').disabled = !voisine(ici, 1);
  const f = FILTRES.find(function (x) { return x.cle === filtre; }), bf = $('[data-act="filtre"]');
  bf.innerHTML = ico(f.cle) + '<span>' + f.nom + '</span>';
  bf.setAttribute('aria-label', 'Cartes montrées : ' + { tout: 'toutes', manquantes: 'celles qui manquent', doubles: 'celles en trop' }[filtre] + '. Changer');
  bf.classList.toggle('bt--actif', filtre !== 'tout');
  const saut = $('[data-act="saut"]');
  saut.setAttribute('aria-label', filtre === 'doubles' ? 'Aller à la prochaine page qui a des cartes en trop' : 'Aller à la prochaine page qui a une carte à trouver');
  saut.lastChild.textContent = filtre === 'doubles' ? 'En trop' : 'À trouver';
  saut.disabled = !prochaine();
  const tourne = $('[data-act="pose"]');
  tourne.setAttribute('aria-label', KB.pose.couche() ? 'Une page, téléphone debout' : 'Deux pages, téléphone couché');
  tourne.innerHTML = ico(KB.pose.couche() ? 'redresser' : 'coucher');
  tourne.classList.toggle('bt--invite', KB.pose.invite());
  const hash = '#/classeur/' + ps[0];
  // L'adresse suit la page sans que le thème, dessous, se redessine à chaque feuille.
  if (/^#\/classeur(\/|$|\?)/.test(location.hash) && location.hash !== hash) history.replaceState(history.state, '', hash);
}
function prochaine() {
  const ps = pagesDe(ici), n = C.pages(), dernier = ps[ps.length - 1];
  for (let k = 1; k <= n; k += 1) {
    const p = (dernier - 1 + k) % n + 1;
    if (ps.indexOf(p) < 0 && C.cartes(p).some(filtre === 'doubles' ? enTrop : KB.objectifs.aTrouver)) return p;
  }
  return null;
}

function avance(sens) {
  const v = voisine(ici, sens);
  if (!v) return null;
  const avant = ici;
  let faces;
  if (!deux()) faces = { recto: elCote(sens > 0 ? avant : v, 'd'), verso: elEnvers() };
  else faces = sens > 0 ? { recto: elCote(avant, 'd'), verso: elCote(v, 'g') } : { recto: elCote(v, 'd'), verso: elCote(avant, 'g') };
  // Dessous : ce que la feuille découvre. L'autre côté ne bouge pas tant qu'elle n'est pas retombée.
  if (!deux()) remplir('d', elCote(sens > 0 ? v : avant, 'd'));
  else if (sens > 0) remplir('d', elCote(v, 'd'));
  else remplir('g', elCote(v, 'g'));
  KB.effet('page');
  prochaineVue = v;
  return faces;
}
let prochaineVue = null, apres = null;
function fini(sens) {
  if (sens) ici = prochaineVue;
  prochaineVue = null;
  dessiner();
  if (apres) { const f = apres; apres = null; f(); }
}

/** Aller à une page : quelques feuilles qui passent, comme on feuillette, jamais une attente. */
function allerA(p, puis) {
  const cible = vueDe(Math.max(1, Math.min(C.pages(), p)));
  moteur.vueEntiere();
  if (cible.g === ici.g && cible.d === ici.d) { if (puis) puis(); return; }
  const sens = pagesDe(cible)[0] > pagesDe(ici)[0] ? 1 : -1;
  let v = ici, pas = 0;
  while (v && !(v.g === cible.g && v.d === cible.d) && pas < 60) { v = voisine(v, sens); pas += 1; }
  const montrees = Math.min(pas, 4);
  (function suite(reste) {
    if (reste === 1) { ici = voisine(cible, -sens) || ici; apres = puis; moteur.tourner(sens); return; }
    apres = function () { suite(reste - 1); };
    moteur.tourner(sens, 150);
  })(Math.max(1, montrees));
}

/** Une pochette qu'on cherche : sa page, puis elle s'allume. */
function montrer(poche) {
  const b = C.reglages();
  if (filtre !== 'tout') { filtre = 'tout'; dessiner(); }
  allerA(Math.floor(poche / (b.rows * b.cols)) + 1, function () {
    const el = $('[data-poche="' + poche + '"]');
    if (el) { el.classList.add('po--trouvee'); setTimeout(function () { el.classList.remove('po--trouvee'); }, 2400); }
    KB.vibrer(18);
  });
}

function nombre(v) { return parseFloat(getComputedStyle(racine).getPropertyValue(v)) || 0; }

function mesurer() {
  if (!racine) return;
  const tourne = KB.pose.aTourner(), L = tourne ? window.innerHeight : window.innerWidth, H = tourne ? window.innerWidth : window.innerHeight;
  const pages = KB.pose.couche() ? 2 : 1;
  KB.tourner(tourne, L, H);
  ['width', 'height', 'transform'].forEach(function (k) { racine.style.removeProperty(k); });
  if (tourne) {
    racine.style.width = L + 'px';
    racine.style.height = H + 'px';
    racine.style.transform = KB.pose.tourne(L, H);
  }
  racine.dataset.pose = L > H ? 'couche' : 'debout';
  KB.barres(L <= H);
  if (racine.dataset.pages !== String(pages)) { racine.dataset.pages = pages; if (ici) ici = vueDe(pagesDe(ici)[0]); }
  const scene = $('.scene'), b = C.reglages();
  const marge = nombre('--marge'), jeu = nombre('--jeu'), bord = nombre('--bord-couv'), reliure = pages === 2 ? nombre('--reliure') : 0;
  const l = (scene.clientWidth - 12 - 2 * bord - reliure) / pages - 2 * marge - (b.cols - 1) * jeu;
  const pied = pages === 2 ? marge : nombre('--pied'), bords = 2 * bord + marge + pied + (b.rows - 1) * jeu;
  const h = scene.clientHeight - 12 - bords;
  const cw = Math.max(16, Math.min(l / b.cols, h / b.rows * 63 / 88));
  racine.style.setProperty('--cw', cw.toFixed(2) + 'px');
  racine.toggleAttribute('data-serre', cw < 74);
  racine.toggleAttribute('data-petit', cw < 100);
  racine.style.setProperty('--cols', b.cols);
  mesurerBandes(racine, pages === 2 ? 0 : (scene.clientHeight - bords - cw * 88 / 63 * b.rows) / 2);
}
function remesurer() {
  if (!racine) return;
  // Ouvert par le téléphone couché, le grand classeur se range quand on le redresse.
  if (seul && !KB.pose.couche()) { fermer(); return; }
  moteur.conclure();
  mesurer();
  moteur.vueEntiere();
  dessiner();
}

function monter() {
  hote = document.createElement('div');
  hote.id = 'kb-livre';
  hote.style.cssText = 'position:fixed;inset:0;z-index:2147482000';
  ombre = hote.attachShadow({ mode: 'open' });
  ombre.innerHTML = '<link rel="stylesheet" href="' + KB.racine + 'kb/livre/livre.css"><link rel="stylesheet" href="' + KB.racine + 'themes/' + KB.themeCourant() + '/livre.css"><style>' + C.style + '</style>';
  const b = C.reglages(), K = window.KIBOTOS, m = K.mesClasseurs.find(function (c) { return c.id === K.series[0].id && c.niveau === (K.niveau || 1); });
  const bt = function (act, icone, nom, aide) { return '<button type="button" class="bt bt--' + act + '" data-act="' + act + '"' + (aide ? ' aria-label="' + aide + '"' : '') + '>' + ico(icone) + (nom ? '<span>' + nom + '</span>' : '') + '</button>'; };
  racine = KB.el('<div class="livre livre--' + KB.themeCourant() + '" lang="fr" role="dialog" aria-modal="true" aria-label="Le classeur ' + esc(titre()) + '">' +
    '<div class="decor" aria-hidden="true"></div>' +
    htmlBandes() +
    '<div class="scene"><div class="album" data-reliure="' + (b.binding || 'auto') + '"><div class="cote cote--g"></div><div class="reliure" aria-hidden="true">' + '<i></i>'.repeat(b.rows > 3 ? 4 : 3) + '</div><div class="cote cote--d"></div></div></div>' +
    '<div class="rail rail--a">' + bt('fermer', 'fermer', '', 'Fermer le grand classeur') + bt('filtre', 'tout', 'Tout') + bt('prec', 'prec', '', 'Page précédente') + bt('trouver', 'loupe', 'Trouver') + bt('plan', 'plan', 'Pages') + '</div>' +
    '<div class="rail rail--b">' + bt('pose', 'coucher', '', 'Deux pages, téléphone couché') +
      '<p class="rep" aria-live="polite"><span class="rep__tome"></span><b class="rep__pages"></b><span class="rep__sur"></span><span class="rep__reste"></span></p>' +
      bt('suiv', 'suiv', '', 'Page suivante') + bt('saut', 'allerManque', 'Suivante') + bt('plus', 'reglages', 'Régler') + '</div>' +
    '<div class="avant" hidden></div></div>');
  if (m) racine.style.setProperty('--couverture', m.fond);
  if (m) racine.style.setProperty('--couverture-encre', m.couverture.ink);
  if (b.pageColor) {
    racine.style.setProperty('--page', b.pageColor);
    racine.style.setProperty('--page-encre', R.inkOn(b.pageColor));
    racine.dataset.teinte = R.inkOn(b.pageColor) === '#ffffff' ? 'sombre' : 'claire';
  }
  ombre.appendChild(racine);
  moteur = window.KBLivreTourner($('.scene'), $('.album'), {
    avance: avance, fini: fini, deux: deux,
    point: KB.pose.point,
    duree: function () { return nombre('--duree') || 520; },
    pas: function () { return nombre('--pas'); },
    presse: function () { return racine.dataset.ranger !== undefined; },
    toucher: toucher,
    appui: function (el, p) { window.KBLivreRanger.prendre(Number(el.dataset.poche), p); },
    porter: function (p, e) { window.KBLivreRanger.porter(p, e); },
    deposer: function (e, bouge) { window.KBLivreRanger.deposer(e, bouge); },
    vide: function () { racine.toggleAttribute('data-nu'); }
  });
  racine.addEventListener('click', function (e) { const b2 = e.target.closest('[data-act]'); if (b2) agir(b2.dataset.act, b2); });
  // Au clavier et au lecteur d'écran, une pochette s'ouvre comme au doigt.
  $('.scene').addEventListener('click', function (e) { if (e.detail === 0) { const po = e.target.closest('[data-poche]'); if (po) toucher(po); } });
}

function toucher(el) {
  const poche = Number(el.dataset.poche);
  if (racine.dataset.ranger !== undefined) window.KBLivreRanger.toucher(poche);
  else if (el.dataset.carte) window.KBLivreCarte.ouvrir(poche, el);
}

function agir(act, el) {
  if (act === 'fermer') fermer();
  else if (act === 'prec') moteur.tourner(-1);
  else if (act === 'suiv') moteur.tourner(1);
  else if (act === 'pose') { seul = false; KB.pose.basculer(); retenir(); }
  else if (act === 'saut') { const p = prochaine(); if (p) allerA(p); }
  else if (act === 'filtre') filtrer(FILTRES[(FILTRES.findIndex(function (f) { return f.cle === filtre; }) + 1) % FILTRES.length].cle);
  else if (act === 'trouver') window.KBLivreVolets.trouver();
  else if (act === 'plan') window.KBLivreVolets.plan();
  else if (act === 'plus') window.KBLivreVolets.plus();
  else if (act.indexOf('ranger-') === 0) window.KBLivreRanger.agir(act.slice(7), el);
  else if (act.indexOf('carte-') === 0) window.KBLivreCarte.agir(act.slice(6), el);
  else if (act.indexOf('volet-') === 0) window.KBLivreVolets.agir(act.slice(6), el);
}

function filtrer(f) {
  filtre = f;
  KB.vibrer(8);
  dessiner();
}

function clavier(e) {
  if (!racine || e.target.closest && e.target.closest('input')) return;
  if (document.querySelector('#kb-systeme') && KB.feuilleOuverte()) return;
  const carte = window.KBLivreCarte.ouverte();
  if (e.key === 'Escape') { e.preventDefault(); retour(); }
  else if (e.key === 'ArrowRight') { if (carte) window.KBLivreCarte.voisine(1); else moteur.tourner(1); }
  else if (e.key === 'ArrowLeft') { if (carte) window.KBLivreCarte.voisine(-1); else moteur.tourner(-1); }
  else return;
  e.stopPropagation();
}

function ouvrir(options) {
  if (racine) return;
  options = options || {};
  seul = !!options.seul;
  filtre = 'tout';
  monter();
  document.documentElement.appendChild(hote);
  KB.pose.suivre(true);
  KB.pose.commencer(options.pose);
  retenir();
  mesurer();
  const m = location.hash.match(/^#\/classeur\/(\d+)/);
  ici = vueDe(Math.max(1, Math.min(C.pages(), options.page || (m ? Number(m[1]) : 1))));
  dessiner();
  // Les feuilles de style du Shadow DOM arrivent juste après : les mesures en dépendent.
  const liens = [].slice.call(ombre.querySelectorAll('link'));
  let restent = liens.length;
  liens.forEach(function (l) { l.onload = l.onerror = function () { restent -= 1; if (!restent && racine) { remesurerApresStyle(); racine.classList.add('livre--pret'); if (options.ranger) window.KBLivreRanger.commencer(); } }; });
  document.addEventListener('keydown', clavier, true);
  hote.tabIndex = -1;
  hote.focus({ preventScroll: true });
}
function remesurerApresStyle() { mesurer(); dessiner(); }

/** Un échange, un réglage enregistré rechargent la page : le grand classeur se rouvre comme il était. */
function retenir() { try { sessionStorage.setItem('kb.livre', JSON.stringify({ seul: seul, pose: KB.pose.couche() ? 'couche' : 'debout' })); } catch (e) { /* mode privé */ } }

function fermer() {
  if (!racine) return false;
  try { sessionStorage.removeItem('kb.livre'); } catch (e) { /* mode privé */ }
  KB.pose.ferme();
  const p = pagesDe(ici)[0];
  document.removeEventListener('keydown', clavier, true);
  moteur.conclure();
  KB.pose.suivre(false);
  KB.tourner(0);
  KB.barres(true);
  hote.remove();
  hote = ombre = racine = moteur = null;
  // Le thème, dessous, reprend à la même page, avec ce qui a changé entre-temps.
  if (/^#\/classeur(\/|$|\?)/.test(location.hash)) history.replaceState(history.state, '', '#/classeur/' + p);
  KB.redessinerTheme('livre', p);
  return true;
}

/** Le bouton retour : d'abord ce qui est ouvert par-dessus, puis le classeur. */
function retour() {
  if (!racine) return false;
  if (window.KBLivreCarte.fermer() || window.KBLivreVolets.fermer() || window.KBLivreRanger.finir()) return true;
  if (moteur.agrandie()) { moteur.vueEntiere(); return true; }
  return fermer();
}

KB.pose.quandChange(function () { if (racine) remesurer(); });

window.KBLivre = {
  ouvrir: ouvrir,
  fermer: fermer,
  retour: retour,
  ouvert: function () { return !!racine; },
  // Pour ses autres pièces.
  racine: function () { return racine; },
  avant: function () { return $('.avant'); },
  icone: ico,
  dessiner: dessiner,
  allerA: allerA,
  montrer: montrer,
  pages: function () { return pagesDe(ici); },
  enTrop: enTrop,
  filtrer: filtrer,
  filtre: function () { return filtre; },
  sous: function (e) { const n = ombre.elementFromPoint(e.clientX, e.clientY); return n && n.closest ? n.closest('[data-poche]') : null; },
  tourner: function (sens) { return moteur.tourner(sens); },
  /** Suivre une carte en main : le classeur, derrière, est déjà à sa page. */
  suivre: function (p) { if (pagesDe(ici).indexOf(p) < 0) { ici = vueDe(p); dessiner(); } }
};
