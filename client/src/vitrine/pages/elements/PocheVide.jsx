import { Plus } from 'lucide-react';
import { CARTES } from '../../cartes/index.js';
import { DosDeCarte } from './DosDeCarte.jsx';
import { Poche } from './Poche.jsx';

/** Une pochette vide : on voit au travers le dos de la carte rangée derrière. La toucher y range la sienne. */
export function PocheVide({ cle, t, poser }) {
  const carte = CARTES[cle];
  return (
    <Poche className="poche--vide">
      <button type="button" className="vide" data-geste aria-label={t.carte.poser(`${carte.nom} ${carte.numero}`)} onClick={() => poser(cle)}>
        <DosDeCarte />
        <span className="vide__numero" aria-hidden="true">{carte.numero.split('/')[0]}</span>
        <span className="vide__plus" aria-hidden="true"><Plus /></span>
      </button>
    </Poche>
  );
}
