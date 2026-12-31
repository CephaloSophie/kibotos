/** Deux parts d'un tout — possédé / manquant — avec les deux chiffres écrits. */
export function SplitBar({ owned = 0, missing = 0, labels = ['possédées', 'manquantes'], className }) {
  const total = Math.max(1, owned + missing);
  const share = (owned / total) * 100;

  return (
    <div className={className}>
      <div className="flex h-3 w-full gap-[2px] overflow-hidden rounded-full"
        style={{ background: 'var(--viz-track)' }}>
        <span className="h-full rounded-l-full transition-[width] duration-500"
          style={{ width: `${share}%`, background: 'var(--viz-3)' }} />
        <span className="h-full flex-1 rounded-r-full" style={{ background: 'var(--viz-track)' }} />
      </div>
      <div className="mt-1.5 flex items-center justify-between text-[0.76rem]">
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full" style={{ background: 'var(--viz-3)' }} />
          <span className="tabular font-semibold">{owned}</span>
          <span className="text-faint">{labels[0]}</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="tabular font-semibold">{missing}</span>
          <span className="text-faint">{labels[1]}</span>
          <span className="size-2 rounded-full" style={{ background: 'var(--viz-track)' }} />
        </span>
      </div>
    </div>
  );
}
