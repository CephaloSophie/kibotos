// Recopie dans www/kb/regles.js les règles que le téléphone partage avec le
// serveur et le web : où chaque carte se range, ce qu'une pochette laisse voir,
// ce que donne une couleur libre, ce qu'on cherche et ce qu'on échange. L'application mobile n'a pas d'étape de build,
// elle ne peut pas les importer. À relancer après toute modification :
//   node mobile/app/tools/regles.mjs
// server/test/binder-themes.test.js échoue tant que la copie n'est pas à jour.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const COPIE = path.join(RACINE, 'mobile/app/www/kb/regles.js');
const SOURCES = [
  'server/src/modules/binders/domain/pocketPlan.js',
  'server/src/modules/binders/domain/seeThrough.js',
  'server/src/modules/tradebook/domain/tradeNeeds.js',
  'client/src/features/binders/domain/freeCover.js',
  'client/src/features/binders/domain/binderWall.js',
  'client/src/shared/format/search.js',
  'client/src/features/tradebook/domain/tradeTabs.js',
];

export function copieDesRegles() {
  const exportes = [];
  const corps = SOURCES.map((source) => {
    const texte = readFileSync(path.join(RACINE, source), 'utf8');
    if (/^import /m.test(texte)) throw new Error(`${source} ne doit dépendre de rien : il est recopié tel quel`);
    // Chaque fichier garde sa portée : deux d'entre eux peuvent nommer pareil une aide interne.
    const noms = [...texte.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]);
    exportes.push(...noms);
    return `/* ───── ${source} ───── */\nconst { ${noms.join(', ')} } = (() => {\n${texte.replace(/^export /gm, '').trimEnd()}\nreturn { ${noms.join(', ')} };\n})();`;
  });
  return `/* Généré par mobile/app/tools/regles.mjs : ne pas modifier ici. */\n(() => {\n'use strict';\n\n${corps.join('\n\n')}\n\nwindow.KBRegles = { ${exportes.join(', ')} };\n})();\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(COPIE, copieDesRegles());
  console.log('Règles recopiées dans www/kb/regles.js');
}
