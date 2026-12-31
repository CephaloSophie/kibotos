import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { startServer } from '../server/test/helpers.js';
import { openBrowser, PHONE } from './support/browser.mjs';
import { fakeNativeCamera, overflow, themeReady } from './support/phone.mjs';

const THEMES = ['arcade', 'craft', 'electrique', 'feu', 'mer', 'plante', 'sable'];
const ECRANS = ['accueil', 'series', 'classeurs', 'classeur/1', 'cartes', 'carte/1', 'ajout'];

const NOMS = ['Aube', 'Brume', 'Cendre', 'Dune', 'Écume', 'Fougère', 'Givre', 'Houle', 'Ivoire', 'Jade', 'Kaolin', 'Lagune'];
const SERIE = {
  series: { name: 'Série d’essai', code: 'ESS', setNumber: '012', totalCards: 12, goals: [{ key: 'principal', cards: '1-10' }, { key: 'master', cards: '*', versions: ['Standard', 'Reverse'] }] },
  cards: NOMS.map((name, i) => ({ number: `${String(i + 1).padStart(3, '0')}/012`, name, priceEur: 1, versions: ['Standard', 'Reverse'] })),
};

let kibotos;
let browser;
before(async () => { kibotos = await startServer(); browser = await openBrowser(); });
after(async () => { await browser?.close(); await kibotos?.stop(); });

/** Un collectionneur neuf, sa série, et le thème ouvert sur elle. */
async function ouvrir(theme) {
  const { client, password } = await kibotos.makeUser(`joueur-${theme}`);
  const importee = await client.post('/api/series/import', SERIE);
  assert.equal(importee.status, 201, importee.text);
  const serie = importee.data.series._id;
  assert.equal((await client.patch(`/api/series/${serie}`, { tracked: true, runs: 2, goal: 'master' })).status, 200);

  const { page, context, errors } = await browser.page(kibotos.base, PHONE);
  await context.request.post('/api/auth/login', { data: { username: `joueur-${theme}`, password }, headers: { origin: kibotos.base } });
  await page.goto(`/mobile/themes/${theme}/index.html#/accueil`);
  await themeReady(page);

  const carte = async (position) => {
    const { data } = await client.get(`/api/series/${serie}/deck`);
    const c = data.cards.find((x) => x.index === position);
    return { quantite: c.qty, tirages: c.held ?? {} };
  };
  const aller = async (ecran) => {
    await page.evaluate((hash) => { window.location.hash = hash; }, `#/${ecran}`);
    await page.waitForTimeout(250);
  };
  return { page, context, errors, carte, aller };
}

describe('l’application mobile', { concurrency: 3 }, () => {
  for (const theme of THEMES) describe(`le thème ${theme}`, { concurrency: false }, () => {
    let t;
    before(async () => { t = await ouvrir(theme); });
    after(() => t?.context.close());

    it('ouvre chaque écran sans erreur ni débordement', async () => {
      for (const ecran of ECRANS) {
        await t.aller(ecran);
        assert.ok(await overflow(t.page) <= 0, `#/${ecran} dépasse de l'écran`);
      }
      assert.deepEqual(t.errors, []);
    });

    it('ouvre ses réglages, jusqu’aux licences', async () => {
      await t.page.evaluate(() => window.KB.reglages());
      await t.page.getByRole('button', { name: 'Licences des logiciels et des polices' }).click();
      await t.page.getByText('SIL Open Font License 1.1').click();
      await t.page.getByText('SIL OPEN FONT LICENSE Version 1.1').waitFor();
      assert.ok(await overflow(t.page) <= 0);
      await t.page.evaluate(() => window.KB.fermerFeuille());
    });

    it('range les classeurs dans la bibliothèque, un livre au centre', async () => {
      await t.aller('classeurs');
      await t.page.locator('.est-centre').first().waitFor();
      assert.equal(await t.page.locator('[data-kb-livre]').count(), 2, 'une série faite deux fois : deux classeurs');
      assert.equal(await t.page.locator('.est-centre').count(), 1);
    });

    it('ajoute un lot au clavier, une reverse comprise', async () => {
      await t.aller('ajout');
      const champ = t.page.locator('[data-kb-champ] input');
      for (const numero of ['4', '7']) { await champ.fill(numero); await champ.press('Enter'); }
      const tirage = t.page.locator('[data-kb="tirage-lot:7"]');
      assert.equal(await tirage.innerText(), 'Standard');
      await tirage.click();
      assert.equal(await tirage.innerText(), 'Reverse');
      await t.page.locator('button:visible', { hasText: /Valider/ }).last().click();
      await t.page.waitForFunction(() => window.KIBOTOS.cards.find((c) => c.index === 7).tirages?.Reverse === 1);
      assert.deepEqual(await t.carte(4), { quantite: 1, tirages: { Standard: 1 } });
      assert.deepEqual(await t.carte(7), { quantite: 1, tirages: { Reverse: 1 } });
    });

    it('n’ouvre pas la caméra sans accord, puis lit une carte et son tirage', async () => {
      const viseur = t.page.locator('.kb-lecteur-hote');
      await t.page.evaluate(fakeNativeCamera);
      await t.page.evaluate(() => window.KB.lecteur.ouvrir());
      await t.page.getByRole('button', { name: 'Refuser' }).click();
      await t.page.locator('[data-kb-champ] input:focus').waitFor();
      assert.equal(await viseur.count(), 0, 'refusée, la caméra reste fermée');

      await t.page.evaluate(() => { window.KB.lecteur.accorder(true); window.KB.lecteur.ouvrir(); });
      await viseur.waitFor({ state: 'attached' });
      await t.page.waitForFunction(() => window.KBLecteur?.actif() && window.KBLecteur.diagnostic());
      await t.page.waitForTimeout(400);
      await t.page.evaluate(() => window.montrer('Houle', 'ESSFR 008/012'));
      await t.page.getByRole('radio', { name: 'Reverse' }).click();
      await t.page.getByRole('button', { name: 'Confirmer' }).click();
      await t.page.locator('.valider-lot').click();
      await t.page.waitForFunction(() => window.KIBOTOS.cards.find((c) => c.index === 8).tirages?.Reverse === 1);
      assert.deepEqual(await t.carte(8), { quantite: 1, tirages: { Reverse: 1 } });
      await t.page.evaluate(() => window.KB.lecteur.fermer());
      await viseur.waitFor({ state: 'detached' });
    });

    it('dit la carte finie quand ses deux tirages y sont, et ramène au classeur', async () => {
      await t.aller('classeur/1');
      const marque = t.page.locator('[data-kb-manque="7"]:visible');
      await marque.first().waitFor();
      await t.page.locator('a[href="#/carte/7"]:visible').first().click();
      await t.page.waitForURL(/#\/carte\/7/);
      await t.page.locator('[data-kb="tirages:7"]').first().click();
      await t.page.getByRole('button', { name: 'J’en ai un de plus' }).first().click();
      await t.page.waitForFunction(() => window.KIBOTOS.cards.find((c) => c.index === 7).qtyTotale === 2);
      await t.page.evaluate(() => window.KB.fermerFeuille());
      // Arcade revient par le bouton B de sa manette, les autres par un lien sur la fiche.
      await t.page.locator(theme === 'arcade' ? '#btnB' : '[data-kb="retour"]:visible').first().click();
      await t.page.waitForURL(/#\/classeur\/1$/);
      await marque.first().waitFor({ state: 'detached' });
      assert.deepEqual(t.errors, []);
    });
  });
});
