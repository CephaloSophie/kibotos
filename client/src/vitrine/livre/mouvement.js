/* Durées en ms : une page, une planche de couverture, et une feuille d'une rafale. */
const DUREE = 860;
const DUREE_PLANCHE = 1080;
const DUREE_RAFALE = 680;
const DECALAGE_RAFALE = 105;

export const borne = (v, a, b) => Math.min(b, Math.max(a, v));
const adoucir = (t) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2);

/** Les feuillets à tourner pour passer d'un état à un autre, avec leur départ et leur durée. */
export function toursVers(de, cible, feuillets, debut) {
  const avant = cible > de;
  const indices = Array.from({ length: Math.abs(cible - de) }, (_, k) => (avant ? de + k : de - 1 - k));
  const rafale = indices.length > 1;
  return indices.map((i, k) => ({
    i,
    avant,
    de: avant ? 0 : -180,
    a: avant ? -180 : 0,
    angle: avant ? 0 : -180,
    debut: debut + (rafale ? k * DECALAGE_RAFALE : 0),
    duree: rafale ? DUREE_RAFALE : (feuillets[i]?.planche ? DUREE_PLANCHE : DUREE),
  }));
}

/** Avance chaque feuillet à l'instant donné ; vrai tant qu'il en reste un en l'air. */
export function avancer(tours, instant) {
  let encore = false;
  for (const tour of tours) {
    const part = borne((instant - tour.debut) / tour.duree, 0, 1);
    tour.angle = tour.de + (tour.a - tour.de) * adoucir(part);
    if (part < 1) encore = true;
  }
  return encore;
}

/** L'angle d'une feuille que le doigt a tirée de `dx` pixels. */
export function angleDuGeste({ avant }, dx, portee) {
  const part = borne((avant ? -dx : dx) / portee, 0, 1);
  return avant ? -180 * part : -180 + 180 * part;
}

/** Un doigt resté immobile plus longtemps n'a plus d'élan. */
const ARRET_MS = 80;

/** La feuille relâchée à l'instant `fin` finit-elle son tour ? Au-delà de 42 % du chemin, ou sur un geste vif. */
export function finitSonTour({ avant }, angle, traces, fin) {
  const [t1, x1] = traces[0];
  const [t2, x2] = traces[traces.length - 1];
  const vitesse = t2 > t1 && fin - t2 < ARRET_MS ? (x2 - x1) / (t2 - t1) : 0;
  const fait = avant ? -angle / 180 : (angle + 180) / 180;
  const lance = avant ? vitesse < -0.45 : vitesse > 0.45;
  return fait > 0.42 || (lance && fait > 0.04);
}

/** Le retour à plat d'une feuille relâchée : d'autant plus court qu'il en reste peu. */
export const tourRelache = ({ i, avant }, angle, a, debut) => ({
  i, avant, de: angle, a, angle, debut, duree: 180 + (520 * Math.abs(a - angle)) / 180,
});
