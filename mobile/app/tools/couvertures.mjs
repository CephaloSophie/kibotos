// Recopie les couvertures de classeur de client/src/binderThemes.js dans
// www/kb/kb.js : l'application mobile n'a pas d'étape de build, elle ne peut
// pas importer le module du web. À relancer après tout changement de la liste :
//   node mobile/app/tools/couvertures.mjs
// server/test/binder-themes.test.js échoue tant que la copie n'est pas à jour.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BINDER_THEMES, COVER_GRAIN } from '../../../client/src/features/binders/domain/binderThemes.js';
import { COVER_FIELDS, COVER_LAYOUTS, DEFAULT_SHOW } from '../../../client/src/features/binders/domain/covers.js';

const KB = path.join(path.dirname(fileURLToPath(import.meta.url)), '../www/kb/kb.js');
const DEBUT = '/* couvertures:début — généré par tools/couvertures.mjs depuis client/src/binderThemes.js */';
const FIN = '/* couvertures:fin */';

export function blocCouvertures() {
  const champs = (t) => {
    const o = { key: t.key, label: t.label, from: t.from, to: t.to, ink: t.ink, accent: t.accent };
    if (t.light) o.light = true;
    if (t.matiere) o.matiere = true;
    if (t.texture) o.texture = t.texture;
    return o;
  };
  return [
    DEBUT,
    `  var BINDER_THEMES = [\n${BINDER_THEMES.map((t) => `    ${JSON.stringify(champs(t))}`).join(',\n')}\n  ];`,
    `  var COVER_GRAIN = ${JSON.stringify(COVER_GRAIN)};`,
    `  var COVER_LAYOUTS = ${JSON.stringify(COVER_LAYOUTS)};`,
    `  var COVER_FIELDS = ${JSON.stringify(COVER_FIELDS)};`,
    `  var DEFAULT_SHOW = ${JSON.stringify(DEFAULT_SHOW)};`,
    `  ${FIN}`,
  ].join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const texte = readFileSync(KB, 'utf8');
  const a = texte.indexOf(DEBUT);
  const b = texte.indexOf(FIN);
  if (a < 0 || b < a) { console.error('Repères « couvertures:début » et « couvertures:fin » introuvables dans www/kb/kb.js'); process.exit(1); }
  writeFileSync(KB, texte.slice(0, a) + blocCouvertures() + texte.slice(b + FIN.length));
  console.log(`${BINDER_THEMES.length} couvertures recopiées dans www/kb/kb.js`);
}
