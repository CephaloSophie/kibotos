/** Un intercalaire, collé au bord de son feuillet. */
export function Onglet({ onglet, cote, onClick, actif, cache }) {
  return (
    <button
      type="button"
      className={`onglet onglet--${cote}${actif ? ' onglet--actif' : ''}`}
      style={{ '--onglet': onglet.couleur, '--onglet-encre': onglet.encre, '--rang': onglet.rang }}
      onClick={onClick}
      aria-label={onglet.aide}
      aria-hidden={cache || undefined}
      tabIndex={cache ? -1 : undefined}
    >
      <b aria-hidden="true">{onglet.lettre}</b>
      <span>{onglet.label}</span>
    </button>
  );
}
