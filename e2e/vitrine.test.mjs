import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { startServer } from '../server/test/helpers.js';
import { DESKTOP, openBrowser, PHONE } from './support/browser.mjs';
import { swipe, visitShowcase } from './support/showcase.mjs';

let kibotos;
let browser;
before(async () => { kibotos = await startServer(); browser = await openBrowser(); });
after(async () => { await browser?.close(); await kibotos?.stop(); });

const visiter = (...ou) => visitShowcase(browser, kibotos.base, ...ou);
const ancreDe = (page) => page.evaluate(() => window.location.hash.slice(1));

describe('la vitrine sur ordinateur', () => {
  it('s’ouvre fermée, sans charger une seule animation, et se feuillette au clavier, au bouton et par ses intercalaires', async () => {
    const { page, errors, context, fichiers } = await visiter(DESKTOP);
    await page.getByRole('heading', { name: /votre vrai classeur/i }).waitFor();
    await page.waitForLoadState('networkidle');
    assert.deepEqual(fichiers.filter((f) => f.endsWith('.mp4')), []);

    await page.getByRole('button', { name: 'Ouvrir le classeur' }).click();
    await page.waitForURL(/#(entrer|bienvenue)$/);
    await page.locator('body').press('ArrowRight');
    await page.waitForURL(/#(classeurs|page-complete)$/);
    await page.getByRole('button', { name: /Thèmes/ }).first().click();
    await page.waitForURL(/#(themes|demonstration)$/);
    assert.deepEqual(errors, []);
    await context.close();
  });

  it('on sort une carte, on la range, et l’on finit la page à trous', async () => {
    const { page, errors, context } = await visiter(DESKTOP, 'classeurs');
    await page.getByRole('button', { name: /^Sortir Évoli/ }).click();
    const carte = page.getByRole('dialog', { name: 'Évoli' });
    await carte.waitFor();
    await page.keyboard.press('Escape');
    await carte.waitFor({ state: 'hidden' });
    assert.match(await ancreDe(page), /^(classeurs|page-complete)$/);

    await page.getByText('Il en manque 3').waitFor();
    for (const reste of [3, 2, 1]) {
      const vides = page.getByRole('button', { name: /dans la pochette vide$/ });
      assert.equal(await vides.count(), reste);
      await vides.first().click();
    }
    await page.getByText('Neuf sur neuf').waitFor();
    assert.deepEqual(errors, []);
    await context.close();
  });

  it('chaque thème a son animation, debout et couché, sur les deux séries', async () => {
    const { page, errors, context } = await visiter(DESKTOP, 'themes');
    const film = page.locator('.demo video');
    const vus = new Set();
    for (const theme of ['Mer', 'Feu', 'Arcade', 'Plante', 'Craft', 'Électrique', 'Sable']) {
      await page.getByRole('button', { name: `Voir le thème ${theme}` }).click();
      await page.locator('.demo__theme').filter({ hasText: theme }).waitFor();
      vus.add(await film.getAttribute('src'));
    }
    await page.getByRole('button', { name: '30ᵉ Anniversaire' }).click();
    vus.add(await film.getAttribute('src'));
    assert.equal(vus.size, 8);

    await page.getByRole('button', { name: 'Coucher le téléphone' }).click();
    const couche = page.getByRole('dialog').locator('video');
    await couche.waitFor();
    assert.ok(await couche.evaluate((v) => v.videoWidth === 0 || v.videoWidth > v.videoHeight));
    const { x, width } = await page.locator('dialog .telephone').boundingBox();
    assert.ok(x >= 0 && x + width <= 1440 && width > 1200, `le téléphone couché tient dans l’écran : ${x}, ${width}`);
    await page.getByRole('button', { name: 'Fermer' }).click();
    await page.getByRole('dialog').waitFor({ state: 'hidden' });
    assert.deepEqual(errors, []);
    await context.close();
  });
});

describe('la feuille', () => {
  it('suit la souris, retombe si on la lâche trop tôt, tourne si on la mène au bout', async () => {
    const { page, errors, context } = await visiter({ ...DESKTOP, reducedMotion: 'no-preference' }, 'bienvenue');
    await page.waitForTimeout(300);
    const angle = () => page.locator('.feuillet').nth(1).evaluate((f) => Number(/rotateY\((-?[\d.]+)deg/.exec(f.style.transform)[1]));
    const tirer = async (jusque) => {
      await page.mouse.move(1180, 300);
      await page.mouse.down();
      await page.mouse.move(jusque, 300, { steps: 6 });
      await page.waitForTimeout(150);
    };
    await tirer(1060);
    const levee = await angle();
    assert.ok(levee < -15 && levee > -60, `angle ${levee}`);
    await page.mouse.up();
    await page.waitForFunction(() => /rotateY\(0deg/.test(document.querySelectorAll('.feuillet')[1].style.transform));
    assert.match(await ancreDe(page), /^(entrer|bienvenue)$/);

    await tirer(700);
    await page.mouse.up();
    await page.waitForURL(/#(classeurs|page-complete)$/);
    assert.deepEqual(errors, []);
    await context.close();
  });
});

describe('la vitrine sur téléphone', () => {
  it('une page à la fois, tournée du doigt, y compris en partant d’une carte', async () => {
    const { page, errors, context } = await visiter(PHONE, 'classeurs');
    await swipe(page, { from: [320, 420], to: [60, 430] });
    await page.waitForURL(/#page-complete$/);
    // Sur une machine lente, les minuteries tardent : une carte touchée après un balayage doit s'ouvrir quand même.
    await page.evaluate(() => { const vraie = window.setTimeout; window.setTimeout = (f, ms, ...a) => vraie(f, ms + 3000, ...a); });
    await swipe(page, { from: [60, 420], to: [320, 410] });
    await page.waitForURL(/#classeurs$/);
    assert.equal(await page.getByRole('dialog').count(), 0);
    await page.getByRole('button', { name: /^Sortir Maskadra/ }).tap();
    await page.getByRole('dialog', { name: 'Maskadra' }).waitFor();
    assert.deepEqual(errors, []);
    await context.close();
  });
});
