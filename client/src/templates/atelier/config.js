/**
 * Atelier — disposition par appareil et style de mouvement.
 *
 * Dupliqué de Studio ; ce qui change ici, en plus des couleurs :
 * fenêtres en plein écran sur téléphone, onglets et feuilles sur tablette
 * debout, barre latérale dès la tablette couchée, mouvements en fondu.
 */
export default {
  id: 'atelier',
  label: 'Atelier',
  description: 'Papier chaud, encre graphite et sarcelle : angles nets, aplats, mouvements discrets.',

  preview: { background: '#11100e', surface: '#1a1916', accent: '#2dd4bf', text: '#f4f1ea' },
  previewLight: { background: '#f4f2ec', surface: '#fffefa', accent: '#0f766e', text: '#1b1915' },

  devices: {
    /* Plein écran sur téléphone : les formulaires longs (ajout de cartes)
       gagnent toute la hauteur, couché comme debout. */
    phone: { nav: 'tabs', modal: 'fullscreen', binderMaxSpread: 1, density: 'compact' },
    /* Téléphone couché : le classeur s'ouvre en grand, sur deux pages. */
    phoneLandscape: { nav: 'tabs', modal: 'fullscreen', binderMaxSpread: 2, density: 'compact' },
    tablet: { nav: 'tabs', modal: 'sheet', binderMaxSpread: 1, density: 'regular' },
    tabletLandscape: { nav: 'sidebar', modal: 'dialog', binderMaxSpread: 2, density: 'regular' },
    desktop: { nav: 'sidebar', modal: 'dialog', binderMaxSpread: 2, density: 'comfortable' },
  },

  motion: { page: 'fade', modal: 'sheet', leaf: 'slide' },
};
