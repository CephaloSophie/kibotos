/** Se connecter, ou créer un compte quand l'inscription est ouverte. */
export function ChoixMode({ t, mode, onMode }) {
  return (
    <div className="entrer__modes" role="tablist" aria-label={t.titre}>
      {[['connexion', t.connexion], ['inscription', t.inscription]].map(([cle, label]) => (
        <button
          key={cle}
          type="button"
          role="tab"
          aria-selected={mode === cle}
          className={mode === cle ? 'est-choisi' : undefined}
          onClick={() => onMode(cle)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
