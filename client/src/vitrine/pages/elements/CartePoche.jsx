import { CARTES } from '../../cartes/index.js';
import { Image } from './Image.jsx';
import { Poche } from './Poche.jsx';
import { useInclinaison } from './useInclinaison.js';

/** Une vraie carte dans sa pochette : elle s'incline sous la souris, et sort quand on la touche. */
export function CartePoche({ cle, t, sortir, arrive = false, ...span }) {
  const carte = CARTES[cle];
  const inclinaison = useInclinaison();
  return (
    <Poche {...span} className={arrive ? 'poche--arrivee' : ''}>
      <button
        type="button"
        className="carte"
        data-geste
        aria-label={t.carte.sortir(`${carte.nom} ${carte.numero}`)}
        onClick={(e) => sortir(cle, e.currentTarget)}
        {...inclinaison}
      >
        <Image src={carte.image} />
        <span className="carte__brillance" aria-hidden="true" />
      </button>
    </Poche>
  );
}
