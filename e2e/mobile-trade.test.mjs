import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { startServer } from '../server/test/helpers.js';
import { openBrowser, PHONE } from './support/browser.mjs';
import { openCollector } from './support/collector.mjs';
import { fakeNativeCamera, THEMES, themeReady } from './support/phone.mjs';

const LYING = { width: PHONE.viewport.height, height: PHONE.viewport.width };

let kibotos;
let browser;
before(async () => { kibotos = await startServer(); browser = await openBrowser(); });
after(async () => { await browser?.close(); await kibotos?.stop(); });

/** Ce qui se lit mal dans le carnet : texte trop petit, cible trop étroite, mot hors de l'écran. */
const defects = (page) => page.evaluate(() => {
  const root = document.querySelector('#kb-carnet').shadowRoot;
  const seen = (el) => el.getBoundingClientRect().width > 0;
  const small = [...root.querySelectorAll('*')].filter((el) => seen(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && Number.parseFloat(getComputedStyle(el).fontSize) < 12);
  const narrow = [...root.querySelectorAll('button, select, input')].filter((el) => seen(el) && el.getBoundingClientRect().height < 40);
  const out = [...root.querySelectorAll('button, select, h1, h2, .cn-etat span')].filter((el) => seen(el) && (el.getBoundingClientRect().left < 0 || el.getBoundingClientRect().right > innerWidth + 0.5));
  return [...small, ...narrow, ...out].map((el) => el.outerHTML.slice(0, 80));
});

describe('à une table d’échange, téléphone en main', { concurrency: 3 }, () => {
  for (const theme of THEMES) describe(`le thème ${theme}`, { concurrency: false }, () => {
    let t;
    let page;
    const carnet = (selector) => page.locator(`#kb-carnet ${selector}`);
    const feuille = (selector) => page.locator(`#kb-systeme ${selector}`);
    const viseur = (selector) => page.locator(`.kb-lecteur-hote ${selector}`);
    const noms = () => carnet('.cn-carte__texte b').allTextContents();
    before(async () => {
      t = await openCollector({ kibotos, browser, theme });
      page = t.page;
      // Faite deux fois : cinq Écume, dont deux en trop ; une Aube ; le reste manque.
      const { cards } = (await t.client.get(`/api/series/${t.seriesId}/deck`)).data;
      assert.equal((await t.client.patch(`/api/series/${t.seriesId}`, { goal: null })).status, 200);
      for (const [position, delta] of [[5, 5], [1, 1]]) {
        assert.equal((await t.client.post(`/api/collection/cards/${cards[position - 1].id}/increment`, { delta })).status, 200);
      }
      await page.reload();
      await themeReady(page);
    });
    after(() => t?.context.close());

    it('dit d’un coup d’œil si l’on a la carte, sans rien ajouter', async () => {
      await page.evaluate(fakeNativeCamera);
      await page.evaluate(() => { window.KB.lecteur.accorder(true); window.KB.aller('verifier'); });
      await viseur('.viseur[data-mode="verifier"]').waitFor();
      await page.waitForFunction(() => /12 cartes de 1 série/.test(document.querySelector('.kb-lecteur-hote')?.shadowRoot?.querySelector('.panneau')?.textContent ?? ''));

      await page.evaluate(() => window.montrer('Écume', 'ESS FR 005/012'));
      await viseur('.viseur[data-etat="la"]').waitFor();
      assert.match(await viseur('.panneau').innerText(), /Écume[\s\S]*×5[\s\S]*3 à échanger/);
      await page.evaluate(() => window.montrer('Brume', 'ESS FR 002/012'));
      await viseur('.viseur[data-etat="manque"]').waitFor();
      assert.match(await viseur('.panneau').innerText(), /Brume[\s\S]*manque/i);

      assert.equal(await viseur('.plateau').isVisible(), false);
      assert.deepEqual([(await t.carte(5)).quantite, (await t.carte(2)).quantite], [5, 0]);
      await page.evaluate(() => window.KBLecteur.fermer());
      assert.deepEqual(t.errors, []);
    });

    it('range ce qui manque et ce qui s’échange, et retrouve une carte en un chiffre', async () => {
      await page.evaluate(() => window.KB.aller('carnet'));
      await carnet('.cn-carte').first().waitFor();
      assert.equal((await noms()).length, 11);
      assert.deepEqual(await defects(page), []);
      await carnet('input').fill('7');
      await page.waitForFunction(() => document.querySelector('#kb-carnet').shadowRoot.querySelectorAll('.cn-carte').length === 1);
      assert.deepEqual(await noms(), ['Givre']);
      await carnet('input').fill('');
      await carnet('[data-onglet="echange"]').tap();
      assert.deepEqual(await noms(), ['Écume']);
      assert.match(await carnet('.cn-carte__n b').textContent(), /^[×x]3$/i);
      await page.setViewportSize(LYING);
      assert.deepEqual(await defects(page), []);
      await page.setViewportSize(PHONE.viewport);
    });

    it('note un échange, que la collection reprend en se refermant', async () => {
      await carnet('.cn-carte').first().tap();
      await carnet('[data-act="echanger"]').tap();
      await feuille('[data-cote="recoit"]').tap();
      await feuille('.echange__choisir input').fill('houle');
      await feuille('[data-prendre]').filter({ hasText: 'Houle' }).tap();
      await feuille('.echange__fin .bouton:not([disabled])').tap();
      await page.waitForFunction(() => /J’échange 1/.test(document.querySelector('#kb-carnet')?.shadowRoot?.textContent ?? ''));
      assert.deepEqual([(await t.carte(5)).quantite, (await t.carte(8)).quantite], [4, 1]);
      await Promise.all([page.waitForEvent('load'), carnet('[data-act="fermer"]').tap()]);
      await themeReady(page);
      assert.equal(await page.evaluate(() => window.KIBOTOS.cards[7].qty), 1);
    });

    it('se lit encore quand le réseau tombe, et le dit', async () => {
      await t.context.route('**/api/**', (route) => route.abort());
      await page.evaluate(() => window.KB.aller('carnet'));
      await page.waitForFunction(() => /hors ligne/.test(document.querySelector('#kb-carnet')?.shadowRoot?.querySelector('.cn-quand')?.textContent ?? ''));
      await carnet('[data-onglet="tout"]').tap();
      assert.equal((await noms()).length, 12);
      await t.context.unroute('**/api/**');
      await page.evaluate(() => window.KB.carnet.retour());
      assert.equal(await page.locator('#kb-carnet').count(), 0);
      assert.deepEqual(t.errors, []);
    });
  });
});
