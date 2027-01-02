import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ANCRES, dernierEtat, etatDe, FEUILLETS_DOUBLE, ORDRE, pagesVues, sectionDe } from '../../src/vitrine/classeur/ordre.js';
import { angleDuGeste, avancer, finitSonTour, toursVers } from '../../src/vitrine/livre/mouvement.js';

describe('ordre des pages', () => {
  it('chaque page a son ancre et sa place dans les feuillets', () => {
    assert.deepEqual(Object.keys(ANCRES), ORDRE);
    assert.equal(new Set(Object.values(ANCRES)).size, ORDRE.length);
    assert.deepEqual(FEUILLETS_DOUBLE.flatMap((f) => [f.recto, f.verso]), ORDRE);
  });

  it('ouvrir une page puis lire ce qu’on voit redonne cette page', () => {
    for (const mode of ['simple', 'double']) {
      for (const page of ORDRE) assert.ok(pagesVues(etatDe(page, mode), mode).includes(page), `${page} (${mode})`);
    }
  });

  it('ouvre sur la page 0 face à la page 1, et finit sur le dos', () => {
    assert.deepEqual(pagesVues(1, 'double'), ['p0', 'p1']);
    assert.deepEqual(pagesVues(dernierEtat('double'), 'double'), ['dos']);
    assert.equal(sectionDe('couverture'), -1);
  });
});

describe('mouvement des feuillets', () => {
  it('un saut tourne toutes les feuilles, dans l’ordre du sens', () => {
    assert.deepEqual(toursVers(1, 4, [], 0).map((t) => t.i), [1, 2, 3]);
    assert.deepEqual(toursVers(4, 1, [], 0).map((t) => t.i), [3, 2, 1]);
  });

  it('chaque feuille finit à plat', () => {
    const tours = toursVers(1, 4, [], 0);
    assert.equal(avancer(tours, 100), true);
    assert.equal(avancer(tours, 10000), false);
    assert.deepEqual(tours.map((t) => t.angle), [-180, -180, -180]);
  });

  it('une feuille lâchée finit son tour si elle est assez loin, ou lancée', () => {
    const geste = { avant: true };
    const lent = [[0, 0], [1000, -100]];
    const vif = [[0, 0], [50, -100]];
    assert.equal(finitSonTour(geste, angleDuGeste(geste, -50, 100), lent, 1010), true);
    assert.equal(finitSonTour(geste, angleDuGeste(geste, -20, 100), lent, 1010), false);
    assert.equal(finitSonTour(geste, angleDuGeste(geste, -20, 100), vif, 60), true);
    // Tirée vite, puis tenue immobile : elle n'a plus d'élan.
    assert.equal(finitSonTour(geste, angleDuGeste(geste, -20, 100), vif, 200), false);
  });
});
