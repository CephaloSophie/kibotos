import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { startServer } from '../server/test/helpers.js';
import { openBrowser } from './support/browser.mjs';
import { openCollector } from './support/collector.mjs';
import { gestures } from './support/gestures.mjs';
import { THEMES } from './support/phone.mjs';

/** Où mène chaque entrée du menu : quatre écrans, quatre outils. */
const DESTINATIONS = [['Mes séries', 'series'], ['Mes classeurs', 'classeurs'], ['Mes cartes', 'cartes'], ['Accueil', 'accueil']];
const OUTILS = ['Vérifier une carte', 'Carnet d’échange', 'Catalogue des séries', 'Réglages'];

let kibotos;
let browser;
before(async () => { kibotos = await startServer(); browser = await openBrowser(); });
after(async () => { await browser?.close(); await kibotos?.stop(); });

describe('chaque fonction, dans chaque thème', { concurrency: 3 }, () => {
  for (const theme of THEMES) describe(`le thème ${theme}`, { concurrency: false }, () => {
    let t;
    let geste;
    const cartesVisibles = () => t.page.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="#/carte/"]')]
      .filter((e) => e.getBoundingClientRect().width > 30)
      .map((e) => Number(e.getAttribute('href').match(/carte\/(\d+)/)[1])))].sort((a, b) => a - b));

    before(async () => {
      t = await openCollector({ kibotos, browser, theme });
      geste = gestures(t.page, theme);
      const { data } = await t.client.get(`/api/series/${t.seriesId}/deck`);
      const lot = await t.client.post('/api/collection/batches', { lines: [[1, 3], [2, 1], [5, 2]].map(([n, quantity]) => ({ cardId: data.cards[n - 1].id, quantity })) });
      assert.equal(lot.status, 201, lot.text);
      assert.equal((await t.client.patch(`/api/series/${t.seriesId}`, { goal: null })).status, 200);
      await t.recharger();
    });
    after(() => t?.context.close());

    it('mène partout depuis son menu', async () => {
      for (const [nom, ecran] of DESTINATIONS) {
        await t.aller(ecran === 'accueil' ? 'cartes' : 'accueil');
        await geste.ouvrirMenu();
        await geste.entreeDuMenu(nom).click();
        await t.page.waitForFunction((e) => window.location.hash.startsWith(`#/${e}`), ecran);
      }
      await t.aller('accueil');
      await geste.ouvrirMenu();
      if (theme === 'feu') await geste.bouton(/^Atelier/).click();
      for (const outil of OUTILS) await geste.entreeDuMenu(outil).waitFor();
      await geste.entreeDuMenu('Réglages').click();
      await t.page.getByRole('dialog', { name: 'Réglages' }).waitFor();
      await t.page.evaluate(() => window.KB.fermerFeuille());
    });

    it('cherche et filtre ses cartes', async () => {
      await t.aller('cartes');
      const champ = t.page.locator('input:visible').first();
      await champ.fill('Givre');
      await t.page.waitForTimeout(350);
      assert.deepEqual(await cartesVisibles(), [7]);
      await champ.fill('');
      await t.page.waitForTimeout(350);
      assert.equal((await cartesVisibles()).length, 12);
      await geste.filtrerManquantes();
      await t.page.waitForTimeout(350);
      assert.deepEqual(await cartesVisibles(), [3, 4, 6, 7, 8, 9, 10, 11, 12]);
      await t.page.keyboard.press('Escape');
    });

    it('met une carte en favori, puis un exemplaire de plus', async () => {
      await t.aller('carte/2');
      await geste.bouton(/^Favori/).click();
      await geste.bouton(/Ajouter un exemplaire/).click();
      await t.jusqua(async () => (await t.carte(2)).quantite === 2);
      const favoris = async () => (await t.client.get('/api/favorites')).data.data.reduce((n, f) => n + f.cards, 0);
      await t.jusqua(async () => await favoris() === 1);
    });

    it('donne un double, puis l’annule dans l’historique', async () => {
      await t.aller('carte/1');
      await geste.bouton(/^Échanger, donner, vendre/).click();
      const ceder = t.page.getByRole('dialog', { name: 'Céder cette carte' });
      await ceder.getByRole('radio', { name: /^Donner/ }).click();
      await ceder.getByRole('button', { name: 'Vérifier' }).click();
      await ceder.getByRole('button', { name: 'Confirmer' }).click();
      await t.jusqua(async () => (await t.carte(1)).quantite === 2);
      await ceder.waitFor({ state: 'detached' });
      await t.pret();
      await t.aller('cartes');
      await geste.bouton(/^Historique/).click();
      const historique = t.page.getByRole('dialog', { name: 'Historique' });
      await historique.getByRole('tab', { name: 'Échanges et sorties' }).click();
      await historique.getByRole('button', { name: 'Annuler', exact: true }).click();
      await historique.getByRole('button', { name: 'Remettre comme avant ?' }).click();
      await t.jusqua(async () => (await t.carte(1)).quantite === 3);
      await t.recharger();
    });

    it('tourne les pages du classeur et va à celle qu’on choisit', async () => {
      await t.aller('classeur/1');
      await geste.bouton(/^Page suivante/).click();
      await t.page.waitForURL(/#\/classeur\/2/);
      await geste.bouton(/^Page précédente/).click();
      await t.page.waitForURL(/#\/classeur\/1/);
      await geste.ouvrirPages();
      await geste.bouton(/^Page 2[ ,]/).click();
      await t.page.waitForURL(/#\/classeur\/2/);
    });

    it('marque un classeur en favori et ne montre plus que lui', async () => {
      await t.aller('classeurs');
      const livres = t.page.locator('[data-kb-livre]');
      await livres.first().waitFor();
      assert.equal(await livres.count(), 2);
      await t.page.locator('[data-kb^="favori:"]:visible').first().click();
      await t.jusqua(async () => (await t.client.get('/api/series?tracked=1')).data.data.some((s) => s.user?.starred?.length === 1 || s.starred?.length === 1));
      await geste.bouton(/^Favoris/).click();
      await t.page.waitForFunction(() => document.querySelectorAll('[data-kb-livre]').length === 1);
      assert.deepEqual(t.errors, []);
    });
  });
});
