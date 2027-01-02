import { typo } from '../../textes/typo.js';
import { Poche } from './Poche.jsx';

/** La fiche de titre glissée dans une pochette, comme celles qu'on imprime pour séparer ses séries. */
export function Fiche({ titre, texte, langue, l = 3, h = 1, className = '', children }) {
  return (
    <Poche l={l} h={h} className={`poche--fiche ${className}`}>
      <div className="fiche">
        <h2 className="fiche__titre">{typo(titre, langue)}</h2>
        {texte && <p className="fiche__texte">{typo(texte, langue)}</p>}
        {children}
      </div>
    </Poche>
  );
}
