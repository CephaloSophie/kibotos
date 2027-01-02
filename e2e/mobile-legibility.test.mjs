import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { startServer } from '../server/test/helpers.js';
import { openBrowser } from './support/browser.mjs';
import { openCollector } from './support/collector.mjs';
import { openLegibility } from './support/legibility.mjs';
import { THEMES, themeReady } from './support/phone.mjs';

const FORMATS = {
  'un petit téléphone': { width: 360, height: 640 },
  'un téléphone debout': { width: 390, height: 844 },
  'un téléphone couché': { width: 844, height: 390 },
  'une tablette': { width: 820, height: 1180 },
};
const SCREENS = ['accueil', 'classeur/1', 'classeurs', 'cartes', 'carte/2', 'ajout'];
/** Les écrans du noyau, habillés par le thème ; un format suffit, leur colonne ne change pas. */
const SHEETS = ['reglages', 'catalogue', 'historique', 'reglages-classeur', 'choisir-classeur', 'ceder:2', 'tous-les-classeurs', 'carnet'];

let kibotos;
let browser;
let legibility;
before(async () => { kibotos = await startServer(); browser = await openBrowser(); legibility = await openLegibility(browser); });
after(async () => { await legibility?.close(); await browser?.close(); await kibotos?.stop(); });

describe('tout se lit et tout se touche', { concurrency: 3 }, () => {
  for (const theme of THEMES) describe(`le thème ${theme}`, { concurrency: false }, () => {
    let t;
    before(async () => {
      t = await openCollector({ kibotos, browser, theme, title: '30ᵉ Anniversaire' });
      const { data } = await t.client.get(`/api/series/${t.seriesId}/deck`);
      const lines = data.cards.slice(0, 7).map((c, i) => ({ cardId: c.id, quantity: i % 3 + 1 }));
      const added = await t.client.post('/api/collection/batches', { lines });
      assert.equal(added.status, 201, added.text);
    });
    after(() => t?.context.close());

    /** L'écran repart d'une page neuve : une feuille ou un grand classeur ouvert y resterait. */
    const open = async (hash) => {
      await t.page.goto('about:blank');
      await t.page.goto(`/mobile/themes/${theme}/index.html#/${hash}`);
      await themeReady(t.page);
      await t.page.waitForTimeout(200);
    };

    for (const screen of SCREENS) it(`sur l'écran ${screen}`, async () => {
      const found = {};
      await t.page.setViewportSize(FORMATS['un petit téléphone']);
      await open(screen);
      for (const [format, viewport] of Object.entries(FORMATS)) {
        await t.page.setViewportSize(viewport);
        await t.page.waitForTimeout(200);
        const defects = [...await legibility.defects(t.page), ...await legibility.buriedAtEnd(t.page)];
        if (defects.length) found[format] = defects;
      }
      assert.deepEqual(found, {});
    });

    it('dans le grand classeur, couché puis debout', async () => {
      const found = {};
      for (const format of ['un téléphone couché', 'un téléphone debout']) {
        await t.page.setViewportSize(FORMATS[format]);
        await open('classeur/1');
        await t.page.evaluate(() => window.KB.aller('livre'));
        await t.page.waitForTimeout(500);
        const defects = await legibility.defects(t.page);
        if (defects.length) found[format] = defects;
      }
      assert.deepEqual(found, {});
    });

    it('dans chaque écran commun', async () => {
      await t.page.setViewportSize(FORMATS['un téléphone debout']);
      const found = {};
      for (const sheet of SHEETS) {
        await open(sheet === 'ceder:2' ? 'carte/2' : 'accueil');
        await t.page.evaluate((code) => window.KB.aller(code), sheet);
        await t.page.waitForTimeout(450);
        const defects = await legibility.defects(t.page);
        if (defects.length) found[sheet] = defects;
      }
      assert.deepEqual(found, {});
    });
  });
});
