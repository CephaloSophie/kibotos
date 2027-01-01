/** L'adresse dit l'écran, l'écran se dessine. */
import { $ } from './outils.js';
import { S, byIndex, pages } from './donnees.js';
import { app } from './page.js';
import { viewAccueil } from './vues/accueil.js';
import { mountRatelier, viewRatelier } from './vues/ratelier.js';
import { mountClasseur, setReglages, turnTo, viewClasseur } from './vues/classeur.js';
import { applyPreset, mountCartes, viewCartes } from './vues/cartes.js';
import { viewCarte } from './vues/carte.js';
import { mountAjout, viewAjout } from './vues/ajout.js';
import { syncForge } from './foyer.js';
import { TITLES, brancherRouteur, parse, setHash } from './adresse.js';

const VIEWS = { accueil: viewAccueil, series: () => viewRatelier('series'), classeurs: () => viewRatelier('classeurs'), classeur: viewClasseur, cartes: viewCartes, carte: viewCarte, ajout: viewAjout };
const MOUNTS = { series: mountRatelier, classeurs: mountRatelier, classeur: mountClasseur, cartes: mountCartes, ajout: mountAjout };

export function route() {
  const r = parse();
  if (!VIEWS[r.name]) { location.replace('#/accueil'); return; }
  if (r.name === 'carte' && !byIndex.has(+r.arg)) { location.replace('#/cartes'); return; }
  if (r.name === 'classeur') {
    const p = parseInt(r.arg, 10);
    const juste = Math.min(Math.max(p || 1, 1), pages());
    if (p !== juste) { location.replace(`#/classeur/${juste}${r.q.toString() ? `?${r.q}` : ''}`); return; }
    if (S.view === 'classeur' && $('#frame')) {
      // Même écran : on tourne la page au lieu de tout redessiner.
      if (p !== S.page) turnTo(p, p > S.page ? 1 : -1, true);
      setReglages(r.q.get('reglages') === '1', true);
      syncForge(r.q);
      return;
    }
    S.page = p;
    S.reglages = r.q.get('reglages') === '1';
  }
  if (r.name === 'cartes') S.drawer = r.q.get('filtres') === '1';
  const before = S.view;
  dessiner(r);
  if (before !== r.name || r.name === 'carte') window.scrollTo(0, 0);
  syncForge(r.q);
}

function dessiner(r) {
  S.view = r.name;
  clearTimeout(S.turnTimer);
  app.className = `view view--${r.name}`;
  app.innerHTML = VIEWS[r.name](r);
  document.title = `${TITLES[r.name]} · Kibôtos`;
  if (MOUNTS[r.name]) MOUNTS[r.name](r);
}

/** Un autre objectif, ou un tirage de plus : le même écran, à la même place, avec les nouveaux comptes. */
export function redessiner({ page }) {
  if (S.f.preset) applyPreset(S.f.preset);
  if (S.view === 'classeur') {
    S.page = page;
    setHash(`#/classeur/${page}${S.reglages ? '?reglages=1' : ''}`);
  }
  const y = window.scrollY;
  dessiner(parse());
  window.scrollTo(0, y);
}

brancherRouteur(route);
