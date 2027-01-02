/** L'étiquette collée en haut d'une page de cartes : la série, la page, et où elle en est. */
export function Etiquette({ serie, page, etat, complete = false, consigne }) {
  return (
    <header className="etiquette">
      <h2 className="etiquette__ruban"><b>{serie}</b><span>{page}</span></h2>
      <p className={`etiquette__etat${complete ? ' est-complete' : ''}`} aria-live="polite">{etat}</p>
      {consigne && <p className="etiquette__consigne">{consigne}</p>}
    </header>
  );
}
