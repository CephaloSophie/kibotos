import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { activeEntryFor } from '../../src/app/core/navigation/domain/active-entry';
import { catalogFor, createEntries, flattenCatalog, menuSections } from '../../src/app/core/navigation/domain/catalog';
import { validateCatalog } from '../../src/app/core/navigation/domain/catalog-validation';
import type { NavCatalog } from '../../src/app/core/navigation/domain/nav-types';

interface Entry { id: string; path?: string; icon?: string; permission?: string; items?: Entry[]; children?: Entry[] }

const read = (path: string): string => readFileSync(new URL(`../../src/app/${path}`, import.meta.url), 'utf8');
const catalog = JSON.parse(read('core/navigation/domain/navigation.catalog.json')) as { sections: Entry[]; quickActions: string[] };
const flat = (entries: Entry[]): Entry[] => entries.flatMap((e) => [e, ...flat(e.items ?? []), ...flat(e.children ?? [])]);
const entries = flat(catalog.sections);

describe('menu du back-office', () => {
  it('chaque entrée mène à une page qui existe', () => {
    const routes = [...read('app.routes.ts').matchAll(/path: '([^']+)'/g)].map((m) => m[1]);
    for (const { id, path } of entries) if (path) assert.ok(routes.includes(path.slice(1)), `${id} mène à ${path}, qui n'est pas une route`);
  });

  it('chaque icône est dessinée', () => {
    const icons = read('shared/components/icon-paths.ts');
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

describe('catalogue du menu', () => {
  const real = catalog as unknown as NavCatalog;

  it('est valide, et une erreur glissée dedans se voit', () => {
    assert.deepEqual(validateCatalog(real), []);
    const broken = structuredClone(real);
    broken.sections[1]!.items[0]!.shortcut = 'g 1';
    broken.sections[1]!.items[0]!.path = 'sans-barre';
    assert.equal(validateCatalog(broken).length, 2);
  });

  it('ne montre à un membre que ce que son rôle ouvre', () => {
    const mine = catalogFor(real, () => false);
    const ids = new Set(flattenCatalog(mine).map((e) => e.id));
    assert.ok(ids.has('series'));
    assert.ok(!ids.has('players'));
    assert.ok(mine.sections.every((s) => s.items.length > 0));
    assert.ok(mine.quickActions.every((id) => ids.has(id)));
  });

  it('allume la page la plus précise de l\'adresse', () => {
    assert.equal(activeEntryFor('/series', real)?.itemId, 'series');
    assert.equal(activeEntryFor('/series?status=draft', real)?.childId, 'series.drafts');
    assert.equal(activeEntryFor('/series/new', real)?.childId, 'series.new');
    assert.equal(activeEntryFor('/nulle-part', real), null);
  });

  it('sort les actions « créer » de l\'arbre', () => {
    const actions = createEntries(real).flatMap((g) => g.actions);
    assert.ok(actions.some((a) => a.id === 'series.new'));
    assert.ok(actions.every((a) => a.kind === 'action'));
    assert.ok(menuSections(real).length > 0);
  });
});
