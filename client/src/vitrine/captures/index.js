/* Écrit par scripts/vitrine/captures.mjs : ne pas modifier à la main. */
import themeArcadeDeltaMp4 from './theme-arcade-delta.mp4';
import themeArcadeDeltaAffiche from './theme-arcade-delta.webp';
import themeArcade30Mp4 from './theme-arcade-30.mp4';
import themeArcade30Affiche from './theme-arcade-30.webp';
import themeCraftDeltaMp4 from './theme-craft-delta.mp4';
import themeCraftDeltaAffiche from './theme-craft-delta.webp';
import themeCraft30Mp4 from './theme-craft-30.mp4';
import themeCraft30Affiche from './theme-craft-30.webp';
import themeElectriqueDeltaMp4 from './theme-electrique-delta.mp4';
import themeElectriqueDeltaAffiche from './theme-electrique-delta.webp';
import themeElectrique30Mp4 from './theme-electrique-30.mp4';
import themeElectrique30Affiche from './theme-electrique-30.webp';
import themeFeuDeltaMp4 from './theme-feu-delta.mp4';
import themeFeuDeltaAffiche from './theme-feu-delta.webp';
import themeFeu30Mp4 from './theme-feu-30.mp4';
import themeFeu30Affiche from './theme-feu-30.webp';
import themeMerDeltaMp4 from './theme-mer-delta.mp4';
import themeMerDeltaAffiche from './theme-mer-delta.webp';
import themeMer30Mp4 from './theme-mer-30.mp4';
import themeMer30Affiche from './theme-mer-30.webp';
import themePlanteDeltaMp4 from './theme-plante-delta.mp4';
import themePlanteDeltaAffiche from './theme-plante-delta.webp';
import themePlante30Mp4 from './theme-plante-30.mp4';
import themePlante30Affiche from './theme-plante-30.webp';
import themeSableDeltaMp4 from './theme-sable-delta.mp4';
import themeSableDeltaAffiche from './theme-sable-delta.webp';
import themeSable30Mp4 from './theme-sable-30.mp4';
import themeSable30Affiche from './theme-sable-30.webp';
import livreMerDeltaMp4 from './livre-mer-delta.mp4';
import livreMerDeltaAffiche from './livre-mer-delta.webp';
import livrePlanteDeltaMp4 from './livre-plante-delta.mp4';
import livrePlanteDeltaAffiche from './livre-plante-delta.webp';
import livreCraftDeltaMp4 from './livre-craft-delta.mp4';
import livreCraftDeltaAffiche from './livre-craft-delta.webp';
import livreFeu30Mp4 from './livre-feu-30.mp4';
import livreFeu30Affiche from './livre-feu-30.webp';
import livreArcade30Mp4 from './livre-arcade-30.mp4';
import livreArcade30Affiche from './livre-arcade-30.webp';
import livreElectrique30Mp4 from './livre-electrique-30.mp4';
import livreElectrique30Affiche from './livre-electrique-30.webp';
import livreSable30Mp4 from './livre-sable-30.mp4';
import livreSable30Affiche from './livre-sable-30.webp';
import pageArcadeImage from './page-arcade.webp';
import pageCraftImage from './page-craft.webp';
import pageElectriqueImage from './page-electrique.webp';
import pageFeuImage from './page-feu.webp';
import pageMerImage from './page-mer.webp';
import pagePlanteImage from './page-plante.webp';
import pageSableImage from './page-sable.webp';
import rayonMerImage from './rayon-mer.webp';
import rayonCraftImage from './rayon-craft.webp';
import webDeltaMp4 from './web-delta.mp4';
import webDeltaAffiche from './web-delta.webp';
import web30Mp4 from './web-30.mp4';
import web30Affiche from './web-30.webp';
import tableauImage from './tableau.webp';
import etagereImage from './etagere.webp';
import murImage from './mur.webp';
import carnetImage from './carnet.webp';
import lecteurViseImage from './lecteur-vise.webp';
import lecteurRideauImage from './lecteur-rideau.webp';
import lecteurTrouveeImage from './lecteur-trouvee.webp';
import verifierImage from './verifier.webp';

/** Les vraies captures de l'application : `{ mp4, affiche }` pour une animation, `{ image }` pour une image fixe. */
export const CAPTURES = {
  'theme-arcade-delta': { mp4: themeArcadeDeltaMp4, affiche: themeArcadeDeltaAffiche, largeur: 540, hauteur: 1168, duree: 6.13 },
  'theme-arcade-30': { mp4: themeArcade30Mp4, affiche: themeArcade30Affiche, largeur: 540, hauteur: 1168, duree: 6.13 },
  'theme-craft-delta': { mp4: themeCraftDeltaMp4, affiche: themeCraftDeltaAffiche, largeur: 540, hauteur: 1168, duree: 6.13 },
  'theme-craft-30': { mp4: themeCraft30Mp4, affiche: themeCraft30Affiche, largeur: 540, hauteur: 1168, duree: 6.13 },
  'theme-electrique-delta': { mp4: themeElectriqueDeltaMp4, affiche: themeElectriqueDeltaAffiche, largeur: 540, hauteur: 1168, duree: 6.13 },
  'theme-electrique-30': { mp4: themeElectrique30Mp4, affiche: themeElectrique30Affiche, largeur: 540, hauteur: 1168, duree: 6.13 },
  'theme-feu-delta': { mp4: themeFeuDeltaMp4, affiche: themeFeuDeltaAffiche, largeur: 540, hauteur: 1168, duree: 6.13 },
  'theme-feu-30': { mp4: themeFeu30Mp4, affiche: themeFeu30Affiche, largeur: 540, hauteur: 1168, duree: 6.13 },
  'theme-mer-delta': { mp4: themeMerDeltaMp4, affiche: themeMerDeltaAffiche, largeur: 540, hauteur: 1168, duree: 6.13 },
  'theme-mer-30': { mp4: themeMer30Mp4, affiche: themeMer30Affiche, largeur: 540, hauteur: 1168, duree: 6.13 },
  'theme-plante-delta': { mp4: themePlanteDeltaMp4, affiche: themePlanteDeltaAffiche, largeur: 540, hauteur: 1168, duree: 6.13 },
  'theme-plante-30': { mp4: themePlante30Mp4, affiche: themePlante30Affiche, largeur: 540, hauteur: 1168, duree: 6.13 },
  'theme-sable-delta': { mp4: themeSableDeltaMp4, affiche: themeSableDeltaAffiche, largeur: 540, hauteur: 1168, duree: 6.13 },
  'theme-sable-30': { mp4: themeSable30Mp4, affiche: themeSable30Affiche, largeur: 540, hauteur: 1168, duree: 6.13 },
  'livre-mer-delta': { mp4: livreMerDeltaMp4, affiche: livreMerDeltaAffiche, largeur: 960, hauteur: 444, duree: 6.79 },
  'livre-plante-delta': { mp4: livrePlanteDeltaMp4, affiche: livrePlanteDeltaAffiche, largeur: 960, hauteur: 444, duree: 6.79 },
  'livre-craft-delta': { mp4: livreCraftDeltaMp4, affiche: livreCraftDeltaAffiche, largeur: 960, hauteur: 444, duree: 6.79 },
  'livre-feu-30': { mp4: livreFeu30Mp4, affiche: livreFeu30Affiche, largeur: 960, hauteur: 444, duree: 6.79 },
  'livre-arcade-30': { mp4: livreArcade30Mp4, affiche: livreArcade30Affiche, largeur: 960, hauteur: 444, duree: 6.79 },
  'livre-electrique-30': { mp4: livreElectrique30Mp4, affiche: livreElectrique30Affiche, largeur: 960, hauteur: 444, duree: 6.79 },
  'livre-sable-30': { mp4: livreSable30Mp4, affiche: livreSable30Affiche, largeur: 960, hauteur: 444, duree: 6.79 },
  'page-arcade': { image: pageArcadeImage, largeur: 585, hauteur: 1266 },
  'page-craft': { image: pageCraftImage, largeur: 585, hauteur: 1266 },
  'page-electrique': { image: pageElectriqueImage, largeur: 585, hauteur: 1266 },
  'page-feu': { image: pageFeuImage, largeur: 585, hauteur: 1266 },
  'page-mer': { image: pageMerImage, largeur: 585, hauteur: 1266 },
  'page-plante': { image: pagePlanteImage, largeur: 585, hauteur: 1266 },
  'page-sable': { image: pageSableImage, largeur: 585, hauteur: 1266 },
  'rayon-mer': { image: rayonMerImage, largeur: 585, hauteur: 1266 },
  'rayon-craft': { image: rayonCraftImage, largeur: 585, hauteur: 1266 },
  'web-delta': { mp4: webDeltaMp4, affiche: webDeltaAffiche, largeur: 1120, hauteur: 700, duree: 6.96 },
  'web-30': { mp4: web30Mp4, affiche: web30Affiche, largeur: 1120, hauteur: 700, duree: 6.96 },
  'tableau': { image: tableauImage, largeur: 1440, hauteur: 900 },
  'etagere': { image: etagereImage, largeur: 1440, hauteur: 900 },
  'mur': { image: murImage, largeur: 585, hauteur: 1266 },
  'carnet': { image: carnetImage, largeur: 585, hauteur: 1266 },
  'lecteur-vise': { image: lecteurViseImage, largeur: 585, hauteur: 1266 },
  'lecteur-rideau': { image: lecteurRideauImage, largeur: 585, hauteur: 1266 },
  'lecteur-trouvee': { image: lecteurTrouveeImage, largeur: 585, hauteur: 1266 },
  'verifier': { image: verifierImage, largeur: 585, hauteur: 1266 },
};
