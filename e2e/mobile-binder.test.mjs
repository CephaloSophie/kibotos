import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { startServer } from '../server/test/helpers.js';
import { openBrowser, PHONE } from './support/browser.mjs';
import { openCollector } from './support/collector.mjs';
import { THEMES } from './support/phone.mjs';

const LYING = { width: PHONE.viewport.height, height: PHONE.viewport.width };
const act = (name) => `[data-act="${name}"]`;

let kibotos;
let browser;
before(async () => { kibotos = await startServer(); browser = await openBrowser(); });
after(async () => { await browser?.close(); await kibotos?.stop(); });

/** Le milieu d'un élément à l'écran, même quand le classeur s'est tourné d'un quart de tour. */
async function centre(page, selector) {
  const box = await page.locator(selector).first().boundingBox();
  return [box.x + box.width / 2, box.y + box.height / 2];
}

/** Les mots des commandes qui sortent de l'écran, ou qui se marchent dessus. */
const cramped = (page) => page.evaluate(() => {
  const words = [...document.querySelector('#kb-livre').shadowRoot.querySelectorAll('.bt span, .rep')].map((el) => ({ el, r: el.getBoundingClientRect() })).filter(({ r }) => r.width);
  const out = words.filter(({ r }) => r.left < 0 || r.top < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5);
  const over = words.filter((a) => words.some((b) => a !== b && a.r.left < b.r.right - 0.5 && b.r.left < a.r.right - 0.5 && a.r.top < b.r.bottom - 0.5 && b.r.top < a.r.bottom - 0.5));
  return [...new Set([...out, ...over])].map(({ el }) => el.textContent);
});

describe('le grand classeur du téléphone', { concurrency: 3 }, () => {
  for (const theme of THEMES) describe(`le thème ${theme}`, { concurrency: false }, () => {
    let t;
    let page;
    const livre = (selector = '.livre') => page.locator(`#kb-livre ${selector}`);
    const pagesShown = () => livre('.page[data-page]').evaluateAll((els) => els.map((el) => Number(el.dataset.page)));
    before(async () => {
      t = await openCollector({ kibotos, browser, theme });
      page = t.page;
      // Quatre pochettes par page : douze cartes font trois pages.
      assert.equal((await t.client.patch(`/api/series/${t.seriesId}`, { binder: { rows: 2, cols: 2 }, accueil: 1 })).status, 200);
      assert.equal((await t.client.post(`/api/collection/cards/${(await t.client.get(`/api/series/${t.seriesId}/deck`)).data.cards[4].id}/increment`, { delta: 4 })).status, 200);
      await page.goto(`/mobile/themes/${theme}/index.html#/classeur/2`);
      await page.reload();
      await page.waitForFunction(() => window.KIBOTOS?.cards?.length && window.KB.classeur && location.hash.startsWith('#/classeur/2'));
    });
    after(() => t?.context.close());

    it('ouvre deux pages quand le téléphone se couche, une quand il se redresse', async () => {
      await page.setViewportSize(LYING);
      await livre('.livre--pret').waitFor();
      assert.deepEqual(await pagesShown(), [2, 3]);
      assert.deepEqual(await cramped(page), []);
      await page.setViewportSize(PHONE.viewport);
      await livre().waitFor({ state: 'detached' });
      assert.match(page.url(), /#\/classeur\/2$/);
    });

    it('se couche d’une icône sans tourner le téléphone, et se redresse de même', async () => {
      await page.locator('[data-kb="livre"]:visible').click();
      await livre('.livre--pret').waitFor();
      await page.waitForFunction(() => document.querySelector('#kb-livre').shadowRoot.querySelector('.livre').style.transform.includes('90deg'));
      assert.deepEqual(await pagesShown(), [2, 3]);
      assert.deepEqual(await cramped(page), []);
      await page.touchscreen.tap(...await centre(page, `#kb-livre ${act('pose')}`));
      await page.waitForFunction(() => document.querySelector('#kb-livre').shadowRoot.querySelector('.livre').dataset.pages === '1');
      assert.deepEqual(await pagesShown(), [2]);
      assert.deepEqual(await cramped(page), []);
    });

    it('laisse retomber une feuille tirée vite, puis tenue immobile', async () => {
      const [x, y] = await centre(page, '#kb-livre .page');
      await page.mouse.move(x + 90, y);
      await page.mouse.down();
      await page.mouse.move(x + 30, y, { steps: 4 });
      await page.waitForTimeout(200);
      await page.mouse.up();
      await page.waitForTimeout(700);
      assert.match(page.url(), /#\/classeur\/2$/);
      assert.deepEqual(await pagesShown(), [2]);
    });

    it('tourne la page au doigt', async () => {
      const [x, y] = await centre(page, '#kb-livre .page');
      await page.mouse.move(x + 90, y);
      await page.mouse.down();
      await page.mouse.move(x - 130, y + 4, { steps: 6 });
      await page.mouse.up();
      await livre('.page[data-page="3"]').waitFor();
      assert.match(page.url(), /#\/classeur\/3$/);
    });

    it('trouve une carte, la prend en main et dit combien il y en a', async () => {
      await livre(act('trouver')).click();
      await livre('input[type="search"]').fill('5');
      await livre('[data-aller]').first().click();
      await livre('.page[data-page="2"]').waitFor();
      await livre('[data-carte="5"]').click();
      await livre('.main__n').waitFor();
      assert.match(await livre('.main__n').innerText(), /×4[\s\S]*2 en trop/);
      await livre(act('carte-plus')).click();
      await livre('.main__n b', { hasText: '×5' }).waitFor();
      await page.waitForFunction(() => window.KIBOTOS.cards.find((c) => c.index === 5).qtyTotale === 5);
      assert.equal((await t.carte(5)).quantite, 5);
      await livre(act('carte-fermer')).click();
      await livre('.main').waitFor({ state: 'detached' });
    });

    it('n’éclaire que ce qui manque, ou que ce qui est en trop', async () => {
      await livre(act('filtre')).click();
      assert.equal(await livre('.po--efface').count(), 0, 'il manque un tirage à la carte 5 : rien ne s’éteint');
      await livre(act('filtre')).click();
      assert.deepEqual(await livre('.po[data-carte]:not(.po--efface)').evaluateAll((els) => els.map((el) => el.dataset.carte)), ['5']);
      await livre(act('filtre')).click();
      assert.equal(await livre('.po--efface').count(), 0);
    });

    it('range une carte à la main, et le serveur la garde là', async () => {
      await livre(act('plus')).click();
      await livre(act('volet-ranger')).click();
      const cartes = () => livre('.po').evaluateAll((els) => els.map((el) => Number(el.dataset.carte)));
      assert.deepEqual(await cartes(), [5, 6, 7, 8]);
      await livre('[data-carte="5"]').click();
      await livre('.po--tenue').waitFor();
      const saved = page.waitForResponse((r) => r.url().endsWith('/binder/arrange'));
      await livre('[data-carte="8"]').click();
      assert.equal((await saved).status(), 200);
      assert.deepEqual(await cartes(), [8, 6, 7, 5]);
      const { data } = await t.client.get(`/api/series/${t.seriesId}/binder?page=2&spread=1`);
      assert.deepEqual(data.slots[0].cards.map((c) => c.index), [8, 6, 7, 5]);
      await livre(act('ranger-fini')).click();
      await livre(act('fermer')).click();
      await livre().waitFor({ state: 'detached' });
    });

    it('se range à la main depuis « Ce classeur » aussi', async () => {
      const feuille = page.locator('#kb-systeme');
      await page.evaluate(() => window.KB.aller('reglages-classeur'));
      await feuille.getByText('Comment je range mes cartes').click();
      await feuille.getByRole('button', { name: 'Déplacer des cartes à la main' }).click();
      await livre(act('ranger-fini')).click();
      await livre(act('fermer')).click();
      await livre().waitFor({ state: 'detached' });
      assert.deepEqual(t.errors, []);
    });
  });
});
