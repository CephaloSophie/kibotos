const BLOCS = Array.from({ length: 6 * 9 }, (_, k) => ({ c: k % 6, r: Math.floor(k / 6) }));
const GRAINS = Array.from({ length: 12 }, (_, k) => k);

/** Ce que chaque thème ajoute quand la page tourne : blocs, sable, braises ou vague. */
export function EffetDePage({ theme }) {
  return (
    <>
      {theme === 'arcade' && BLOCS.map((b) => <i key={`${b.c}-${b.r}`} style={{ '--c': b.c, '--r': b.r }} />)}
      {theme === 'sable' && GRAINS.map((k) => <i key={k} style={{ '--k': k }} />)}
      {theme === 'feu' && GRAINS.slice(0, 7).map((k) => <i key={k} style={{ '--k': k }} />)}
      {theme === 'mer' && (
        <svg viewBox="0 0 40 100" preserveAspectRatio="none">
          <path className="sim__eau" d="M14 0 C 4 12, 24 22, 12 34 S 22 58, 10 70 S 24 90, 14 100 L 40 100 L 40 0 Z" />
          <path className="sim__ecume" d="M14 0 C 4 12, 24 22, 12 34 S 22 58, 10 70 S 24 90, 14 100" />
        </svg>
      )}
    </>
  );
}
