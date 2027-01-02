import { ArrowRight, Smartphone } from 'lucide-react';
import { CARTES } from '../cartes/index.js';
import { typo } from '../textes/typo.js';
import { Image } from './elements/Image.jsx';

const EVENTAIL = ['anniv-150', 'delta-138', 'anniv-154'];

/** L'intérieur du carton arrière : il ne reste qu'à ouvrir le sien. */
export function PageCommencer({ t, langue, session, allerA }) {
  const p = t.p13;
  return (
    <div className="carton carton--fin">
      <div className="carton__eventail" aria-hidden="true">
        {EVENTAIL.map((cle, k) => <Image key={cle} src={CARTES[cle].image} style={{ '--k': k - 1 }} />)}
      </div>
      <h2 className="carton__titre">{typo(p.titre, langue)}</h2>
      <p className="carton__texte">{typo(p.texte, langue)}</p>
      <div className="carton__actions">
        {session?.user ? (
          <a className="bouton bouton--or" href="/">{p.boutonConnecte} <ArrowRight aria-hidden="true" /></a>
        ) : (
          <button type="button" className="bouton bouton--or" onClick={() => allerA('p0', { focus: true })}>
            {p.bouton} <ArrowRight aria-hidden="true" />
          </button>
        )}
        <a className="bouton bouton--discret" href="/mobile/"><Smartphone aria-hidden="true" /> {p.mobile}</a>
      </div>
    </div>
  );
}
