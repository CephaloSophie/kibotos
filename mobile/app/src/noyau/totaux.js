/** Les compteurs de la série affichée. */
import { CLE } from './config.js';
import { categorieActive } from './requete.js';
import { utilisateur } from './compte.js';

export function cleSerie() { return CLE.serie + (utilisateur ? utilisateur._id : '') + '.' + (categorieActive || 'tout'); }

export function totaux(cartes) {
  const t = { catalogue: cartes.length, ownedDistinct: 0, ownedQty: 0, singles: 0, duplicatedCards: 0, duplicatedCopies: 0, valueEur: 0, catalogValueEur: 0 };
  cartes.forEach(function (c) {
    t.catalogValueEur += c.price || 0;
    if (c.qty > 0) {
      t.ownedDistinct += 1; t.ownedQty += c.qty; t.valueEur += (c.price || 0) * c.qty;
      if (c.qty > 1) { t.duplicatedCards += 1; t.duplicatedCopies += c.qty; } else t.singles += 1;
    }
  });
  t.extraCopies = t.ownedQty - t.ownedDistinct;
  t.missing = t.catalogue - t.ownedDistinct;
  t.completion = t.catalogue ? Math.round(t.ownedDistinct / t.catalogue * 1000) / 10 : 0;
  t.valueEur = Math.round(t.valueEur * 100) / 100;
  t.catalogValueEur = Math.round(t.catalogValueEur * 100) / 100;
  return t;
}
