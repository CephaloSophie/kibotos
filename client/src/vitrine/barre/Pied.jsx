import { ArrowLeft, ArrowRight, Mouse } from 'lucide-react';
import { OngletsSimples } from './OngletsSimples.jsx';

/** À une page, les intercalaires et de quoi tourner ; à deux, l'indice du premier geste. */
export function Pied({ t, simple, section, etat, max, aTourne, onPrecedent, onSuivant, onAller }) {
  if (!simple) {
    return (
      <footer className="pied">
        <p className={`indice${aTourne ? ' indice--parti' : ''}`} aria-hidden={aTourne || undefined}>
          <Mouse aria-hidden="true" /> {t.indice}
        </p>
      </footer>
    );
  }
  return (
    <footer className="pied pied--simple">
      <button type="button" className="bouton-rond" onClick={onPrecedent} disabled={etat <= 0} aria-label={t.nav.precedent}>
        <ArrowLeft aria-hidden="true" />
      </button>
      <OngletsSimples t={t} sectionCourante={section} onAller={onAller} />
      <button type="button" className="bouton-rond" onClick={onSuivant} disabled={etat >= max} aria-label={t.nav.suivant}>
        <ArrowRight aria-hidden="true" />
      </button>
    </footer>
  );
}
