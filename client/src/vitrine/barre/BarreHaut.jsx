import { ArrowLeft, ArrowRight, Library, LogIn } from 'lucide-react';
import { LANGUES } from '../textes/index.js';
import { MenuPages } from './MenuPages.jsx';

/** La marque, le menu des pages, la langue et l'entrée dans l'application. */
export function BarreHaut({
  t, langue, telephone, connecte, etat, max, entrees, onAller, onPrecedent, onSuivant, onLangue, onEntrer,
}) {
  return (
    <header className="barre">
      <a className="marque" href={`${window.location.pathname}${window.location.search}`} onClick={(e) => { e.preventDefault(); onAller(0); }}>
        <span className="marque__grec" aria-hidden="true">ΚΙΒΩΤΟΣ</span>
        <span className="marque__nom">Kibôtos</span>
      </a>
      <nav className="barre__nav" aria-label={t.nav.menu}>
        {!telephone && (
          <button type="button" className="bouton-nav" onClick={onPrecedent} disabled={etat <= 0}>
            <ArrowLeft aria-hidden="true" /><span>{t.nav.precedent}</span>
          </button>
        )}
        <MenuPages entrees={entrees} courant={etat} onChoix={onAller} t={t} />
        {!telephone && (
          <button type="button" className="bouton-nav" onClick={onSuivant} disabled={etat >= max}>
            <span>{t.nav.suivant}</span><ArrowRight aria-hidden="true" />
          </button>
        )}
      </nav>
      <div className="barre__outils">
        <div className="langues" role="group" aria-label={t.nav.langue}>
          {LANGUES.map((l) => (
            <button key={l} type="button" lang={l} className={l === langue ? 'est-choisi' : undefined} aria-pressed={l === langue} onClick={() => onLangue(l)}>
              {l.toUpperCase()}
            </button>
          ))}
        </div>
        {connecte ? (
          <a className="bouton-nav bouton-nav--or" href="/"><Library aria-hidden="true" /><span>{t.nav.ouvrir}</span></a>
        ) : (
          <button type="button" className="bouton-nav bouton-nav--or" onClick={onEntrer}>
            <LogIn aria-hidden="true" /><span>{t.nav.entrer}</span>
          </button>
        )}
      </div>
    </header>
  );
}
