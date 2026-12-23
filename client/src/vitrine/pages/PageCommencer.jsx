import { ArrowRight } from 'lucide-react';
import { typo } from '../textes/typo.js';
import { Coffre } from './elements/Coffre.jsx';

export function PageCommencer({ t, langue, session, allerA }) {
  const connecte = !!session?.user;
  return (
    <div className="carton carton--fin">
      <Coffre className="carton__coffre" />
      <h2 className="carton__titre">{typo(t.p11.titre, langue)}</h2>
      <p className="carton__texte">{typo(t.p11.texte, langue)}</p>
      {connecte ? (
        <a className="bouton bouton--or" href="/">{t.p11.boutonConnecte} <ArrowRight aria-hidden="true" /></a>
      ) : (
        <button type="button" className="bouton bouton--or" onClick={() => allerA('p0', { focus: true })}>
          {t.p11.bouton} <ArrowRight aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
