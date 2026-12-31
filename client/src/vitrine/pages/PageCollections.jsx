import { CARTES } from '../demonstration/cartes.js';
import { imageFloue } from '../demonstration/imageFloue.js';
import { typo } from '../textes/typo.js';
import { Feuille } from './elements/Feuille.jsx';

const JEUX = ['Pokémon', 'One Piece', 'Dragon Ball', 'Magic: The Gathering', 'Disney Lorcana', 'Yu-Gi-Oh!', 'Panini', 'Topps'];

export function PageCollections({ t, langue }) {
  const p = t.p8;
  return (
    <Feuille section={4} rarete="losange" kicker={p.kicker} numero={8} langue={langue}>
      <h2 className="feuille__titre">{typo(p.titre, langue)}</h2>
      <p className="feuille__texte">{typo(p.texte, langue)}</p>
      <div className="eventail" aria-hidden="true">
        {[12, 47, 88, 101, 130].map((i, k) => <span key={i} style={{ '--k': k, backgroundImage: imageFloue(CARTES[i]) }} />)}
      </div>
      <ul className="jeux">
        {JEUX.map((j, k) => <li key={j} style={{ '--k': k }}>{j}</li>)}
      </ul>
      <div className="encart encart--privee">
        <span className="encart__poche" aria-hidden="true"><span style={{ backgroundImage: imageFloue(CARTES[88]) }} /></span>
        <div>
          <h3>{p.priveeT}</h3>
          <p>{typo(p.priveeD, langue)}</p>
        </div>
      </div>
      <p className="feuille__mention">{typo(p.mention, langue)}</p>
    </Feuille>
  );
}
