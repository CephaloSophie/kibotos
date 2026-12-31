import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { autoThemeKey, BINDER_THEMES, COVER_GRAIN_OVERLAY, coverThemeKey, LABEL_OVERLAYS } from '../../client/src/features/binders/domain/binderThemes.js';
import { freeCover, inkOn } from '../../client/src/features/binders/domain/freeCover.js';
import { COVER_FIELDS, COVER_LAYOUTS, coverOf } from '../../client/src/features/binders/domain/covers.js';
import { BINDER_THEMES as SERVER_KEYS, COVER_FIELDS as SERVER_FIELDS, COVER_LAYOUTS as SERVER_LAYOUTS } from '../src/modules/binders/domain/covers.js';
import { blocCouvertures } from '../../mobile/app/tools/couvertures.mjs';
import { copieDesRegles } from '../../mobile/app/tools/regles.mjs';

/*
 * Les couvertures de classeur : trois listes (serveur, web, mobile) qui
 * doivent rester identiques, et des contrastes mesurés dans les pires cas —
 * grain du carton, texture d'une matière, étiquette du nom.
 */

const rgb = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255);
const lum = (c) => {
  const [r, g, b] = c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const blend = (base, [hex, alpha]) => base.map((v, i) => v * (1 - alpha) + rgb(hex)[i] * alpha);

/** Chaque texte d'une couverture, dans ses pires cas. */
function assertReadable(t) {
  const darkInk = lum(rgb(t.ink)) < 0.2;
  assert.equal(!!t.light, darkInk, 'une couverture claire porte une encre foncée, et inversement');
  const label = t.light ? LABEL_OVERLAYS.light : LABEL_OVERLAYS.dark;
  for (const end of [t.from, t.to]) {
    const base = rgb(end);
    const grounds = [base, blend(base, COVER_GRAIN_OVERLAY), ...(t.overlays ?? []).map((o) => blend(base, o))];
    for (const g of grounds) {
      assert.ok(ratio(rgb(t.ink), g) >= 4.5, `${t.key} : texte ${ratio(rgb(t.ink), g).toFixed(2)}:1 sur ${end}`);
      assert.ok(ratio(rgb(t.ink), blend(g, label)) >= 4.5, `${t.key} : nom sur l'étiquette ${ratio(rgb(t.ink), blend(g, label)).toFixed(2)}:1`);
      assert.ok(ratio(rgb(t.accent), g) >= 3, `${t.key} : accent ${ratio(rgb(t.accent), g).toFixed(2)}:1 sur ${end}`);
    }
  }
}

describe('couvertures de classeur', () => {
  it('ont les mêmes clés côté serveur, web et mobile', () => {
    assert.deepEqual(BINDER_THEMES.map((t) => t.key), SERVER_KEYS);
    assert.deepEqual(COVER_LAYOUTS.map((l) => l.key), SERVER_LAYOUTS);
    assert.deepEqual(COVER_FIELDS.map((f) => f.key), SERVER_FIELDS);
    const kb = readFileSync(new URL('../../mobile/app/www/kb/kb.js', import.meta.url), 'utf8');
    assert.ok(kb.includes(blocCouvertures()), 'kb.js est à jour : node mobile/app/tools/couvertures.mjs');
  });

  for (const t of BINDER_THEMES) it(`« ${t.label} » se lit partout`, () => assertReadable(t));

  it('d\'une couleur libre se lisent aussi, quelle que soit la couleur', () => {
    const steps = Array.from({ length: 12 }, (_, i) => Math.round((i * 255) / 11).toString(16).padStart(2, '0'));
    for (const r of steps) for (const g of steps) for (const b of steps) assertReadable(freeCover(`#${r}${g}${b}`));
    assert.equal(coverThemeKey({ theme: '#c0392b', covers: { 2: { theme: '#112233' } } }, 2), '#112233');
    assert.deepEqual([inkOn('#101010'), inkOn('#f4f4f1')], ['#ffffff', '#000000']);
  });

  it('et les règles de rangement sont recopiées telles quelles dans le mobile', () => {
    const copie = readFileSync(new URL('../../mobile/app/www/kb/regles.js', import.meta.url), 'utf8');
    assert.equal(copie, copieDesRegles(), 'à jour : node mobile/app/tools/regles.mjs');
  });

  it('donnent à chaque classeur d\'une série sa couleur, distincte de celle du voisin', () => {
    const s = { _id: 'abc', name: 'Règne Delta', theme: 'ocean', runLabels: { 2: 'Le double' }, covers: { 3: { theme: 'holo', layout: 'centre', show: ['pourcentage'] } } };
    assert.equal(coverThemeKey(s, 1), 'ocean');
    assert.notEqual(coverThemeKey(s, 2), 'ocean');
    assert.equal(coverThemeKey(s, 3), 'holo');
    assert.equal(coverOf(s, 2).title, 'Le double', 'le nom du niveau, à défaut de titre');
    assert.equal(coverOf(s, 3).layout, 'centre');
    assert.deepEqual([...coverOf(s, 3).show], ['pourcentage']);
    // La couleur automatique ne change pas avec les nouvelles couvertures : tirée des douze d'origine.
    assert.ok(BINDER_THEMES.slice(0, 12).some((t) => t.key === autoThemeKey({ _id: 'n’importe' })));
  });
});
