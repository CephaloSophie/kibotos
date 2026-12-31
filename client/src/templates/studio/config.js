/**
 * Studio — disposition par appareil et style de mouvement.
 *
 * Les couleurs, rayons et durées sont dans tokens.css ; ici on décide
 * seulement de la forme : quelle navigation, quelle présentation des
 * fenêtres, combien de pages de classeur, quelle densité.
 */
export default {
  id: 'studio',
  label: 'Studio',
  description: 'Ardoise nocturne et or réservé à l\'action : sobre, très contrasté, données en bleu.',

  // Vignette de choix : `preview` pour le thème sombre, `previewLight` pour le clair.
  preview: { background: '#070a14', surface: '#0e1326', accent: '#fbbf24', text: '#f0f3fa' },
  previewLight: { background: '#f4f6fa', surface: '#ffffff', accent: '#f4ae27', text: '#10172a' },

  devices: {
    phone: { nav: 'tabs', modal: 'sheet', binderMaxSpread: 1, density: 'compact' },
    /* Téléphone couché : le classeur s'ouvre en grand, sur deux pages. */
    phoneLandscape: { nav: 'tabs', modal: 'sheet', binderMaxSpread: 2, density: 'compact' },
    /* Tablette debout : un rail plutôt que des onglets — la largeur le permet
       (≥ 640 px) et toutes les rubriques restent à un geste, sans feuille
       « Plus ». Les fenêtres restent centrées : à cette taille une feuille
       pleine largeur étirerait les formulaires. */
    tablet: { nav: 'rail', modal: 'dialog', binderMaxSpread: 1, density: 'regular' },
    /* Tablette couchée : rail encore, pour laisser au classeur double page
       toute la largeur dont il a besoin (deux planches + la reliure). */
    tabletLandscape: { nav: 'rail', modal: 'dialog', binderMaxSpread: 2, density: 'regular' },
    desktop: { nav: 'sidebar', modal: 'dialog', binderMaxSpread: 2, density: 'comfortable' },
  },

  motion: { page: 'rise', modal: 'pop', leaf: 'turn' },
};
