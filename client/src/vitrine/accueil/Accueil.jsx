import { ArrowRight, Library, LogIn, RotateCcw } from 'lucide-react';
import { typo } from '../textes/typo.js';

/**
 * Ce qui se lit à côté du classeur fermé : à gauche de la couverture, la
 * promesse de Kibôtos ; à droite du dos, de quoi entrer.
 */
export function Accueil({ t, langue, place, connecte, ouvrir, entrer, relire }) {
  const a = t.accueil;
  const debut = place === 'debut';
  const Titre = debut ? 'h1' : 'h2';
  return (
    <section className={`accueil accueil--${place}`}>
      {debut && <p className="accueil__grec" aria-hidden="true">ΚΙΒΩΤΟΣ</p>}
      <Titre className="accueil__titre">{typo(debut ? a.titre : a.fin, langue)}</Titre>
      <p className="accueil__texte">{typo(debut ? a.texte : a.finTexte, langue)}</p>
      <div className="accueil__actions">
        {debut ? (
          <button type="button" className="bouton bouton--encre" onClick={ouvrir}>{a.ouvrir} <ArrowRight aria-hidden="true" /></button>
        ) : (
          <button type="button" className="bouton bouton--encre" onClick={entrer}>{a.finBouton} <ArrowRight aria-hidden="true" /></button>
        )}
        {debut && connecte && <a className="bouton bouton--trait" href="/"><Library aria-hidden="true" /> {t.nav.ouvrir}</a>}
        {debut && !connecte && <button type="button" className="bouton bouton--trait" onClick={entrer}><LogIn aria-hidden="true" /> {a.entrer}</button>}
        {!debut && <button type="button" className="bouton bouton--trait" onClick={relire}><RotateCcw aria-hidden="true" /> {a.relire}</button>}
      </div>
    </section>
  );
}
