import { CARTES } from '../cartes/index.js';

/* De la plus proche de la couverture à la plus éloignée. */
const CARTES_VUES = ['anniv-157', 'delta-138', 'anniv-154', 'anniv-150', 'delta-141'];

/** Les cartes qui dépassent du classeur fermé ; elles y rentrent quand on l'ouvre. */
export function Eventail({ range }) {
  return (
    <div className={`eventail${range ? ' eventail--range' : ''}`} aria-hidden="true">
      {CARTES_VUES.map((cle, k) => (
        <span key={cle} style={{ '--k': k }}><img src={CARTES[cle].image} alt="" draggable={false} /></span>
      ))}
    </div>
  );
}
