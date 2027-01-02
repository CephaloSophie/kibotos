/**
 * Le classeur d'un thème prend toute la place entre son en-tête et ses commandes, sur tout écran.
 * Le thème marque trois éléments :
 *   data-kb-cadre : ce qui grandit ; sa largeur lui est donnée dans `--kb-l` ;
 *   data-kb-suite : ce qui, dessous, doit rester visible (les flèches) ; le cadre lui-même sinon ;
 *   data-kb-sol   : la commande fixe sous laquelle rien ne doit passer ; le bas de l'écran sinon.
 * La hauteur d'une page croît avec sa largeur en ligne droite : deux mesures suffisent, sans rien
 * savoir des marges, du format ni de la décoration de chacun.
 */
const LARGEUR_MIN = 200;
const trouver = function (nom) { return [].slice.call(document.querySelectorAll('[data-kb-' + nom + ']')).find(function (e) { return e.offsetWidth; }); };

/** La place d'un élément sans ses transformations : une vue qui entre en glissant se mesure déjà à sa place. */
function haut(e) { let y = 0; for (let x = e; x; x = x.offsetParent) y += x.offsetTop; return y; }

export function caler() {
  const cadre = trouver('cadre');
  if (!cadre) return;
  const racine = document.documentElement, suite = trouver('suite') || cadre, sol = trouver('sol');
  const style = getComputedStyle(cadre.parentElement);
  const large = cadre.parentElement.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  racine.style.setProperty('--kb-reste', '0px');
  const plancher = (sol ? haut(sol) - Number(sol.dataset.kbSol || 0) : window.innerHeight) - 10;
  const bas = function (l) {
    cadre.style.setProperty('--kb-l', l.toFixed(1) + 'px');
    return haut(suite) + suite.offsetHeight;
  };
  let l = large, b = bas(l);
  if (b > plancher) {
    const petit = large * 0.7, b2 = bas(petit);
    l = Math.max(Math.min(LARGEUR_MIN, large), petit + (plancher - b2) * (large - petit) / Math.max(1, b - b2));
    b = bas(l);
  }
  racine.style.setProperty('--kb-reste', Math.max(0, plancher - b) + 'px');
}

let prevu = 0;
function recaler() { cancelAnimationFrame(prevu); prevu = requestAnimationFrame(caler); }
window.addEventListener('resize', recaler);
// Les polices du thème arrivent après son premier écran : ses titres changent alors de hauteur.
if (document.fonts) document.fonts.ready.then(recaler);
