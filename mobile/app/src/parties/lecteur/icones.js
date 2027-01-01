/** Les icônes du viseur et la couleur de chaque état. */
export const ICONES = {
  fermer: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  lampe: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8l-1.5 5h-5zM9.5 8h5v4.5l-1.2 8.5h-2.6l-1.2-8.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 12v3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  valider: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  annuler: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
  carte: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M8.5 18h4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
  tenir: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>',
  analyse: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M4 12h16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  loin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v6M9 6l3-3 3 3M12 21v-6M9 18l3 3 3-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="7" y="10" width="10" height="4" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  illisible: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  suivante: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4" width="9" height="14" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M15 11h6M18.5 8.5 21 11l-2.5 2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  autre: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 7.5A1.5 1.5 0 0 1 5 6h4l2 2h8a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 11v4M12 17.5v.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  plein: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="6" width="16" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 6V4.5h8V6M8 12.5h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  cible: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="2.4" fill="currentColor"/><path d="M12 1.8v4M12 18.2v4M1.8 12h4M18.2 12h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  clavier: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6 10h1M9.5 10h1M13 10h1M16.5 10h1M6 13.5h1M17 13.5h1M9 13.5h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
};
/* Ce que dit chaque état : une couleur, une icône, un ou deux mots. */
export const ETATS = {
  prepare: { icone: 'analyse', mot: 'Préparation…' },
  cherche: { icone: 'carte', mot: 'Visez une carte' },
  vise: { icone: 'tenir', mot: 'Ne bougez plus' },
  analyse: { icone: 'analyse', mot: 'Analyse…' },
  lue: { icone: 'valider', mot: 'Reconnue' },
  floue: { icone: 'loin', mot: 'Plus loin' },
  illisible: { icone: 'illisible', mot: 'Illisible, on réessaie' },
  sombre: { icone: 'lampe', mot: 'Trop sombre' },
  suivante: { icone: 'suivante', mot: 'Carte suivante' },
  autre: { icone: 'autre', mot: 'Autre série' },
  plein: { icone: 'plein', mot: 'Lot plein' },
  pause: { icone: 'carte', mot: 'En pause' },
  refus: { icone: 'annuler', mot: 'Caméra indisponible' },
  la: { icone: 'valider', mot: 'Vous l’avez' },
  manque: { icone: 'cible', mot: 'Elle vous manque' },
  hors: { icone: 'carte', mot: 'Vous ne l’avez pas' }
};
