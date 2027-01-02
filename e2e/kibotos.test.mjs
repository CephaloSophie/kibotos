import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { startServer } from '../server/test/helpers.js';
import { DESKTOP, openBrowser, PHONE } from './support/browser.mjs';
import { fillLibrary, giveRoom } from './support/library.mjs';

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

describe('un grand collectionneur, sur le web', { concurrency: false }, () => {
  let client;
  let page;
  let errors;
  let context;
  before(async () => {
    const joueur = await kibotos.makeUser('grand-joueur');
    client = joueur.client;
    await giveRoom('grand-joueur');
    await fillLibrary({ client, count: 3 });
    ({ page, errors, context } = await browser.page(kibotos.base, DESKTOP));
    await context.request.post('/api/auth/login', { data: { username: 'grand-joueur', password: joueur.password }, headers: { origin: kibotos.base } });
  });
  after(() => context?.close());

  it('voit tous ses classeurs d\'un coup, et en range plusieurs ensemble', async () => {
    await page.goto('/mes-series');
    await page.getByRole('button', { name: 'Ensemble' }).click();
    const livres = page.locator('main section a[href*="vue=classeur"]');
    await livres.first().waitFor();
    assert.equal(await livres.count(), 60);
    await page.getByRole('button', { name: 'Ranger' }).click();
    const choix = page.locator('main section button[aria-pressed]');
    await choix.nth(0).click();
    await choix.nth(4).click();
    await page.getByLabel('Emplacement').fill('Vitrine');
    await page.getByLabel('Format des pages').selectOption({ label: '4 × 4' });
    await page.getByRole('button', { name: 'Appliquer' }).click();
    await page.getByRole('heading', { name: 'Vitrine' }).waitFor();
    const { data } = await client.get('/api/series/tracked');
    const ranges = data.data.flatMap((s) => [s.binder, ...Object.values(s.binders ?? {})]).filter((b) => b?.place === 'Vitrine');
    assert.deepEqual(ranges.map((b) => [b.rows, b.cols]), [[4, 4], [4, 4]]);
  });

  it('prépare sa liste d\'échange, la cherche et la copie', async () => {
    const imported = await client.post('/api/series/import', SERIE);
    const { data } = await client.get(`/api/series/${imported.data.series._id}/deck`);
    await client.patch(`/api/series/${imported.data.series._id}`, { tracked: true, runs: 1 });
    await client.post(`/api/collection/cards/${data.cards[4].id}/increment`, { delta: 3 });
    await page.goto('/carnet');
    await page.getByRole('button', { name: /J.échange/ }).click();
    await page.getByRole('link', { name: /Carte 5/ }).getByText('×2').waitFor();
    assert.match(await page.locator('.tpl-print-only').textContent(), /005 ×2/);
    await page.getByRole('button', { name: /Je cherche/ }).click();
    await page.getByRole('searchbox').fill('carte 12');
    await page.getByText('1 carte à trouver').waitFor();
    assert.equal(await page.locator('main a', { hasText: 'Carte' }).count(), 1);
    assert.deepEqual(errors, []);
  });
});

describe('une page de classeur qui tourne', () => {
  it('garde la page quittée jusqu\'à ce que la feuille retombe, puis la retire', async () => {
    const { client, password } = await kibotos.makeUser('feuilleteur');
    const imported = await client.post('/api/series/import', SERIE);
    const { page, errors, context } = await browser.page(kibotos.base, { ...DESKTOP, reducedMotion: 'no-preference' });
    await context.request.post('/api/auth/login', { data: { username: 'feuilleteur', password }, headers: { origin: kibotos.base } });
    // La page suivante se fait attendre : celle qu'on quitte ne doit ni bouger ni blanchir.
    await page.route(/\/binder\?.*page=2/, async (route) => { await new Promise((r) => { setTimeout(r, 400); }); await route.continue(); });
    await page.goto(`/series/${imported.data.series._id}?vue=classeur`);
    await page.getByTitle(/^001\/012/).waitFor();
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.getByTitle(/^001\/012/).count(), 1);
    assert.equal(await page.locator('[inert]').count(), 0);
    await page.getByTitle(/^010\/012/).waitFor();
    assert.equal(await page.locator('[inert]').getByTitle(/^001\/012/).count(), 1);
    await page.locator('[inert]').first().waitFor({ state: 'detached' });
    assert.equal(await page.getByTitle(/^001\/012/).count(), 0);
    assert.deepEqual(errors, []);
    await context.close();
  });
});
