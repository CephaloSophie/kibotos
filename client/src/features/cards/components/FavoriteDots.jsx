const SHOWN = 3;

/** Les listes de favoris d'une carte, sur sa vignette : un point par liste, à sa couleur. */
export function FavoriteDots({ favorites }) {
  if (!favorites.length) return null;
  return (
    <div className="absolute left-2 top-10 flex flex-col items-start gap-1">
      {favorites.slice(0, SHOWN).map((f) => (
        <span
          key={f._id}
          title={f.name}
          className="grid size-5 place-items-center rounded-full text-[0.72rem] shadow-sm ring-1 ring-ink-950/30"
          style={{ background: f.color }}
        >
          {f.emoji ?? '★'}
        </span>
      ))}
      {favorites.length > SHOWN && (
        <span className="tabular rounded-full bg-ink-950/70 px-1.5 text-[0.72rem] font-semibold text-white/85">
          +{favorites.length - SHOWN}
        </span>
      )}
    </div>
  );
}
