import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { startServer } from '../server/test/helpers.js';
import { DESKTOP, openBrowser, PHONE } from './support/browser.mjs';

const SERIE = {
  series: { name: 'Série d’essai', code: 'ESS', setNumber: '012', totalCards: 12, goals: [{ key: 'principal', cards: '1-10' }, { key: 'master', cards: '*', versions: ['Standard', 'Reverse'] }] },
  cards: Array.from({ length: 12 }, (_, i) => ({ number: `${String(i + 1).padStart(3, '0')}/012`, name: `Carte ${i + 1}`, priceEur: 1, versions: ['Standard', 'Reverse'] })),
};

let kibotos;
let browser;
before(async () => { kibotos = await startServer(); browser = await openBrowser(); });
after(async () => { await browser?.close(); await kibotos?.stop(); });

describe('un visiteur', () => {
  it('voit la vitrine à la racine, et y revient depuis une page protégée', async () => {
    const { page, errors, context } = await browser.page(kibotos.base);
    await page.goto('/');
    await page.getByRole('button', { name: /page suivante|suivant/i }).first().waitFor();
    await page.goto('/inventaire');
    await page.waitForURL(/\/decouvrir\?suite=/);
    assert.deepEqual(errors, []);
    await context.close();
  });
});

for (const [nom, appareil] of [['ordinateur', DESKTOP], ['téléphone', PHONE]]) {
  describe(`un collectionneur, sur ${nom}`, () => {
    it('crée son compte, ajoute une carte, la retrouve dans son classeur et choisit un objectif', async () => {
      const { page, errors, context } = await browser.page(kibotos.base, appareil);
      const compte = `essai-${appareil === PHONE ? 'mobile' : 'bureau'}`;

      await page.goto('/decouvrir#entrer');
      await page.getByRole('tab', { name: 'Créer un compte' }).or(page.getByRole('button', { name: 'Créer un compte' })).first().click();
      await page.getByLabel('Identifiant').fill(compte);
      await page.getByLabel(/^Mot de passe/).fill('mot-de-passe-solide');
      await page.getByRole('button', { name: 'Créer mon compte' }).click();
      await page.waitForURL((url) => url.pathname === '/');

      await page.getByRole('heading', { name: 'Que collectionnez-vous ?' }).waitFor();
      // Une seule collection publiée : elle est déjà cochée.
      await page.getByRole('button', { name: 'Commencer' }).click();
      await page.getByRole('heading', { name: 'Que collectionnez-vous ?' }).waitFor({ state: 'detached' });

      const origin = kibotos.base;
      const imported = await context.request.post('/api/series/import', { data: SERIE, headers: { origin } });
      assert.equal(imported.ok(), true, await imported.text());
      const serie = (await imported.json()).series._id;
      await page.goto(`/series/${serie}`);

      await page.getByRole('button', { name: /^Ajouter/ }).first().click();
      const fenetre = page.getByRole('dialog');
      const champ = fenetre.getByPlaceholder('51/103');
      await champ.fill('7/012');
      await champ.press('Enter');
      await fenetre.getByText('Carte 7').first().waitFor();
      // Deux exemplaires, dont une reverse : deux lignes, une seule carte.
      await fenetre.getByLabel('Tirage : Carte 7').selectOption('Reverse');
      await champ.fill('7/012');
      await champ.press('Enter');
      await fenetre.getByText('1 / 50').first().waitFor();
      await fenetre.getByRole('button', { name: 'Valider l\'ajout' }).click();
      await page.keyboard.press('Escape');

      await page.goto('/collection');
      await page.getByText('Carte 7').first().waitFor();

      await page.goto(`/series/${serie}?vue=classeur`);
      await page.getByTitle('007/012 — Carte 7 · 2 ex.').waitFor();

      // Un objectif change ce que le classeur montre, et ce qui manque.
      await page.getByRole('radio', { name: /Master set/ }).click();
      await page.getByTitle('007/012 — Carte 7 · 2 ex.', { exact: true }).waitFor();
      await page.getByRole('radio', { name: /Set principal/ }).click();
      await page.getByText('10 %').first().waitFor();
      assert.deepEqual(errors, []);
      await context.close();
    });
  });
}
