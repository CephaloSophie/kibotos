import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { startServer } from '../server/test/helpers.js';
import { openBrowser } from './support/browser.mjs';
import { openCollector } from './support/collector.mjs';
import { fillLibrary } from './support/library.mjs';
import { THEMES, themeReady } from './support/phone.mjs';

let kibotos;
let browser;
before(async () => { kibotos = await startServer(); browser = await openBrowser(); });
after(async () => { await browser?.close(); await kibotos?.stop(); });

describe('quatre-vingt-deux classeurs sur un téléphone', { concurrency: 3 }, () => {
  for (const theme of THEMES) describe(`le thème ${theme}`, { concurrency: false }, () => {
    let t;
    let page;
    let coffrets;
    const mur = (selector) => page.locator(`#kb-mur ${selector}`);
    const groupes = () => mur('.mur-zone h2 span').allTextContents();
    const combien = (n) => page.waitForFunction((x) => document.querySelector('#kb-mur')?.shadowRoot.querySelectorAll('.mur-livre').length === x, n);
    before(async () => {
      t = await openCollector({ kibotos, browser, theme, room: true });
      page = t.page;
      coffrets = await fillLibrary({ client: t.client, count: 4 });
      assert.equal((await t.client.patch(`/api/series/${coffrets[1]}`, { runLabels: { 7: 'Boîte écarlate' }, binder: { place: 'Bureau' } })).status, 200);
      await page.reload();
      await themeReady(page);
      await t.aller('classeurs');
    });
    after(() => t?.context.close());

    it('garde un rayon court, et montre tout sur le mur', async () => {
      await page.locator('[data-kb-livre]').first().waitFor();
      assert.equal(await page.locator('[data-kb-livre]').count(), 60);
      assert.match(await page.locator('.kb-suite').textContent(), /\+22/);
      await page.locator('[data-kb="tous-les-classeurs"]:not(.kb-suite)').tap();
      await combien(82);
      assert.deepEqual(await groupes(), ['Bureau', 'Sans emplacement']);
      const defects = await page.evaluate(() => {
        const root = document.querySelector('#kb-mur').shadowRoot;
        const seen = [...root.querySelectorAll('button, select, input, h1, h2, .mur-livre b, .mur-livre span')].filter((el) => el.getBoundingClientRect().width > 1);
        return seen.filter((el) => Number.parseFloat(getComputedStyle(el).fontSize) < 11 || (el.matches('button, select, input') && el.getBoundingClientRect().height < 40)
          || (!el.closest('.mur-sauts') && (el.getBoundingClientRect().left < 0 || el.getBoundingClientRect().right > innerWidth + 0.5))).map((el) => el.outerHTML.slice(0, 90));
      });
      assert.deepEqual(defects, []);
    });

    it('retrouve un classeur à son nom, sans accent', async () => {
      await mur('input').fill('ecarlate');
      await combien(1);
      assert.equal(await mur('.mur-livre b').textContent(), 'Boîte écarlate');
      await mur('input').fill('');
      await combien(82);
    });

    it('en range plusieurs d\'un coup, après un appui long', async () => {
      await mur('.mur-livre').nth(1).click({ delay: 600 });
      await mur('.mur-choix b').getByText('1 choisi').waitFor();
      await mur('.mur-livre').nth(2).tap();
      await mur('[data-act="regler"]').tap();
      await page.locator('#kb-systeme input[aria-label="Où sont-ils rangés ?"]').fill('Salon');
      await page.locator('#kb-systeme .pied-colle button').tap();
      await page.waitForFunction(() => [...document.querySelector('#kb-mur').shadowRoot.querySelectorAll('h2 span')].some((h) => h.textContent === 'Salon'));
      assert.deepEqual(await groupes(), ['Bureau', 'Salon', 'Sans emplacement']);
      const { data } = await t.client.get('/api/series/tracked');
      const places = data.data.flatMap((s) => [s.binder?.place, ...Object.values(s.binders ?? {}).map((b) => b.place)]).filter((p) => p === 'Salon');
      assert.equal(places.length, 2);
    });

    it('ouvre celui qu\'on touche, au bon niveau', async () => {
      await mur('input').fill('ecarlate');
      await combien(1);
      await Promise.all([page.waitForEvent('load'), mur('.mur-livre').tap()]);
      await themeReady(page);
      assert.deepEqual(await page.evaluate(() => [window.KIBOTOS.currentSeriesId, window.KIBOTOS.niveau, window.location.hash]), [coffrets[1], 7, '#/classeur/1']);
      assert.deepEqual(t.errors, []);
    });
  });
});
