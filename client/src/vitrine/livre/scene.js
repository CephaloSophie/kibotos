import { borne } from './mouvement.js';

/*
 * Ce que l'animation écrit à l'écran, image par image. Rien ici ne passe par
 * React : il ne reprend la main qu'une fois la page posée.
 */

const leveeDe = (angle) => Math.sin((-angle * Math.PI) / 180);

export function poserAngle(feuille, angle, { pw, double }) {
  if (!feuille) return;
  feuille.style.transform = `perspective(${Math.round(pw * 4.2)}px) rotateY(${angle}deg)`;
  feuille.style.setProperty('--levee', leveeDe(angle).toFixed(3));
  if (!double) {
    // En page simple, la feuille tournée s'en va : on ne la voit pas passer à gauche de la reliure.
    feuille.style.opacity = angle < -92 ? String(Math.max(0, 1 - (-angle - 92) / 48)) : '1';
  }
}

/** Les feuillets en l'air passent devant les autres, dans l'ordre où ils se croisent. */
export function poserProfondeurs(feuilles, tours) {
  tours.forEach((tour, k) => {
    const feuille = feuilles[tour.i];
    if (!feuille) return;
    const depart = tour.avant ? tour.angle > -90 : tour.angle < -90;
    feuille.style.zIndex = String(depart ? 100 - k : 150 + k);
    feuille.style.visibility = '';
  });
}

/** Au repos : chaque feuillet à plat, d'un côté ou de l'autre, dans le bon ordre. */
export function poserAPlat(feuilles, etat, { pw, double }) {
  feuilles.forEach((feuille, i) => {
    if (!feuille) return;
    const tourne = i < etat;
    poserAngle(feuille, tourne ? -180 : 0, { pw, double });
    feuille.style.zIndex = String(tourne ? 10 + i : 10 + 2 * feuilles.length - i);
    feuille.style.visibility = !double && tourne ? 'hidden' : '';
  });
}

/** L'ombre que la feuille levée jette sur la page d'en dessous. */
export function poserOmbre(ombre, tours, pw) {
  if (!ombre) return;
  if (!tours.length) { ombre.style.opacity = '0'; return; }
  const haute = tours.reduce((a, b) => (Math.abs(leveeDe(b.angle)) > Math.abs(leveeDe(a.angle)) ? b : a));
  const levee = leveeDe(haute.angle);
  const portee = Math.abs(Math.cos((-haute.angle * Math.PI) / 180)) * pw + levee * pw * 0.16;
  ombre.dataset.cote = haute.angle > -90 ? 'droite' : 'gauche';
  ombre.style.width = `${Math.min(portee, pw).toFixed(1)}px`;
  ombre.style.opacity = (levee * 0.9).toFixed(3);
}

/** Fermé, le classeur se centre sur sa couverture ; ouvert, sur sa reliure. */
export function poserDecalage({ livre, anneaux }, tours, etat, { pw, double, n }) {
  if (!double) {
    if (anneaux) anneaux.style.opacity = '1';
    return;
  }
  const tournee = (i) => {
    const tour = tours.find((x) => x.i === i);
    if (tour) return -tour.angle / 180;
    return i < etat ? 1 : 0;
  };
  const premiere = tournee(0);
  const derniere = tournee(n - 1);
  const decalage = (-0.5 * (1 - premiere) + 0.5 * derniere) * pw;
  if (livre) livre.style.transform = `translateX(${decalage.toFixed(1)}px)`;
  if (anneaux) anneaux.style.opacity = String(borne(Math.min(premiere, 1 - derniere) * 1.6 - 0.3, 0, 1).toFixed(3));
}
