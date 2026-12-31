import { Monitor, Smartphone } from 'lucide-react';
import { typo } from '../textes/typo.js';
import { Feuille } from './elements/Feuille.jsx';
import { MiniPage } from './elements/MiniPage.jsx';

export function PagePartout({ t, langue, allerA }) {
  const p = t.p10;
  return (
    <Feuille section={5} rarete="eclat" kicker={p.kicker} numero={10} langue={langue}>
      <h2 className="feuille__titre">{typo(p.titre, langue)}</h2>
      <p className="feuille__texte">{typo(p.texte, langue)}</p>
      <div className="appareils" aria-hidden="true">
        <span className="appareils__portable">
          <span className="appareils__ecran"><MiniPage page={2} /><MiniPage page={3} /></span>
        </span>
        <span className="appareils__telephone">
          <span className="appareils__ecran"><MiniPage page={1} /></span>
        </span>
      </div>
      <div className="feuille__actions">
        <button type="button" className="bouton bouton--encre" onClick={() => allerA('p0', { focus: true })}>
          <Monitor aria-hidden="true" /> {p.web}
        </button>
        <a className="bouton bouton--trait" href="/mobile/">
          <Smartphone aria-hidden="true" /> {p.mobile}
        </a>
      </div>
    </Feuille>
  );
}
