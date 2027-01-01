/** Ce que fait chaque bouton, chaque touche. */
import { $, TODAY, plural } from './outils.js';
import { BUT, FAVS, S, TRIS, byIndex, nextMissing, prochaineSeq } from './donnees.js';
import { hub } from './page.js';
import { route } from './routeur.js';
import { chercherRatelier, filtrerRatelier, trierRatelier } from './vues/ratelier.js';
import { setReglages, turn, turnTo } from './vues/classeur.js';
import { applyPreset, refreshCartes, setDrawer, toggleLevel } from './vues/cartes.js';
import { ajAdd, ajRetirer, ajValider, renderLot } from './vues/ajout.js';
import { FLAMES, activateFlame, activateTool, closeForge, toggleHand } from './foyer.js';
import { toast } from './toast.js';

function fav(el) {
  const c = byIndex.get(Number(el.dataset.i));
  const fid = el.dataset.act === 'fav' ? FAVS[0] && FAVS[0].id : el.dataset.id;
  if (!fid) { toast('Créez d’abord une liste de favoris dans la version complète.'); return; }
  if (!KB.peutFavori(c)) return;
  const at = c.favorites.indexOf(fid);
  KB.favori(c, fid, at < 0);
  if (at >= 0) c.favorites.splice(at, 1); else c.favorites.push(fid);
  const name = FAVS.find((f) => f.id === fid).name;
  const y = window.scrollY;
  route();
  window.scrollTo(0, y);
  toast(at >= 0 ? `Retirée de « ${name} ».` : `Ajoutée à « ${name} ».`);
}

/** Un geste, une fonction : la valeur de data-act la nomme. */
const GESTES = {
  'forge-close': () => closeForge(),
  flame: (el) => activateFlame(FLAMES.find((f) => f.id === el.dataset.id)),
  tool: (el) => activateTool(el.dataset.id),
  main: () => toggleHand(),
  prev: () => turn(-1),
  next: () => turn(1),
  reglages: () => setReglages(!S.reglages),
  'reglages-close': () => setReglages(false),
  goto(el) {
    const p = +el.dataset.page;
    setReglages(false);
    if (p !== S.page) turnTo(p, p > S.page ? 1 : -1);
  },
  'next-missing'() {
    const nm = nextMissing(S.page);
    setReglages(false);
    if (nm && nm.page !== S.page) turnTo(nm.page, nm.page > S.page ? 1 : -1);
    if (nm) {
      const m = BUT.manque(nm.card);
      toast(`Page ${nm.page} : il manque ${m.length ? `« ${m.join(', ')} » au` : 'le'} n° ${nm.card.index}, ${nm.card.name}.`);
    }
  },
  'biblio-filtre': (el) => filtrerRatelier(el),
  'biblio-tri': (el) => trierRatelier(el),
  'biblio-chercher': () => chercherRatelier(true),
  'biblio-fermer': () => chercherRatelier(false),
  filtres: () => setDrawer(!S.drawer),
  'filtres-close': () => setDrawer(false),
  preset(el) {
    applyPreset(el.dataset.id); refreshCartes();
  },
  lvl(el) {
    toggleLevel(+el.dataset.l); refreshCartes();
  },
  tri(el) {
    const t = TRIS.find((x) => x.id === el.dataset.id); S.f.tri = el.dataset.id; S.f.sens = t.sens; refreshCartes();
  },
  sens() {
    S.f.sens *= -1; refreshCartes();
  },
  'fav-filter'(el) {
    S.f.fav = el.dataset.id; refreshCartes();
  },
  'add-one'(el) {
    const c = byIndex.get(Number(el.dataset.i));
    KB.ajouterExemplaire(c);
    c.qty++; c.lastAt = TODAY; c.firstAt = c.firstAt || TODAY; c.seq = prochaineSeq();
    route();
    toast(`${c.name} : ${plural(c.qty, 'exemplaire', 'exemplaires')} désormais.`);
  },
  fav,
  'fav-list': fav,
  'aj-pick'(el, e) {
    ajAdd(Number(el.dataset.i)); { const q = $('#aj-q'); if (q && e.detail === 0) q.focus(); }
  },
  'aj-plus'(el) {
    const l = S.lot.find((x) => x.i === Number(el.dataset.i)); if (l && !KB.booster.accepte(S.lot, 'n', false)) toast(KB.booster.refus()); else if (l) { l.n = Math.min(99, l.n + 1); renderLot(); }
  },
  'aj-minus': (el) => ajRetirer(Number(el.dataset.i)),
  'aj-valider': () => ajValider(),
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  GESTES[el.dataset.act]?.(el, e);
});

const typing = (t) => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (S.forge) { closeForge(); hub.focus(); return; }
    if (S.view === 'classeur' && S.reglages) { setReglages(false); return; }
    if (S.view === 'cartes' && S.drawer) { setDrawer(false); return; }
    if (S.cherche && $('#tamis')) { chercherRatelier(false); return; }
  }
  if (S.view !== 'classeur' || S.forge || typing(e.target) || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); turn(1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); turn(-1); }
});
