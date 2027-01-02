import { ongletDe } from '../classeur/feuillets.js';
import { SECTIONS } from '../classeur/sections.js';

/** Les intercalaires d'une page seule : ils dépassent sous elle, à portée de pouce. */
export function OngletsSimples({ t, sectionCourante, onAller }) {
  return (
    <nav className="onglets-simples" aria-label={t.nav.onglets}>
      {SECTIONS.map((s, k) => {
        const o = ongletDe(k, t);
        return (
          <button
            key={s.cle}
            type="button"
            className={`onglet onglet--simple${sectionCourante === k ? ' onglet--actif' : ''}`}
            style={{ '--onglet': s.fond, '--onglet-encre': s.texte, '--rang': k }}
            aria-label={o.aide}
            aria-current={sectionCourante === k ? 'true' : undefined}
            onClick={() => onAller(o.debut)}
          >
            <b aria-hidden="true">{o.lettre}</b>
          </button>
        );
      })}
    </nav>
  );
}
