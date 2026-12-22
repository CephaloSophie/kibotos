import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

interface Entry { id: string; path?: string; icon?: string; permission?: string; items?: Entry[]; children?: Entry[] }

const read = (path: string): string => readFileSync(new URL(`../src/app/${path}`, import.meta.url), 'utf8');
const catalog = JSON.parse(read('core/navigation/navigation.catalog.json')) as { sections: Entry[]; quickActions: string[] };
const flat = (entries: Entry[]): Entry[] => entries.flatMap((e) => [e, ...flat(e.items ?? []), ...flat(e.children ?? [])]);
const entries = flat(catalog.sections);

describe('menu du back-office', () => {
  it('chaque entrée mène à une page qui existe', () => {
    const routes = [...read('app.routes.ts').matchAll(/path: '([^']+)'/g)].map((m) => m[1]);
    for (const { id, path } of entries) if (path) assert.ok(routes.includes(path.slice(1)), `${id} mène à ${path}, qui n'est pas une route`);
  });

  it('chaque icône est dessinée', () => {
    const icons = read('shared/components/icon.component.ts');
    for (const { id, icon } of entries) if (icon) assert.match(icons, new RegExp(`['"]?${icon}['"]?\\s*:`), `${id} : icône « ${icon} » absente`);
  });

  it('chaque permission existe, et aucun identifiant ne se répète', () => {
    const permissions = read('core/auth/permission.enum.ts');
    for (const { id, permission } of entries) if (permission) assert.ok(permissions.includes(`'${permission}'`), `${id} : ${permission}`);
    // Une section et sa page peuvent porter le même nom : deux espaces distincts.
    const pages = flat(catalog.sections.flatMap((s) => s.items ?? []));
    assert.equal(new Set(pages.map((e) => e.id)).size, pages.length);
    for (const id of catalog.quickActions) assert.ok(entries.some((e) => e.id === id), `raccourci inconnu : ${id}`);
  });
});
