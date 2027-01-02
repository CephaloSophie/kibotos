import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { ANCRES } from '../client/src/vitrine/classeur/ordre.js';
import { startServer } from '../server/test/helpers.js';
import { DESKTOP, openBrowser } from './support/browser.mjs';
import { visitShowcase, vitrineDefects } from './support/showcase.mjs';

const TOUCH = { hasTouch: true, isMobile: true };
const FORMATS = {
  'ordinateur': DESKTOP,
  'petit ordinateur': { viewport: { width: 1024, height: 700 } },
  'téléphone, barres du navigateur affichées': { viewport: { width: 390, height: 664 }, ...TOUCH },
  'petit téléphone': { viewport: { width: 360, height: 640 }, ...TOUCH },
  'tablette debout': { viewport: { width: 820, height: 1180 }, ...TOUCH },
};

let kibotos;
let browser;
before(async () => { kibotos = await startServer(); browser = await openBrowser(); });
after(async () => { await browser?.close(); await kibotos?.stop(); });

describe('chaque page de la vitrine se lit en entier', { concurrency: true }, () => {
  for (const [nom, appareil] of Object.entries(FORMATS)) {
    it(nom, async () => {
      const defauts = [];
      await Promise.all(['fr', 'en'].map(async (langue) => {
        const { page, context, errors } = await visitShowcase(browser, kibotos.base, appareil, '', langue);
        for (const ancre of Object.values(ANCRES)) {
          await page.evaluate((a) => { window.location.hash = a; }, ancre);
          await page.waitForTimeout(260);
          const vus = await vitrineDefects(page, { touch: !!appareil.hasTouch });
          defauts.push(...vus.map((d) => `${langue} ${ancre || 'couverture'} : ${d}`));
        }
        defauts.push(...errors);
        await context.close();
      }));
      assert.deepEqual(defauts, []);
    });
  }
});
