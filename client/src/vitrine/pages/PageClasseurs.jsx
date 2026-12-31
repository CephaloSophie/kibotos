import { CARTES } from '../demonstration/cartes.js';
import { imageFloue } from '../demonstration/imageFloue.js';
import { typo } from '../textes/typo.js';
import { Feuille } from './elements/Feuille.jsx';
import { MiniPage } from './elements/MiniPage.jsx';

export function PageClasseurs({ t, langue }) {
  const p = t.p2;
  return (
    <Feuille section={1} rarete="cercle" kicker={p.kicker} numero={2} langue={langue}>
      <h2 className="feuille__titre">{typo(p.titre, langue)}</h2>
      <p className="feuille__texte">{typo(p.texte, langue)}</p>
      <div className="mini-classeur" aria-hidden="true">
        <MiniPage page={12} />
        <span className="mini-classeur__reliure" />
        <MiniPage page={13} />
      </div>
      <div className="encart">
        <h3>{p.transparentT}</h3>
        <p>{typo(p.transparentD, langue)}</p>
        <ul className="legende">
          <li><span className="legende__pastille legende__pastille--carte" style={{ backgroundImage: imageFloue(CARTES[0]) }} />{p.legende[0]}</li>
          <li><span className="legende__pastille legende__pastille--fantome" style={{ '--image': imageFloue(CARTES[2]) }} />{p.legende[1]}</li>
          <li><span className="legende__pastille legende__pastille--vide" />{p.legende[2]}</li>
        </ul>
      </div>
    </Feuille>
  );
}
