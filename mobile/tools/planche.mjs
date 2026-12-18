// Planche contact d'un design (après check) : npm --prefix mobile run planche -- <id> → mobile/.captures/<id>/planche.png
import puppeteer from 'puppeteer-core';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const id = process.argv[2];
const dir = fileURLToPath(new URL(`../.captures/${id}`, import.meta.url));
const order = ['accueil', 'menu', 'series', 'classeur', 'reglages', 'cartes', 'filtres', 'carte', 'ajout', 'classeur-apres-fleche'];
const cells = order.filter((n) => existsSync(`${dir}/${n}.png`)).map((n) =>
  `<figure><img src="data:image/png;base64,${readFileSync(`${dir}/${n}.png`).toString('base64')}"><figcaption>${n}</figcaption></figure>`).join('');
const html = `<html><body style="margin:0;background:#888;font:14px system-ui"><div style="display:grid;grid-template-columns:repeat(5,390px);gap:8px;padding:8px">${cells}</div>
<style>figure{margin:0}img{width:390px;height:844px;display:block}figcaption{background:#222;color:#fff;padding:2px 6px}</style></body></html>`;
const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 5 * 390 + 6 * 8, height: 800, deviceScaleFactor: 1 });
await p.setContent(html, { waitUntil: 'load' });
await p.screenshot({ path: `${dir}/planche.png`, fullPage: true });
await b.close();
console.log(`${dir}/planche.png`);
