/** Les photos prises, une scène du thème cache la caméra : on peut relâcher. */
import { KB, RIDEAU_MAX, RIDEAU_MIN, RIDEAU_RIEN, RIDEAU_TROUVEE } from './reglages.js';
import { etat, signaler } from './etat.js';

/* Le rideau : les photos sont prises, on peut relâcher.
 * Chaque thème le dessine dans themes/<id>/analyse.js, chargé à l'ouverture du viseur :
 *
 *   window.KBAnalyse = {
 *     style: '…',   // CSS, seul dans son Shadow DOM : aucun style du thème n'y entre, aucun n'en sort
 *     html: '…',    // le décor, avec [data-mot="relachez"] et [data-mot="analyse"], que le lecteur remplit
 *     phase: function (racine, phase) {}   // facultatif : un décor animé par du code
 *   };
 *
 * :host occupe tout l'écran, opaque. Il porte data-phase :
 *   « analyse »  les images se lisent (0,7 s au moins) : le décor montre que ça travaille ;
 *   « trouvee »  la carte arrive en grand par-dessus : en 0,28 s le milieu se vide, plus rien ne tourne ;
 *   « rien »     illisible, ou d'une autre série : le décor dit non, puis la caméra revient.
 * et --lu, de 0 à 1 : la part des images déjà lues. Les variables --lecteur-* du thème y valent.
 * Les mots sont les mêmes dans les sept thèmes : pendant un geste, on ne déchiffre pas. */
const MOTS_RIDEAU = { relachez: 'C’est bon, relâchez', analyse: 'Analyse de la carte…' };
export const DECOR = {
  style: ':host{display:grid;place-content:center;justify-items:center;gap:26px;background:var(--f);color:var(--e);text-align:center}' +
    '.carte{position:relative;width:min(44vw,190px);aspect-ratio:63/88;border-radius:12px;border:3px solid var(--a);overflow:hidden;transition:opacity .25s,transform .3s}' +
    '.carte i{position:absolute;inset:0;background:linear-gradient(180deg,transparent 40%,var(--a));border-bottom:3px solid var(--a);animation:lit 1.1s ease-in-out infinite alternate}' +
    '@keyframes lit{from{transform:translateY(-90%)}}' +
    'p{margin:0}strong{display:block;font-size:24px;font-weight:var(--lecteur-graisse,800)}span{display:block;margin-top:6px;font-size:15px;opacity:.85}' +
    ':host([data-phase="trouvee"]) .carte,:host([data-phase="trouvee"]) p{opacity:0;transform:scale(1.2)}' +
    ':host([data-phase="trouvee"]) i,:host([data-phase="rien"]) i{animation:none}' +
    '@media (prefers-reduced-motion:reduce){.carte i{animation:none}}',
  html: '<div class="carte"><i></i></div><p><strong data-mot="relachez"></strong><span data-mot="analyse"></span></p>'
};
let decorTheme = null;
/** Le décor du thème, une fois pour toutes ; sans fichier, ou s'il est cassé, celui du noyau. */
export function chargerDecor() {
  if (!decorTheme) {
    decorTheme = new Promise(function (ok) {
      if (window.KBAnalyse) { ok(window.KBAnalyse); return; }
      const s = document.createElement('script');
      s.src = 'analyse.js';
      s.onload = s.onerror = function () { ok(window.KBAnalyse || DECOR); };
      document.head.appendChild(s);
    });
  }
  return decorTheme;
}
export function poserDecor(e, decor) {
  const racine = e.ui.decor.shadowRoot || e.ui.decor.attachShadow({ mode: 'open' });
  e.decor = decor;
  racine.innerHTML = '<style>*{box-sizing:border-box}' + decor.style + '</style>' + decor.html;
  Object.keys(MOTS_RIDEAU).forEach(function (m) {
    [].forEach.call(racine.querySelectorAll('[data-mot="' + m + '"]'), function (x) { x.textContent = MOTS_RIDEAU[m]; });
  });
}
export function phaseRideau(e, phase) {
  e.ui.viseur.setAttribute('data-rideau', phase);
  e.ui.decor.setAttribute('data-phase', phase);
  if (e.decor && e.decor.phase) { try { e.decor.phase(e.ui.decor.shadowRoot, phase); } catch (x) { signaler('erreur', { erreur: 'décor : ' + x.message }); } }
}
/** Les photos sont prises : un déclic, une petite vibration, et le décor du thème cache la caméra. */
export function baisserRideau(e) {
  if (e.rideau) return;
  e.rideau = Date.now();
  e.ui.rideau.classList.remove('leve');
  e.ui.rideau.hidden = false;
  avancerRideau(e, 0);
  phaseRideau(e, 'analyse');
  e.ui.dit.textContent = MOTS_RIDEAU.relachez + '. ' + MOTS_RIDEAU.analyse;
  KB.effet('prise');
  clearTimeout(e.minuteurRideau);
  e.minuteurRideau = setTimeout(function () { signaler('erreur', { erreur: 'aucune réponse du moteur' }); e.seance.sansReponse(e); }, RIDEAU_MAX);
}
export function avancerRideau(e, part) { if (e.rideau) e.ui.decor.style.setProperty('--lu', Math.min(1, part).toFixed(2)); }
/**
 * La lecture est finie. Trouvée : la carte s'affiche sur le décor, qui reste jusqu'à la réponse.
 * Rien : le décor le dit, puis la caméra revient avec sa consigne. Sans rideau, tout de suite.
 */
export function finirRideau(e, trouvee, suite) {
  if (!e.rideau) { suite(); return; }
  clearTimeout(e.minuteurRideau);
  e.minuteurRideau = setTimeout(function () {
    if (etat !== e) return;
    avancerRideau(e, 1);
    phaseRideau(e, trouvee ? 'trouvee' : 'rien');
    e.minuteurRideau = setTimeout(function () {
      if (etat !== e) return;
      if (!trouvee) leverRideau(e);
      suite();
    }, trouvee ? RIDEAU_TROUVEE : RIDEAU_RIEN);
  }, Math.max(0, RIDEAU_MIN - (Date.now() - e.rideau)));
}
export function leverRideau(e) {
  clearTimeout(e.minuteurRideau);
  if (!e.rideau) return;
  e.rideau = null;
  e.ui.dit.textContent = '';
  e.ui.viseur.removeAttribute('data-rideau');
  e.ui.rideau.classList.add('leve');
  e.minuteurRideau = setTimeout(function () {
    e.ui.rideau.hidden = true;
    // Rien ne tourne derrière la caméra : le décor revient à neuf la prochaine fois.
    if (e.decor) poserDecor(e, e.decor);
  }, 280);
}
