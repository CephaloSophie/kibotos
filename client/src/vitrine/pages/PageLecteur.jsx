import { CARTES } from '../demonstration/cartes.js';
import { imageFloue } from '../demonstration/imageFloue.js';
import { typo } from '../textes/typo.js';
import { Feuille } from './elements/Feuille.jsx';

export function PageLecteur({ t, langue, actif }) {
  const p = t.p6;
  const carte = CARTES[39];
  return (
    <Feuille section={3} rarete="eclat" kicker={p.kicker} numero={6} langue={langue}>
      <h2 className="feuille__titre">{typo(p.titre, langue)}</h2>
      <div className="lecteur-bloc">
        <div className={`lecteur${actif ? '' : ' lecteur--arret'}`} aria-hidden="true">
          <span className="lecteur__ecran">
            <span className="lecteur__carte" style={{ backgroundImage: imageFloue(carte) }} />
            <span className="lecteur__cadre"><i /><i /><i /><i /></span>
            <span className="lecteur__balai" />
            <span className="lecteur__bulle">+1</span>
            <span className="lecteur__fiche">
              <span className="lecteur__fiche-carte" style={{ backgroundImage: imageFloue(carte) }} />
              <span className="lecteur__boutons"><i className="oui" /><i className="non" /></span>
            </span>
          </span>
        </div>
        <div>
          <p className="feuille__texte">{typo(p.texte, langue)}</p>
          <ul className="etats">
            {p.etats.map((e, k) => <li key={e} className={`etats__${['vert', 'orange', 'bleu'][k]}`}>{e}</li>)}
          </ul>
          <p className="feuille__note">{typo(p.clavier, langue)}</p>
        </div>
      </div>
    </Feuille>
  );
}
