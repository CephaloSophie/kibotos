import { cartesDeLaPage } from '../../demonstration/cartes.js';
import { Poche } from './Poche.jsx';

/** Une page de pochettes en miniature. */
export function MiniPage({ page }) {
  return (
    <span className="mini-page">
      {cartesDeLaPage(page).map((c, k) => <Poche key={k} carte={c} />)}
    </span>
  );
}
