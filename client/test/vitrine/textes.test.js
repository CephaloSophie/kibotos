import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { suiteSure } from '../../src/vitrine/entree/suiteSure.js';
import { TEXTES } from '../../src/vitrine/textes/index.js';
import { typo } from '../../src/vitrine/textes/typo.js';

/** Les chemins de chaque texte : `pages.p3`, `onglets.0`… */
const chemins = (valeur, prefixe = '') => (valeur && typeof valeur === 'object'
  ? Object.entries(valeur).flatMap(([cle, v]) => chemins(v, prefixe ? `${prefixe}.${cle}` : cle))
  : [`${prefixe} : ${typeof valeur}`]);

describe('textes de la vitrine', () => {
  // Le serveur écrit ses refus en français : seul l’anglais les réécrit, par code.
  const sansErreurs = (langue) => chemins(TEXTES[langue]).filter((c) => !c.startsWith('entrer.erreurs'));

  it('le français et l’anglais ont exactement la même forme', () => {
    assert.deepEqual(sansErreurs('en'), sansErreurs('fr'));
  });

  it('pose les espaces insécables en français seulement', () => {
    assert.equal(typo('Prêt ?', 'fr'), 'Prêt\u202f?');
    assert.equal(typo('Ready ?', 'en'), 'Ready ?');
  });
});

describe('adresse de retour après la connexion', () => {
  it('reste sur ce site', () => {
    assert.equal(suiteSure('/series/42?vue=classeur'), '/series/42?vue=classeur');
    for (const piege of ['//ailleurs.example', 'https://ailleurs.example', '/\\ailleurs.example', null, '/decouvrir#entrer']) {
      assert.equal(suiteSure(piege), '/', String(piege));
    }
  });
});
