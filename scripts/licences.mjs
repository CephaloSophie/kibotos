/**
 * Les licences des logiciels et des polices distribués : `npm run licences`.
 *
 *   npm run licences             écrit la page du web (/licences) et la liste de l'application mobile
 *   npm run licences:check       échoue si une dépendance a changé depuis
 *
 * MIT, Apache et OFL exigent toutes que leur texte accompagne chaque copie
 * (docs/juridique.md, sujet 10). Rien n'est écrit à la main : la liste vient
 * des verrous npm et de mobile/app/tools/tiers.json, les textes des paquets.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readArgs } from './lib/args.mjs';
import { abort, ok } from './lib/console.mjs';
import { authorOf, licenceText, thirdParty } from './lib/thirdParty.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAGE = path.join(ROOT, 'client/public/licences.html');
const LIST = path.join(ROOT, 'mobile/app/www/kb/licences.json');

const NAMES = { MIT: 'MIT', ISC: 'ISC', '0BSD': 'BSD Zero Clause', 'BSD-2-Clause': 'BSD 2-Clause', 'Apache-2.0': 'Apache 2.0', 'OFL-1.1': 'SIL Open Font License 1.1' };
const GOOGLE = 'Conditions de Google';
const TERMS = 'ML Kit n’est pas un logiciel libre : Google le fournit selon ses propres conditions,\nhttps://developers.google.com/ml-kit/terms\nCe qu’il envoie à Google est dit dans les Réglages, « Lecteur de cartes ».';

const signature = ({ packages, others }) => [...packages.map((p) => `${p.name}@${p.version}`), ...others.map((o) => o.name)].join(' ');

/** Un texte de licence : ses lignes de droits d'un côté, le texte commun de l'autre. */
function split(text) {
  const lines = text.replace(/\r/g, '').split('\n');
  const isRights = (line) => /^\s*(copyright\s+(\(c\)|©|\d)|©)/i.test(line) && !/\[yyyy\]/.test(line);
  return {
    rights: lines.filter(isRights).map((line) => line.trim()),
    body: lines.filter((line) => !isRights(line)).join('\n').replace(/^\s*(the )?mit licen[cs]e( \(mit\))?\s*$/im, '').replace(/\n{3,}/g, '\n\n').trim(),
  };
}

/** Un groupe par texte : dix paquets MIT, un seul texte MIT, dix lignes de droits. */
function groupsOf({ packages, others }) {
  const groups = [];
  const add = (license, body, element) => {
    const key = body.replace(/\W+/g, ' ').toLowerCase();
    let group = groups.find((g) => g.key === key);
    if (!group) groups.push(group = { key, licence: NAMES[license] ?? license, texte: body, elements: [] });
    group.elements.push(element);
  };
  const read = packages.map((p) => ({ p, ...split(licenceText(p)) }));
  // Certains paquets n'en livrent qu'un avis abrégé : le plus long est le texte entier.
  const bodies = {};
  for (const { p, body } of read) if (body.length > (bodies[p.license] ?? '').length) bodies[p.license] = body;
  for (const { p, rights, body } of read) {
    if (!body && !bodies[p.license]) throw new Error(`${p.name} ne livre pas le texte de sa licence (${p.license})`);
    add(p.license, body || bodies[p.license], { nom: p.name, version: p.version, droits: rights.join(' · ') || authorOf(p) });
  }
  for (const o of others) {
    const body = o.license === GOOGLE ? TERMS : bodies[o.license] ?? bodiesElsewhere(o.license);
    add(o.license, body, { nom: o.name, droits: o.rights });
  }
  return groups.map(({ licence, texte, elements }) => ({ licence, elements, texte }))
    .sort((a, b) => b.elements.length - a.elements.length);
}

/** L'application mobile n'a pas de paquet sous OFL : le texte est celui de la même police, côté web. */
function bodiesElsewhere(license) {
  const p = parties.web.packages.find((x) => x.license === license);
  if (!p) throw new Error(`Aucun texte pour la licence ${license}`);
  return split(licenceText(p)).body;
}

const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const page = (groups) => `<!DOCTYPE html>
<html lang="fr">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Licences · Kibôtos</title>
    <meta name="description" content="Les logiciels libres et les polices que Kibôtos utilise, et leurs licences.">
    <link rel="stylesheet" href="/document.css">
  </head>
  <body>
    <main>
      <header><a href="/decouvrir">Kibôtos</a> <span class="discret">· Cephalo Sophie</span></header>
      <h1>Licences</h1>
      <p>Kibôtos s’appuie sur ces logiciels et ces polices libres. Merci à celles et ceux qui les font. Touchez une ligne pour lire la licence.</p>
      <p class="discret" lang="en">Kibôtos is built with these open source packages and fonts. Open a line to read its licence. The mobile app lists its own under Settings, About.</p>
      <p class="discret">L’application mobile a sa propre liste : Réglages, «&nbsp;À propos&nbsp;».</p>
${groups.map((g) => `      <details>
        <summary><b>${escape(g.licence)}</b> <span>${escape(g.elements.map((e) => e.nom).join(', '))}</span></summary>
        <ul>
${g.elements.map((e) => `          <li>${escape(e.nom)} ${escape(e.version)}${e.droits ? ` <span class="discret">— ${escape(e.droits)}</span>` : ''}</li>`).join('\n')}
        </ul>
        <pre lang="en">${escape(g.texte)}</pre>
      </details>`).join('\n')}
    </main>
  </body>
</html>
`;

const { flag } = readArgs();
let parties;
try {
  parties = thirdParty(ROOT);
  const expected = { web: signature(parties.web), mobile: signature(parties.mobile) };
  if (flag('--verifier')) {
    const written = {
      web: [...readFileSync(PAGE, 'utf8').matchAll(/<li>(\S+) (\S+?)(?: <span|<\/li>)/g)].map((m) => `${m[1]}@${m[2]}`).sort().join(' '),
      mobile: JSON.parse(readFileSync(LIST, 'utf8')).contenu,
    };
    const stale = [
      ...(written.web === expected.web.split(' ').sort().join(' ') ? [] : ['client/public/licences.html']),
      ...(written.mobile === expected.mobile ? [] : ['mobile/app/www/kb/licences.json']),
    ];
    if (stale.length) abort('Des dépendances distribuées ont changé : npm run licences', ...stale);
    ok('Licences à jour');
  } else {
    const web = groupsOf(parties.web);
    const mobile = groupsOf(parties.mobile);
    writeFileSync(PAGE, page(web));
    writeFileSync(LIST, `${JSON.stringify({ contenu: expected.mobile, groupes: mobile }, null, 1)}\n`);
    ok(`${parties.web.packages.length} paquets pour le web, ${parties.mobile.packages.length} paquets et ${parties.mobile.others.length} polices ou bibliothèques Android pour le mobile`);
  }
} catch (err) {
  abort(err.message);
}
