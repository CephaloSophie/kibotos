import { count } from '../../../../shared/format/numbers.js';

/** Cartes et pourcentage, sur une ligne. */
export function CoverFigures({ show, hasStats, owned, total, percent }) {
  if (!hasStats || !(show.has('cartes') || show.has('pourcentage'))) return null;
  return (
    <p className="tabular flex items-center justify-between gap-1 text-[0.68rem] font-semibold">
      <span>{show.has('cartes') ? `${count(owned)} / ${count(total)}` : ''}</span>
      <span>{show.has('pourcentage') ? percent : ''}</span>
    </p>
  );
}
