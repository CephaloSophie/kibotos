import { useCallback, useEffect, useState } from 'react';
import { ImageOff, Maximize2, Minus, Plus, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { money } from '../../../shared/format/numbers.js';
import { cx } from '../../../shared/ui/cx.js';
import { imageUrl } from '../domain/imageUrl.js';
import { OwnedBadge } from './OwnedBadge.jsx';

const ZOOMS = [1, 1.5, 2.25, 3];

/**
 * Visuel plein écran, en vraies couleurs.
 *
 * Partout ailleurs une carte manquante est volontairement désaturée, pour
 * qu'on repère les trous d'un coup d'œil. Ici, jamais : c'est la vue qui sert
 * à regarder la carte elle-même, possédée ou non, illustration comprise.
 */
export function CardZoom({ card, open, onClose }) {
  const [zoom, setZoom] = useState(0);
  const [broken, setBroken] = useState(false);

  useEffect(() => { setZoom(0); setBroken(false); }, [card?._id]);

  const step = useCallback((delta) => {
    setZoom((z) => Math.min(ZOOMS.length - 1, Math.max(0, z + delta)));
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
      if (e.key === '+' || e.key === '=') step(1);
      if (e.key === '-') step(-1);
    };
    document.addEventListener('keydown', onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, onClose, step]);

  if (!open || !card) return null;

  const src = imageUrl(card);
  const scale = ZOOMS[zoom];
  const quantity = card.quantity ?? 0;

  return createPortal(
    <div data-zoom-layer className="fixed inset-0 z-[60] flex flex-col bg-ink-950/95 anim-fade">
      {/* ------------------------------------------------------- en-tête */}
      <header className="safe-top flex items-start gap-3 px-4 py-3 text-white sm:px-6">
        <OwnedBadge quantity={quantity} className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-[1.05rem] font-semibold">{card.name}</h2>
          <p className="tabular truncate text-[0.78rem] text-white/60">
            {card.number}
            {card.seriesName ? ` · ${card.seriesName}` : ''}
            {card.rarity ? ` · ${card.rarity}` : ''}
            {card.priceEur != null ? ` · ${money(card.priceEur)}` : ''}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => step(-1)}
            disabled={zoom === 0}
            title="Réduire"
            className="grid size-9 place-items-center rounded-xl text-white/80 transition-colors hover:bg-white/10 disabled:opacity-35"
          >
            <Minus className="size-4" />
          </button>
          <span className="tabular w-11 text-center text-[0.78rem] text-white/70">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => step(1)}
            disabled={zoom === ZOOMS.length - 1}
            title="Agrandir"
            className="grid size-9 place-items-center rounded-xl text-white/80 transition-colors hover:bg-white/10 disabled:opacity-35"
          >
            <Plus className="size-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Fermer (Échap)"
            className="ml-1 grid size-9 place-items-center rounded-xl text-white/80 transition-colors hover:bg-white/10"
          >
            <X className="size-5" />
          </button>
        </div>
      </header>

      {/* -------------------------------------------------------- visuel */}
      <div
        className={cx(
          'min-h-0 flex-1 overflow-auto px-4 pb-6 sm:px-6',
          scale === 1 && 'grid place-items-center',
        )}
        onClick={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
      >
        {!src || broken ? (
          <div className="grid place-items-center gap-2 text-white/50">
            <ImageOff className="size-10" />
            <p className="text-[0.86rem]">Aucun visuel enregistré pour cette carte.</p>
          </div>
        ) : (
          <div className={cx('mx-auto w-fit', scale > 1 && 'py-2')}>
            <img
              src={src}
              alt={`${card.name} — ${card.number}`}
              onError={() => setBroken(true)}
              onClick={() => step(zoom === ZOOMS.length - 1 ? -zoom : 1)}
              style={{ maxHeight: `${Math.round(82 * scale)}dvh` }}
              className="w-auto cursor-zoom-in rounded-xl shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)] transition-[max-height] duration-300"
            />
          </div>
        )}
      </div>

      <footer className="safe-bottom flex items-center justify-center gap-2 pb-3 text-[0.74rem] text-white/45">
        <Maximize2 className="size-3.5" />
        Cliquez sur la carte pour zoomer · Échap pour fermer
      </footer>
    </div>,
    document.body,
  );
}
