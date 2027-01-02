import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEBUT_SECTION } from '../../src/vitrine/classeur/ordre.js';
import { couleursDe, SECTIONS, TABLE_FERMEE } from '../../src/vitrine/classeur/sections.js';
import { TEXTES } from '../../src/vitrine/textes/index.js';

const clarte = (hex) => [1, 3, 5]
  .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  .reduce((somme, c, i) => somme + c * [0.2126, 0.7152, 0.0722][i], 0);
const contraste = (a, b) => {
  const [haut, bas] = [clarte(a), clarte(b)].sort((x, y) => y - x);
  return (haut + 0.05) / (bas + 0.05);
};

describe('couleurs de la vitrine', () => {
  it('le texte se lit sur chaque fiche, chaque intercalaire et la table', () => {
    for (const { cle = 'table', fond, texte } of [...SECTIONS, TABLE_FERMEE]) {
      assert.ok(contraste(fond, texte) >= 4.5, `${cle} : ${contraste(fond, texte).toFixed(2)}`);
    }
  });

  it('sept sections, sept lettres, sept intercalaires nommés', () => {
    assert.equal(SECTIONS.map((s) => s.lettre).join(''), 'ΚΙΒΩΤΟΣ');
    assert.equal(DEBUT_SECTION.length, SECTIONS.length);
    assert.equal(TEXTES.fr.onglets.length, SECTIONS.length);
    assert.equal(couleursDe(-1), TABLE_FERMEE);
  });
});
