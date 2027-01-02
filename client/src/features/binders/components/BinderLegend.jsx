import { cx } from '../../../shared/ui/cx.js';

const DOT = <span className="block size-[3px] rounded-full bg-white/75" />;

const Depth = ({ children }) => (
  <span className="inline-flex items-center gap-[2px] rounded-full bg-ink-950/55 px-1 py-[3px]">{children}</span>
);

/** Comment feuilleter, et ce que montre une pochette vide. */
export function BinderLegend({ transparent, hidden }) {
  return (
    <div className={cx('space-y-1.5', hidden && 'hidden')}>
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-[0.74rem] text-faint">
        <span className="pointer-coarse:hidden">Flèches ← → pour feuilleter</span>
        <span className="hidden pointer-coarse:inline">Un geste du doigt tourne la page</span>
        <span aria-hidden className="h-3 w-px bg-[var(--line-strong)]" />
        <span>Une carte touchée ouvre sa fiche</span>
        <span aria-hidden className="h-3 w-px bg-[var(--line-strong)]" />
        <span>
          {transparent
            ? 'Pochette vide : on voit à travers le plastique, jusqu\'à la première carte posée'
            : 'Pochette vide = carte manquante'}
        </span>
      </div>

      {/* Ce qu'on voit dépend du nombre de feuilles traversées : il faut le dire. */}
      {transparent && (
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center text-[0.72rem] text-faint">
          <span className="inline-flex items-center gap-1.5">
            <Depth>{DOT}</Depth>
            1 feuille traversée : le <strong className="font-semibold text-[var(--text-2)]">dos</strong> de la carte d'en face
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Depth>{DOT}{DOT}</Depth>
            2 feuilles : son <strong className="font-semibold text-[var(--text-2)]">recto</strong>, et ainsi de suite
          </span>
          <span>Plus c'est loin, plus c'est effacé</span>
        </div>
      )}
    </div>
  );
}
