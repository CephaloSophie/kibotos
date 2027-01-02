/** La vitrine ouverte à une page, sur un appareil ; `fichiers` : tout ce que la page a demandé. */
export async function visitShowcase(browser, base, appareil, ancre = '', langue = 'fr') {
  const visite = await browser.page(base, appareil);
  visite.fichiers = [];
  visite.page.on('request', (r) => visite.fichiers.push(new URL(r.url()).pathname));
  await visite.page.goto(`/decouvrir?lang=${langue}#${ancre}`);
  await visite.page.locator('.livre').waitFor();
  return visite;
}

/** Ce qu'un visiteur lirait mal sur la page de la vitrine qu'il voit : texte coupé, trop petit, ou cible trop étroite pour un doigt. */
export const vitrineDefects = (page, { touch }) => page.evaluate((tactile) => {
  const defauts = [];
  const nom = (el) => `${el.className || el.tagName} « ${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40)} »`;
  const visible = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !el.closest('[inert]');
  const dansLaVue = (r) => r.width > 0 && r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight;
  const vus = (selecteur) => [...document.querySelectorAll(selecteur)].filter((el) => visible(el) && dansLaVue(el.getBoundingClientRect()));

  // La lettre tirée en grand dans une fiche déborde exprès : seuls comptent les vrais éléments.
  for (const boite of vus('.fiche, .poche--papier, .etiquette, .accueil, .demo__cote, .carton')) {
    const b = boite.getBoundingClientRect();
    for (const el of boite.children) {
      const r = el.getBoundingClientRect();
      if (visible(el) && (r.top < b.top - 2 || r.bottom > b.bottom + 2 || r.left < b.left - 2 || r.right > b.right + 2)) defauts.push(`sort de sa boîte : ${nom(el)}`);
    }
  }
  for (const el of vus('h1, h2, h3, p, b, small, span, button, a, th, td, label, li, figcaption')) {
    const texte = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const taille = parseFloat(getComputedStyle(el).fontSize);
    if (texte && taille < 11) defauts.push(`texte de ${taille.toFixed(1)} px : ${nom(el)}`);
  }
  if (tactile) {
    for (const el of vus('button, a, input')) {
      const r = el.getBoundingClientRect();
      if (Math.min(r.width, r.height) < 38 && !el.closest('.onglets-simples, .carton__liens, p')) defauts.push(`cible de ${Math.round(r.width)} × ${Math.round(r.height)} px : ${nom(el)}`);
    }
  }
  if (document.documentElement.scrollWidth > innerWidth) defauts.push(`la page déborde : ${document.documentElement.scrollWidth} px`);
  return defauts;
}, touch);

/** Un doigt qui glisse d'un point à l'autre, comme sur un vrai écran. */
export async function swipe(page, { from: [x0, y0], to: [x1, y1] }) {
  const doigt = await page.context().newCDPSession(page);
  const envoyer = (type, x, y) => doigt.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await envoyer('touchStart', x0, y0);
  for (let k = 1; k <= 8; k += 1) await envoyer('touchMove', x0 + ((x1 - x0) * k) / 8, y0 + ((y1 - y0) * k) / 8);
  await envoyer('touchEnd');
  await doigt.detach();
}
