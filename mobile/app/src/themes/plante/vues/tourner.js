/** La planche qui se soulève et se tourne. */
import { $, creer, reduit } from '../outils.js';
import { etat, nbPages } from '../donnees.js';
import { arrivee, majNav, planche } from './planche.js';

/* Tourner la page : la feuille du dessus se soulève par son coin et part sur la gauche ;
   revenir en arrière la repose par-dessus. */
const LEVE = 'translate(-3%, -2.6%) rotate(-2.6deg) scale(1.025)';
export const HORS = 'translate(-128%, 4%) rotate(-11deg) scale(1.02)';
const ADOUCI = 'cubic-bezier(.45,.05,.25,1)';
let enCours = null;

export function couper() {
  if (!enCours) return;
  const e = enCours; enCours = null;
  e.anims.forEach(function (x) { x.cancel(); });
  e.nettoyer();
}

export function preparer(cible) {
  const pile = $('#pile');
  const ancienne = $('.planche.courante', pile);
  const sens = cible > etat.page ? 1 : -1;
  const nouvelle = creer(planche(cible));
  nouvelle.classList.remove('courante');
  if (sens > 0) { nouvelle.classList.add('dessous'); pile.insertBefore(nouvelle, ancienne); }
  else { nouvelle.classList.add('dessus'); nouvelle.style.transform = HORS; pile.appendChild(nouvelle); }
  return { pile: pile, ancienne: ancienne, nouvelle: nouvelle, sens: sens, cible: cible };
}

export function jouer(t, depart) {
  etat.page = t.cible;
  history.replaceState(null, '', '#/classeur/' + t.cible);
  KB.effet('page');
  etat.precedente = '#/classeur/' + t.cible;
  majNav();
  function fin() {
    t.ancienne.remove();
    t.nouvelle.getAnimations().forEach(function (x) { x.cancel(); });
    t.nouvelle.classList.remove('dessous', 'dessus', 'levee');
    t.nouvelle.style.transform = '';
    t.nouvelle.classList.add('courante');
    const cc = $('.cachet', t.nouvelle);
    if (!cc || !cc.classList.contains('eclot')) arrivee(t.nouvelle);
  }
  if (reduit()) { fin(); return; }
  const mobile = t.sens > 0 ? t.ancienne : t.nouvelle;
  const autre = t.sens > 0 ? t.nouvelle : t.ancienne;
  mobile.classList.add('levee');
  mobile.style.transform = '';
  const frames = t.sens > 0
    ? (depart ? [{ transform: depart }, { transform: HORS }] : [{ transform: 'none' }, { transform: LEVE, offset: 0.28 }, { transform: HORS }])
    : (depart ? [{ transform: depart }, { transform: 'none' }] : [{ transform: HORS }, { transform: LEVE, offset: 0.72 }, { transform: 'none' }]);
  const duree = depart ? 380 : 660;
  const a = mobile.animate(frames, { duration: duree, easing: ADOUCI, fill: 'forwards' });
  const b = autre.animate(t.sens > 0
    ? [{ transform: 'scale(.975) translateY(5px)', filter: 'brightness(.93)' }, { transform: 'none', filter: 'none' }]
    : [{ filter: 'none' }, { filter: 'brightness(.93)' }], { duration: duree, easing: 'ease-out', fill: 'forwards' });
  const c = $('.reflet', mobile).animate([{ opacity: 0 }, { opacity: 0.95, offset: 0.3 }, { opacity: 0.25 }], { duration: duree, easing: 'ease-out' });
  const eclosion = setTimeout(function () { if (t.sens > 0) arrivee(t.nouvelle); }, duree * 0.4);
  const moi = { anims: [a, b, c], nettoyer: function () { clearTimeout(eclosion); fin(); } };
  enCours = moi;
  a.onfinish = function () { if (enCours === moi) { enCours = null; clearTimeout(eclosion); fin(); } };
}

export function allerA(cible) {
  if (!$('#pile') || cible === etat.page) return;
  if (cible < 1 || cible > nbPages()) { buter(cible < etat.page ? -1 : 1); return; }
  couper();
  jouer(preparer(cible));
}
export function tourner(sens) { allerA(etat.page + sens); }

function buter(sens) {
  const pl = $('#pile .planche.courante');
  if (!pl || reduit()) return;
  pl.animate([{ transform: 'none' }, { transform: 'translateX(' + (-sens * 14) + 'px) rotate(' + (-sens * .8) + 'deg)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
}
