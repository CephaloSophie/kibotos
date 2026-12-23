import { ArrowRight } from 'lucide-react';
import { SECTIONS } from '../classeur/sections.js';
import { typo } from '../textes/typo.js';
import { Feuille } from './elements/Feuille.jsx';
import { Rarete } from './elements/Rarete.jsx';

export function PageBienvenue({ t, langue, suivant }) {
  const p = t.p1;
  const formes = ['cercle', 'losange', 'etoile', 'eclat'];
  const teintes = [SECTIONS[1].fond, SECTIONS[2].fond, SECTIONS[4].fond, SECTIONS[3].fond];
  return (
    <Feuille section={0} rarete="eclat" kicker={p.kicker} numero={1} langue={langue}>
      <h2 className="feuille__titre">{typo(p.titre, langue)}</h2>
      <p className="feuille__lede">{typo(p.lede, langue)}</p>
      <ul className="atouts">
        {p.atouts.map((a, k) => (
          <li key={a.t} className="atout" style={{ '--teinte': teintes[k] }}>
            <Rarete forme={formes[k]} />
            <strong>{typo(a.t, langue)}</strong>
            <span>{typo(a.d, langue)}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="feuille__suite" onClick={suivant}>
        {p.suite} <ArrowRight aria-hidden="true" />
      </button>
    </Feuille>
  );
}
