/** L'adresse dit l'écran, l'écran se dessine. */
import { $ } from './outils.js';
import { state } from './donnees.js';
import { lcdSelfTest, vAccueil } from './vues/accueil.js';
import { bindBaie, vBaie } from './vues/baie.js';
import { bindPcb, binderChrome, closeSheet, openSheet, sheetOpen, vClasseur } from './vues/classeur.js';
import { bindCartes, oublierCommandes, setCmd, vCartes } from './vues/cartes.js';
import { vCarte } from './vues/carte.js';
import { bindAjout, vAjout } from './vues/ajout.js';
import { closeMenu, openMenu } from './menu.js';
import { menu } from './page.js';
import { cur, parse } from './adresse.js';

export function go(hash) {
  if (location.hash === hash) onRoute(); else location.hash = hash;
}
// `surPlace` : on refait l'écran sous les yeux, sans remonter en haut ni prendre le focus.
export function render(r, surPlace) {
  document.body.classList.forEach((c) => { if (c.indexOf('route-') === 0) document.body.classList.remove(c); });
  document.body.classList.add('route-' + r.name);
  oublierCommandes();
  const v = $('#view');
  const html = { accueil: vAccueil, series: () => vBaie('series'), classeurs: () => vBaie('classeurs'), classeur: () => vClasseur(r.arg), cartes: vCartes, carte: () => vCarte(r.arg), ajout: vAjout }[r.name]();
  v.innerHTML = html;
  if (!surPlace) window.scrollTo(0, 0);
  if (r.name === 'accueil') lcdSelfTest();
  else if (r.name === 'series' || r.name === 'classeurs') bindBaie();
  else if (r.name === 'classeur') { binderChrome(false); bindPcb(); }
  else if (r.name === 'cartes') bindCartes();
  else if (r.name === 'ajout') bindAjout();
  const titles = { accueil: 'Tableau de bord', series: 'Mes séries', classeurs: 'Mes classeurs', classeur: 'Classeur · page ' + r.arg, cartes: 'Mes cartes', carte: 'Fiche carte', ajout: 'Ajouter des cartes' };
  document.title = `${titles[r.name]} · Kibôtos`;
  $('#cl-lieu').textContent = { classeur: 'Classeur', carte: 'Carte', ajout: 'Ajouter' }[r.name] || titles[r.name];
  if (surPlace) return;
  if (state.nav > 0 && r.name !== 'ajout') v.focus({ preventScroll: true });
  state.nav++;
}
export function syncOverlays(r) {
  const wantMenu = r.params.get('menu') === '1';
  if (wantMenu && !menu.open) openMenu(true);
  else if (!wantMenu && menu.open) closeMenu(true);
  const wantSheet = r.name === 'classeur' && r.params.get('reglages') === '1';
  if (wantSheet && !sheetOpen) openSheet(true);
  else if (!wantSheet && sheetOpen) closeSheet(true);
  if (r.name === 'cartes') setCmd(r.params.get('filtres') === '1', true);
}
export function onRoute() {
  const r = parse();
  if (!r) { history.replaceState(null, '', '#/accueil'); onRoute(); return; }
  const q = r.params.toString();
  const want = '#/' + r.name + (r.arg != null ? '/' + r.arg : '') + (q ? '?' + q : '');
  if (location.hash !== want) history.replaceState(null, '', want);
  const key = r.name + '/' + (r.arg != null ? r.arg : '');
  if (key !== cur.key) {
    cur.key = key;
    cur.name = r.name;
    render(r);
  }
  syncOverlays(r);
}
