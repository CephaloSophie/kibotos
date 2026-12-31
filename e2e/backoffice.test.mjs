import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { startStack, PASSWORD } from '../backoffice/server/test/support/startStack.ts';
import { openBrowser } from './support/browser.mjs';

const PAGES = [
  '/home', '/dashboard', '/audit', '/series', '/series/new', '/series/import', '/categories', '/reviews', '/players', '/accounts',
  '/rewards', '/binders', '/offers', '/offers/new', '/publication', '/integrations/ads', '/integrations/payments', '/staff', '/profile',
];

const CARTES = Array.from({ length: 6 }, (_, i) => ({
  number: `00${i + 1}/004`, name: `Carte ${i + 1}`, priceEur: 1, versions: i < 2 ? ['Standard', 'Reverse'] : ['Standard'],
}));

/** Se connecte, et attend la page demandée : l'en-tête n'existe qu'une fois entré. */
async function connexion(page) {
  await page.getByLabel('Identifiant').fill('cheffe');
  await page.getByLabel('Mot de passe').fill(PASSWORD);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await page.waitForURL((url) => url.pathname !== '/login');
  await page.locator('k-page-header h1, h1').first().waitFor();
}

let stack;
let api;
let browser;
before(async () => { stack = await startStack(); ({ api } = await stack.member('cheffe')); browser = await openBrowser(); });
after(async () => { await browser?.close(); await stack?.stop(); });

describe('un membre de l’équipe', () => {
  it('se connecte et ouvre chaque page sans erreur', async () => {
    const { page, errors, context } = await browser.page(stack.base);
    await page.goto('/series');
    await connexion(page);

    for (const path of PAGES) {
      await page.goto(path);
      await page.locator('h1').first().waitFor();
      assert.equal(new URL(page.url()).pathname, path);
    }
    assert.deepEqual(errors, []);
    await context.close();
  });

  it('trouve une page par la recherche du clavier', async () => {
    const { page, context } = await browser.page(stack.base);
    await page.goto('/login');
    await connexion(page);
    await page.keyboard.press('Control+k');
    await page.locator('k-nav-search input:focus').waitFor();
    await page.keyboard.type('publication');
    await page.keyboard.press('Enter');
    await page.waitForURL((url) => url.pathname === '/publication');
    await context.close();
  });

  it('règle les objectifs d’une série : quelles cartes, quels tirages', async () => {
    const { data } = await api.post('/api/catalog/series/import', {
      series: { name: 'À finir', code: 'FIN', setNumber: 'FIN', printedTotal: 4 }, cards: CARTES, categoryId: String(stack.kibotos.category._id),
    });
    const { page, errors, context } = await browser.page(stack.base);
    await page.goto(`/series/${data.seriesId}`);
    await connexion(page);
    await page.getByRole('tab', { name: 'Objectifs' }).click();
    await page.getByRole('button', { name: 'Proposer les objectifs habituels' }).click();
    await page.getByText('8 à réunir, tirages compris').first().waitFor();
    await page.getByRole('button', { name: 'Enregistrer les objectifs' }).click();
    await page.getByText('Objectifs enregistrés').waitFor();

    const { counts } = (await api.get(`/api/catalog/series/${data.seriesId}/goals`)).data;
    assert.deepEqual(counts, { principal: { cards: 4, total: 4 }, master: { cards: 6, total: 8 } }, 'un ultra identique au master n’est pas proposé');
    assert.deepEqual(errors, []);
    await context.close();
  });
});
