import { chromium } from 'playwright-core';

export const DESKTOP = { viewport: { width: 1440, height: 900 } };
export const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

/** Un Chrome pour tout un fichier de test ; chaque page retient ses erreurs. */
export async function openBrowser() {
  const browser = await chromium.launch({ channel: 'chrome' });
  return {
    async page(base, device = DESKTOP) {
      const context = await browser.newContext({ locale: 'fr-FR', reducedMotion: 'reduce', ...device, baseURL: base });
      const page = await context.newPage();
      page.setDefaultTimeout(8000);
      const errors = [];
      page.on('pageerror', (err) => errors.push(err.message));
      return { page, context, errors };
    },
    close: () => browser.close(),
  };
}
