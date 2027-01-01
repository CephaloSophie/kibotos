/** Valider le lot, ou changer de série. */
import { KB } from './reglages.js';
import { etat, signaler } from './etat.js';
import { signalerUnMoment } from './viseur.js';
import { bulle, rendrePlateau } from './plateau.js';

export function validerLot() {
  const e = etat, r = KB.lecteur.rappels();
  if (!r || !r.valider || !e.prises.length) return;
  const n = e.prises.reduce(function (t, p) { return t + p.n; }, 0);
  Promise.resolve(r.valider()).then(function () {
    if (etat !== e) return;
    e.prises = [];
    rendrePlateau(null);
    bulle('✓', 'Lot validé : ' + n + (n > 1 ? ' cartes' : ' carte'));
    signaler('valide');
  });
}

/** Une carte d'une autre série : on dit laquelle, sans rien ajouter. */
export function autreSerie(identifiant) {
  const e = etat;
  signalerUnMoment('autre');
  signaler('autre', { identifiant: identifiant });
  const deja = e.connues[identifiant];
  const p = deja ? Promise.resolve(deja) : KB.requete('/cards/identify?id=' + encodeURIComponent(identifiant)).then(function (r) {
    e.connues[identifiant] = r; return r;
  }, function () { return null; });
  p.then(function (r) {
    if (etat !== e) return;
    bulle('↪', r && r.series ? r.card.name + ' est dans « ' + r.series.name + ' »' : identifiant + ' : dans aucune de vos séries', true);
  });
}
