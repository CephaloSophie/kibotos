import { ArrowLeftRight, ClipboardCheck, History } from 'lucide-react';
import { CARTES } from '../demonstration/cartes.js';
import { imageFloue } from '../demonstration/imageFloue.js';
import { typo } from '../textes/typo.js';
import { Feuille } from './elements/Feuille.jsx';

export function PageEchanges({ t, langue }) {
  const p = t.p9;
  const icones = [ArrowLeftRight, ClipboardCheck, History];
  return (
    <Feuille section={4} rarete="etoile" kicker={p.kicker} numero={9} langue={langue}>
      <h2 className="feuille__titre">{typo(p.titre, langue)}</h2>
      <div className="echange" aria-hidden="true">
        <span className="echange__carte" style={{ backgroundImage: imageFloue(CARTES[24]) }} />
        <ArrowLeftRight className="echange__fleche" />
        <span className="echange__carte echange__carte--b" style={{ backgroundImage: imageFloue(CARTES[60]) }} />
      </div>
      <ul className="services">
        {p.items.map((it, k) => {
          const Icone = icones[k];
          return (
            <li key={it.t}>
              <Icone aria-hidden="true" />
              <strong>{typo(it.t, langue)}</strong>
              <span>{typo(it.d, langue)}</span>
            </li>
          );
        })}
      </ul>
    </Feuille>
  );
}
