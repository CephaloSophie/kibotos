/** Les barres du système suivent la couleur peinte en haut de l'écran. */
import { natif, themeCourant, themeInfo } from './config.js';
import { couche, hote } from './systeme.js';
import { livre } from './espaces.js';

/** Les barres du système s'effacent devant un classeur couché. */
export function barres(visibles) {
  if (!Barres || !Barres.show) return;
  Barres[visibles ? 'show' : 'hide']({}).catch(function () {});
  ajusterBarres(livre.ouvert() ? 'DARK' : undefined);
}
/** Les feuilles du noyau suivent le grand classeur quand il s'est tourné sans l'écran. */
export function tournerSysteme(angle, L, H) {
  couche();
  hote.style.cssText = angle ? 'position:fixed;left:0;top:0;z-index:2147483000;transform-origin:0 0;width:' + L + 'px;height:' + H + 'px;transform:' + window.KB.pose.tourne(L, H) + ';pointer-events:none' : '';
}

/* Barres du système (application native).
   Les sept thèmes vont du papier clair à l'écran noir, et mer change de fond
   avec la profondeur : on lit la couleur peinte en haut de l'écran et l'on
   choisit des icônes claires ou sombres en conséquence. */
const Barres = natif && window.Capacitor.Plugins && window.Capacitor.Plugins.SystemBars;
function rgbDe(c) {
  const m = c && c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/);
  if (!m || (m[4] !== undefined && Number(m[4]) < 0.5)) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}
// Un fond en dégradé (le grand large de mer) : sa première couleur opaque.
function couleurDuDegrade(image) {
  if (!image || image.indexOf('gradient(') < 0) return null;
  const couleurs = image.match(/rgba?\([^)]*\)/g) || [];
  for (let i = 0; i < couleurs.length; i++) {
    const rgb = rgbDe(couleurs[i]);
    if (rgb) return rgb;
  }
  return null;
}
function fondEnHaut() {
  const pile = document.elementsFromPoint(Math.round(window.innerWidth / 2), 2);
  for (let i = 0; i < pile.length; i++) {
    if (pile[i] === hote) continue;
    const st = getComputedStyle(pile[i]);
    const rgb = rgbDe(st.backgroundColor) || couleurDuDegrade(st.backgroundImage);
    if (rgb) return rgb;
  }
  const h = themeInfo(themeCourant()).fond.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
/** Ce qui couvre le thème en ce moment (le voile, une feuille) : sombre, toujours. */
export const devant = new Set();
let barresMinuteur = null;
export function ajusterBarres(style) {
  if (!Barres || !Barres.setStyle) return;
  clearTimeout(barresMinuteur);
  barresMinuteur = setTimeout(function () {
    let choix = style;
    if (!choix) {
      const c = devant.size ? null : fondEnHaut();
      choix = !c || (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255 < 0.55 ? 'DARK' : 'LIGHT';
    }
    Barres.setStyle({ style: choix }).catch(function () {});
  }, style ? 0 : 320);
}
if (Barres) {
  window.addEventListener('hashchange', function () { ajusterBarres(); });
  window.addEventListener('load', function () { ajusterBarres(); });
}
