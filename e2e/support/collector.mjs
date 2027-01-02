import assert from 'node:assert/strict';
import { PHONE } from './browser.mjs';
import { giveRoom } from './library.mjs';
import { themeReady } from './phone.mjs';

const NOMS = ['Aube', 'Brume', 'Cendre', 'Dune', 'Écume', 'Fougère', 'Givre', 'Houle', 'Ivoire', 'Jade', 'Kaolin', 'Lagune'];
const SERIE = {
  series: { name: 'Série d’essai', code: 'ESS', setNumber: '012', totalCards: 12, goals: [{ key: 'principal', cards: '1-10' }, { key: 'master', cards: '*', versions: ['Standard', 'Reverse'] }] },
  cards: NOMS.map((name, i) => ({ number: `${String(i + 1).padStart(3, '0')}/012`, name, priceEur: 1, versions: ['Standard', 'Reverse'] })),
};

/** Un collectionneur neuf, sa série de douze cartes faite deux fois, et le thème ouvert sur elle ; `room` : sans limite de classeurs ; `title` : un autre nom de série. */
export async function openCollector({ kibotos, browser, theme, room = false, title = SERIE.series.name }) {
  const name = `joueur-${theme}`;
  const { client, password } = await kibotos.makeUser(name);
  if (room) await giveRoom(name);
  const imported = await client.post('/api/series/import', { ...SERIE, series: { ...SERIE.series, name: title } });
  assert.equal(imported.status, 201, imported.text);
  const seriesId = imported.data.series._id;
  assert.equal((await client.patch(`/api/series/${seriesId}`, { tracked: true, runs: 2, goal: 'master' })).status, 200);

  const { page, context, errors } = await browser.page(kibotos.base, PHONE);
  await context.request.post('/api/auth/login', { data: { username: name, password }, headers: { origin: kibotos.base } });
  await page.goto(`/mobile/themes/${theme}/index.html#/accueil`);
  await themeReady(page);

  const carte = async (position) => {
    const { data } = await client.get(`/api/series/${seriesId}/deck`);
    const c = data.cards.find((x) => x.index === position);
    return { quantite: c.qty, tirages: c.held ?? {} };
  };
  const aller = async (ecran) => {
    await page.evaluate((hash) => { window.location.hash = hash; }, `#/${ecran}`);
    await page.waitForTimeout(250);
  };
  const pret = async () => {
    await themeReady(page);
    await page.waitForTimeout(250);
  };
  /** Repart du serveur : ce qu'un autre appareil vient d'écrire se voit. */
  const recharger = async () => {
    await page.reload();
    await pret();
  };
  /** Attend que le serveur dise vrai : les écrans, eux, répondent avant lui. */
  const jusqua = async (vrai) => {
    for (let essai = 0; essai < 40; essai += 1) {
      if (await vrai()) return;
      await page.waitForTimeout(100);
    }
    assert.fail(`le serveur n'en est pas là : ${vrai}`);
  };
  return { client, seriesId, page, context, errors, carte, aller, pret, recharger, jusqua };
}
