import { Coffre } from './elements/Coffre.jsx';
import { useInclinaison } from './elements/useInclinaison.js';

const LETTRES = [...'ΚΙΒΩΤΟΣ'];

/**
 * La couverture : neuf pochettes gaufrées dans le cuir noir, et dedans les sept
 * lettres de ΚΙΒΩΤΟΣ à la feuille d'or. L'or prend la lumière du pointeur.
 */
export function Couverture({ t, version }) {
  const { onPointerMove, onPointerLeave } = useInclinaison();
  return (
    <div className="couverture" onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
      <div className="couverture__grille" aria-hidden="true">
        {LETTRES.map((l) => <span key={l}><b>{l}</b></span>)}
        <span><Coffre className="couverture__coffre" /></span>
        <span className="couverture__edition"><small>{t.couverture.edition}</small><b>{version}</b></span>
      </div>
      <div className="couverture__pied">
        <p className="couverture__nom">Kibôtos</p>
        <p className="couverture__maison">Cephalo Sophie</p>
      </div>
    </div>
  );
}
