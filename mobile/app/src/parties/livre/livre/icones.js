/** Les icônes du grand classeur. */
const ICONES = {
  fermer: '<path d="M6 6l12 12M18 6L6 18"/>',
  prec: '<path d="M15 5l-7 7 7 7"/>',
  suiv: '<path d="M9 5l7 7-7 7"/>',
  // Le téléphone tel qu'il sera : couché, ses deux pages ; debout, une seule.
  coucher: '<rect x="2.5" y="10" width="19" height="10.5" rx="2"/><path d="M12 10v10.5M5 6.6C8.6 2.7 15.4 2.7 19 6.6M19 6.6V3.2M19 6.6h-3.5"/>',
  redresser: '<rect x="4" y="3" width="10.5" height="18" rx="2"/><path d="M8 18h2.5M18 5c3.4 3.6 3.4 10.4 0 14M18 19h3.2M18 19v-3.4"/>',
  loupe: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/>',
  plan: '<rect x="4" y="4" width="6.5" height="7"/><rect x="13.5" y="4" width="6.5" height="7"/><rect x="4" y="13.5" width="6.5" height="7"/><rect x="13.5" y="13.5" width="6.5" height="7"/>',
  tout: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>',
  manquantes: '<rect x="5" y="3.5" width="14" height="17" rx="2" stroke-dasharray="3 2.6"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.9.4-1.2.9-1.2 1.8M12 16.3v.1"/>',
  doubles: '<rect x="7.5" y="3.5" width="12" height="14.5" rx="2"/><path d="M16 21H6.5a2 2 0 0 1-2-2V7"/>',
  allerManque: '<path d="M4 12h10M10.5 7.5L15 12l-4.5 4.5"/><path d="M19.5 5v14" stroke-dasharray="2.6 2.4"/>',
  reglages: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  ranger: '<path d="M8 11V5.8a1.6 1.6 0 0 1 3.2 0V10m0-5.6a1.6 1.6 0 0 1 3.2 0V10m0-3.8a1.6 1.6 0 0 1 3.2 0V14c0 4-2.4 6.6-6 6.6-3 0-4.6-1.4-6-4l-2-3.8c-.8-1.6 1-2.8 2.2-1.6z"/>'
};
export function ico(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONES[n] + '</svg>'; }
