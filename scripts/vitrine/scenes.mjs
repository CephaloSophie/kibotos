/*
 * Ce qu'on capture, clé par clé. Une scène ouvre un écran (`adresse`, `pret`),
 * puis joue : une animation (`film`) ou une image fixe (`photo`).
 */
import { ouvrirLeCarnet, ouvrirLeMur, ouvrirLeRayon, scenesDuLecteur } from './scenes-telephone.mjs';

export const THEMES = ['arcade', 'craft', 'electrique', 'feu', 'mer', 'plante', 'sable'];
const DEBOUT = { largeur: 390, hauteur: 844, echelle: 2, tactile: true };
const COUCHE = { largeur: 844, hauteur: 390, echelle: 2, tactile: true };
const BUREAU = { largeur: 1440, hauteur: 900, echelle: 1.5, tactile: false };
const PHOTO_TELEPHONE = { photo: true, largeur: 585, budget: 90 };
const PHOTO_BUREAU = { photo: true, largeur: 1440, budget: 90 };

/** La première des trois pages de chaque boucle : complètes d'abord, à trous ensuite. */
const DEPARTS = {
  delta: { arcade: 14, craft: 6, electrique: 5, feu: 13, mer: 13, plante: 2, sable: 10 },
  30: { arcade: 4, craft: 12, electrique: 5, feu: 2, mer: 8, plante: 1, sable: 15 },
};
const LIVRES = { mer: 'delta', plante: 'delta', craft: 'delta', feu: '30', arcade: '30', electrique: '30', sable: '30' };
/** La page de gauche de la première double page de chaque grand classeur. */
const OUVERTURES = { mer: 10, plante: 2, craft: 6, feu: 12, arcade: 2, electrique: 4, sable: 10 };
const PAGES = { arcade: ['30', 4], craft: ['delta', 14], electrique: ['30', 5], feu: ['delta', 13], mer: ['30', 8], plante: ['30', 15], sable: ['30', 16] };

export const TELEPHONE_PRET = () => Boolean(window.KIBOTOS?.cards?.length && window.KB?.classeur
  && !document.querySelector('#kb-systeme')?.shadowRoot?.querySelector('.voile'));

/** Le bouton visible qui porte ce nom, où qu'il soit, Shadow DOM du grand classeur compris. */
const APPUYER = (nom) => {
  const livre = document.querySelector('#kb-livre')?.shadowRoot;
  const boutons = [...(livre ?? document).querySelectorAll('button')].filter((b) => b.getClientRects().length);
  const bouton = boutons.find((b) => (b.getAttribute('aria-label') ?? b.textContent).trim().startsWith(nom));
  if (!bouton) throw new Error(`pas de bouton « ${nom} »`);
  bouton.click();
};

/** Deux feuilles en avant, deux en arrière : la dernière image retombe sur la première. */
const feuilleter = ({ tours = 2, aller = 1600, retour = 1300, suivante = 'Page suivante', precedente = 'Page précédente' } = {}) => async (page, film) => {
  for (const [nom, duree] of [[suivante, aller], [precedente, retour]]) {
    for (let i = 0; i < tours; i += 1) {
      await page.dans(APPUYER, nom);
      await film(duree);
    }
  }
};

const theme = (id, ecran) => `/mobile/themes/${id}/index.html#/${ecran}`;

const animationsDesThemes = THEMES.flatMap((id) => ['delta', '30'].map((serie) => ({
  cle: `theme-${id}-${serie}`, ecran: DEBOUT, serie, adresse: theme(id, `classeur/${DEPARTS[serie][id]}`), pret: TELEPHONE_PRET,
  film: feuilleter(), largeur: 540, budget: 440,
})));

const LIVRE_PRET = () => Boolean(document.querySelector('#kb-livre')?.shadowRoot?.querySelector('.livre--pret'));

const grandsClasseurs = Object.entries(LIVRES).map(([id, serie]) => ({
  cle: `livre-${id}-${serie}`, ecran: COUCHE, serie, adresse: theme(id, `classeur/${OUVERTURES[id]}`), pret: LIVRE_PRET,
  film: feuilleter({ aller: 1700, retour: 1500 }), largeur: 960, budget: 480,
}));

const pagesDebout = Object.entries(PAGES).map(([id, [serie, n]]) => ({
  cle: `page-${id}`, ecran: DEBOUT, serie, adresse: theme(id, `classeur/${n}`), pret: TELEPHONE_PRET, ...PHOTO_TELEPHONE,
}));

const rayons = ['mer', 'craft'].map((id) => ({
  cle: `rayon-${id}`, ecran: DEBOUT, serie: 'delta', adresse: theme(id, 'classeurs'), pret: TELEPHONE_PRET, ...PHOTO_TELEPHONE,
  avant: ouvrirLeRayon,
}));

/** Le classeur du web, en plein écran et en double page, ouvert sur `gauche`. */
const classeurDuWeb = (serie, gauche) => ({
  ecran: BUREAU, serie, adresse: (ids) => `/series/${ids[serie]}?vue=classeur`,
  souvenirs: (ids) => ({ [`binder:${ids[serie]}`]: JSON.stringify({ spread: 2 }) }),
  pret: () => document.querySelectorAll('img').length > 4 && Boolean(document.querySelector('[aria-label="Plein écran"]')),
  async avant(page) {
    await page.dans(() => { Element.prototype.requestFullscreen = undefined; document.querySelector('[aria-label="Plein écran"]').click(); });
    await page.avancer(700);
    const tourner = async (nom, fois) => { for (let i = 0; i < fois; i += 1) { await page.dans(APPUYER, nom); await page.avancer(900); } };
    // Deux feuilles plus loin, puis retour : leurs visuels sont prêts quand on les filme.
    await tourner('Page suivante', gauche / 2 + 2);
    await tourner('Page précédente', 2);
  },
});

const leWeb = [['delta', 10], ['30', 12]].flatMap(([serie, gauche]) => [
  { cle: `web-${serie}`, ...classeurDuWeb(serie, gauche), film: feuilleter({ aller: 1800, retour: 1500 }), largeur: 1120, budget: 750 },
]);

const ecransDuWeb = [
  { cle: 'tableau', ecran: BUREAU, adresse: () => '/', pret: () => document.querySelectorAll('main svg').length > 5, ...PHOTO_BUREAU },
  {
    cle: 'etagere', ecran: BUREAU, adresse: () => '/mes-series', pret: () => document.querySelector('main')?.innerText.includes('Règne Delta'),
    ...PHOTO_BUREAU,
  },
];

export const SCENES = [
  ...animationsDesThemes, ...grandsClasseurs, ...pagesDebout, ...rayons, ...leWeb, ...ecransDuWeb,
  { cle: 'mur', ecran: DEBOUT, serie: 'delta', adresse: theme('sable', 'classeurs'), pret: TELEPHONE_PRET, avant: ouvrirLeMur, ...PHOTO_TELEPHONE },
  { cle: 'carnet', ecran: DEBOUT, serie: 'delta', adresse: theme('plante', 'cartes'), pret: TELEPHONE_PRET, avant: ouvrirLeCarnet, ...PHOTO_TELEPHONE },
  ...scenesDuLecteur({ ecran: DEBOUT, photo: PHOTO_TELEPHONE, adresse: (id) => theme(id, 'ajout'), pret: TELEPHONE_PRET }),
];
