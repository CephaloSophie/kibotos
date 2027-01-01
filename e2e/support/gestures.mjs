/**
 * Le même geste n'a pas le même bouton dans les sept thèmes : chacun garde le
 * sien. Les tests demandent le geste, cette table dit où il se trouve.
 */
const MENU = {
  arcade: '#btnA', craft: '.onglet--sommaire', electrique: '#breaker', feu: '#foyer', mer: '#poignee', plante: '#bourgeon', sable: '#plateau',
};
const FILTRES = { craft: /Trier · filtrer/, mer: /sonar/, defaut: /^Filtres/ };
const PAGES = { electrique: /^Pages/, plante: /^Pages/, defaut: /^Les pages/ };

const visible = (locator) => locator.locator('visible=true');

/** Les gestes d'un thème sur sa page. */
export function gestures(page, theme) {
  const bouton = (name) => visible(page.getByRole('button', { name })).first();
  return {
    bouton,
    /** Les dunes ont le soleil (ajouter) au centre du cadran : on touche à côté. */
    async ouvrirMenu() {
      const poignee = page.locator(MENU[theme]);
      if (theme !== 'sable') return poignee.click();
      const { width, height } = await poignee.boundingBox();
      return poignee.click({ position: { x: width * 0.2, y: height * 0.75 } });
    },
    /** Une entrée de menu est un lien ou un bouton, selon le thème. */
    entreeDuMenu: (name) => visible(page.locator('a, button', { hasText: name })).last(),
    ouvrirFiltres: () => bouton(FILTRES[theme] ?? FILTRES.defaut).click(),
    ouvrirPages: () => bouton(PAGES[theme] ?? PAGES.defaut).click(),
    /** La forge met ses trois filtres d'état hors de la feuille, au-dessus de la liste. */
    async filtrerManquantes() {
      if (theme !== 'feu') await this.ouvrirFiltres();
      await visible(page.locator('button', { hasText: 'Manquantes' })).last().click();
    },
  };
}
