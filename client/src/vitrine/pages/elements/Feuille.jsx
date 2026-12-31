import { SECTIONS } from '../../classeur/sections.js';
import { Rarete } from './Rarete.jsx';

const TOTAL_REF = 10;

/** Une page ivoire : sa rareté, sa référence, son contenu et son folio. */
export function Feuille({ section, rarete, kicker, numero, langue, children, className = '' }) {
  const s = SECTIONS[section];
  return (
    <article className={`feuille ${className}`} style={{ '--section': s.fond, '--section-encre': s.encre }}>
      <header className="feuille__tete">
        <span className="feuille__kicker"><Rarete forme={rarete} />{kicker}</span>
        <span className="feuille__ref">{`KBT-${langue}-${String(numero).padStart(3, '0')}/${String(TOTAL_REF).padStart(3, '0')}`}</span>
      </header>
      <div className="feuille__corps">{children}</div>
      <footer className="feuille__folio" aria-hidden="true">{numero}</footer>
    </article>
  );
}
