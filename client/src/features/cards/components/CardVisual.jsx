import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { cx } from '../../../shared/ui/cx.js';
import { imageUrl } from '../domain/imageUrl.js';

/**
 * Visuel seul, réutilisé dans la grille, le classeur, la fenêtre d'ajout et le
 * détail.
 *
 * `trueColor` désactive la désaturation des cartes manquantes : c'est ce qu'on
 * veut dès qu'on regarde la carte pour elle-même (fiche, plein écran) plutôt
 * que pour repérer les trous d'une série.
 */
export function CardVisual({ card, owned, className, eager, trueColor, fit = 'cover', ratio = true }) {
  const [broken, setBroken] = useState(false);
  const src = imageUrl(card);

  if (!src || broken) {
    return (
      <div className={cx(ratio ? 'card-ratio' : 'size-full', 'grid place-items-center bg-[var(--surface-3)]', className)}>
        <div className="flex flex-col items-center gap-1.5 px-2 text-center">
          <ImageOff className="size-5 text-[var(--text-3)]" />
          <span className="tabular text-[0.72rem] text-faint">{card?.number}</span>
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`${card.name} — ${card.number}`}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setBroken(true)}
      className={cx(
        ratio ? 'card-ratio w-full' : 'size-full',
        'transition-all duration-500',
        fit === 'contain' ? 'object-contain' : 'object-cover',
        owned === false && !trueColor && 'missing-visual',
        className,
      )}
    />
  );
}
