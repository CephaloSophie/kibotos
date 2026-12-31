/*
 * Profils d'appareil — le premier qui s'applique l'emporte (ordre de DEVICES).
 *
 * Les largeurs 640 et 1024 sont celles des préfixes `sm:` et `lg:` de
 * Tailwind, employés partout dans les composants : le profil calculé ici et
 * les classes CSS basculent donc au même pixel.
 *
 * - phoneLandscape : paysage ET hauteur < 500 px. Le plus grand téléphone
 *   couché offre ~430 px de haut (iPhone Pro Max, Galaxy Ultra) ; la plus
 *   petite tablette couchée en offre ~740 (iPad mini). Un téléphone couché
 *   reste donc un téléphone, même à 932 px de large. On exige en plus un
 *   pointeur tactile (ou moins de 700 px de large) : une fenêtre de bureau
 *   écrasée par les outils de développement n'est pas un téléphone.
 * - phone : largeur < 640 px.
 * - tablet : portrait et < 1024 px — ou portrait tactile jusqu'à 1280 px,
 *   pour l'iPad Pro 12,9″ debout (1024 × 1366).
 * - tabletLandscape : paysage et < 1024 px — ou paysage tactile jusqu'à
 *   1280 px (iPad Air couché, 1180 × 820). Une fenêtre de bureau de 900 px y
 *   tombe aussi : c'est voulu, elle a la place d'un rail, pas d'une barre
 *   latérale.
 * - desktop : tout le reste (portable 1280 × 800, iPad Pro 12,9″ couché).
 *
 * Les bornes en .98 évitent le pixel fractionnaire où aucune requête ne
 * s'appliquerait (zoom du navigateur).
 */
export const DEVICE_QUERIES = {
  phoneLandscape: [
    '(orientation: landscape) and (max-height: 499.98px) and (max-width: 1023.98px) and (pointer: coarse)',
    '(orientation: landscape) and (max-height: 499.98px) and (max-width: 699.98px)',
  ].join(', '),
  phone: '(max-width: 639.98px)',
  tablet: [
    '(orientation: portrait) and (max-width: 1023.98px)',
    '(orientation: portrait) and (pointer: coarse) and (max-width: 1279.98px)',
  ].join(', '),
  tabletLandscape: [
    '(orientation: landscape) and (max-width: 1023.98px)',
    '(orientation: landscape) and (pointer: coarse) and (max-width: 1279.98px)',
  ].join(', '),
};
