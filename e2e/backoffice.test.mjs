import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { startStack, PASSWORD } from '../backoffice/server/test/support/startStack.ts';
import { openBrowser } from './support/browser.mjs';

const PAGES = [
  '/home', '/dashboard', '/audit', '/series', '/series/new', '/series/import', '/categories', '/reviews', '/players', '/accounts',
  '/rewards', '/binders', '/offers', '/offers/new', '/publication', '/integrations/ads', '/integrations/payments', '/staff', '/profile',
];

let stack;
let browser;
before(async () => { stack = await startStack(); await stack.member('cheffe'); browser = await openBrowser(); });
after(async () => { await browser?.close(); await stack?.stop(); });

describe('un membre de l’équipe', () => {
  it('se connecte et ouvre chaque page sans erreur', async () => {
    const { page, errors, context } = await browser.page(stack.base);
    await page.goto('/series');
    await page.getByLabel('Identifiant').fill('cheffe');
    await page.getByLabel('Mot de passe').fill(PASSWORD);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await page.waitForURL((url) => url.pathname !== '/login');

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
    await page.getByLabel('Identifiant').fill('cheffe');
    await page.getByLabel('Mot de passe').fill(PASSWORD);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await page.waitForURL((url) => url.pathname !== '/login');
    await page.keyboard.press('Control+k');
    await page.keyboard.type('publication');
    await page.keyboard.press('Enter');
    await page.waitForURL((url) => url.pathname === '/publication');
    await context.close();
  });
});
