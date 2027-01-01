/** Une série du serveur, dans la forme que lisent les thèmes. */
import { RACINE, serveur } from './config.js';
import { autoThemeKey } from './couvertures.js';
import { BOOSTER_MAX, binderAuNiveau } from './niveaux.js';

const image = { manquante: RACINE + 'kb/sans-visuel.svg' };

export function urlImage(chemin) {
  if (!chemin) return image.manquante;
  return serveur() + '/' + String(chemin).replace(/^\/+/, '');
}

export function versSerie(s) {
  const st = s.stats || {};
  return {
    id: String(s._id),
    code: s.code || s.setNumber,
    setNumber: s.setNumber,
    name: s.name,
    alias: s.alias || null,
    theme: s.theme || autoThemeKey(s),
    themeChoisi: s.theme || null,
    covers: s.covers || {},
    runLabels: s.runLabels || {},
    booster: s.booster || { size: BOOSTER_MAX, countRepeats: false },
    runs: s.runs || 1,
    total: s.totalCards || 0,
    owned: st.ownedDistinct || 0,
    ownedQty: st.ownedQty || 0,
    valueEur: st.valueEur || 0,
    // Le classeur tel qu'il est sur l'étagère, le même que sur le web ; un par fois quand on les a réglés à part.
    binder: binderAuNiveau(s, 1),
    binders: s.binders || {},
    accueil: s.accueil || null,
    levels: st.levels || [],
    // Set principal, master set, master ultra set, et celui que le collectionneur poursuit.
    buts: s.goals || [],
    but: s.goal || null,
    // Les classeurs (niveaux) marqués d'un cœur.
    favoris: (s.starred || []).slice(),
    demo: false
  };
}
