import { memo, useState } from 'react';
import {
  Check, Copy, Eye, ImageOff, Minus, Plus, Tag as TagIcon, X,
} from 'lucide-react';
import { imageUrl, money } from '../api.js';
import { Badge, cx } from './ui.jsx';
import { missingPrintings } from './GoalPicker.jsx';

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
          <span className="tabular text-[0.7rem] text-faint">{card?.number}</span>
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

const RARITY_TONE = (rarity = '') => {
  const r = rarity.toLowerCase();
  if (r.includes('hyper') || r.includes('spécial')) return 'violet';
  if (r.includes('illustration') || r.includes('ultra')) return 'aqua';
  if (r.includes('double') || r.includes('holo')) return 'volt';
  return 'neutral';
};

/**
 * Pastille d'état : possédée, en double, ou absente de la collection.
 *
 * `quantity` est le nombre d'exemplaires qui comptent dans le contexte affiché
 * — la quantité totale dans une série, ou ce qui reste disponible à partir du
 * niveau regardé.
 */
export function OwnedBadge({ quantity = 0, size = 'md', className, title }) {
  const owned = quantity > 0;
  const duplicated = quantity > 1;
  const dims = size === 'sm' ? 'size-5' : 'size-6';
  const icon = size === 'sm' ? 'size-3' : 'size-3.5';

  return (
    <span
      title={title ?? (owned
        ? `${quantity} exemplaire${quantity > 1 ? 's' : ''} en collection`
        : 'Carte non possédée')}
      className={cx(
        'grid shrink-0 place-items-center rounded-full border font-bold shadow-sm backdrop-blur-sm',
        dims,
        duplicated
          ? 'border-volt-300/70 bg-volt-400 text-ink-950'
          : owned
            ? 'border-mint-400/70 bg-mint-500 text-white'
            : 'border-[var(--line-strong)] bg-[var(--surface-1)]/85 text-[var(--text-3)]',
        className,
      )}
    >
      {owned ? <Check className={icon} strokeWidth={3.2} /> : <X className={icon} strokeWidth={3} />}
    </span>
  );
}

/** Compteur d'exemplaires, lisible d'un coup d'œil dans la grille. */
export function CopiesBadge({ quantity, className, tone, title }) {
  if (!quantity) return null;
  const duplicated = tone === undefined ? quantity > 1 : tone === 'volt';

  return (
    <span
      title={title ?? `${quantity} exemplaire${quantity > 1 ? 's' : ''}`}
      className={cx(
        'tabular inline-flex items-center gap-1 rounded-full border px-2 font-bold shadow-sm backdrop-blur-sm',
        duplicated
          ? 'h-7 border-volt-300/70 bg-volt-400 text-[0.84rem] text-ink-950'
          : 'h-6 border-mint-400/70 bg-mint-500 text-[0.74rem] text-white',
        className,
      )}
    >
      {duplicated && <Copy className="size-3" strokeWidth={2.6} />}
      ×{quantity}
    </span>
  );
}

/**
 * Exemplaires encore disponibles à partir d'un niveau : au niveau 2, une carte
 * détenue 3 fois en garnit l'emplacement et en laisse 2 pour la suite.
 */
export const atLevel = (quantity = 0, level = 1) =>
  (level > 1 ? Math.max(0, quantity - (level - 1)) : quantity);

/**
 * Vignette d'une carte. `card` porte l'état de possession calculé côté API
 * (quantity, tags, favoriteIds), que la carte soit possédée ou non.
 *
 * `level` dit quelle fois de la série on regarde : au niveau 2, une carte
 * détenue une seule fois s'affiche comme manquante, car il n'y a pas de
 * deuxième exemplaire pour garnir ce classeur.
 */
export const CardTile = memo(function CardTile({
  card, favorites = [], onOpen, onIncrement, onDecrement, eager, dense, level = 1,
}) {
  const quantity = card.quantity ?? 0;
  const available = card.levelQty ?? atLevel(quantity, level);
  const owned = available > 0;
  const duplicated = available > 1;
  const favs = (card.favoriteIds ?? [])
    .map((id) => favorites.find((f) => f._id === String(id)))
    .filter(Boolean);

  // La carte est là, mais pas tous les tirages que l'objectif demande.
  const printings = missingPrintings(card);
  const copiesTitle = level > 1
    ? `${quantity} exemplaire${quantity > 1 ? 's' : ''} au total — ${available} à partir de la ${level}ᵉ fois`
    : `${quantity} exemplaire${quantity > 1 ? 's' : ''}`;

  return (
    <article
      className={cx(
        // Hauteur commune à toute la ligne : les barres d'action s'alignent.
        'group relative flex h-full flex-col overflow-hidden rounded-2xl border transition-all duration-300',
        'bg-[var(--surface-1)] shadow-[var(--shadow-card)]',
        duplicated
          ? 'border-volt-400/45 ring-1 ring-volt-400/25 hover:-translate-y-1 hover:shadow-lift'
          : owned
            ? 'border-[var(--line)] hover:-translate-y-1 hover:border-mint-500/45 hover:shadow-lift'
            : 'border-dashed border-[var(--line-strong)]/70 hover:border-[var(--line-strong)]',
      )}
    >
      <button
        type="button"
        onClick={() => onOpen?.(card)}
        className="flex w-full flex-1 flex-col text-left"
        aria-label={`${card.name}, ${card.number}${quantity > 0 ? `, ${quantity} exemplaire${quantity > 1 ? 's' : ''}` : ', non possédée'}${level > 1 ? `, ${owned ? 'garnie' : 'absente'} pour la ${level}ᵉ fois` : ''} — voir le détail`}
      >
        <div className="relative overflow-hidden bg-[var(--surface-3)]">
          <CardVisual card={card} owned={owned} eager={eager} />

          {/* État de possession : toujours visible, même sur les manquantes. */}
          <OwnedBadge
            quantity={available}
            className="absolute left-2 top-2"
            title={level > 1
              ? (owned
                ? `Garnie pour la ${level}ᵉ fois — ${quantity} exemplaire${quantity > 1 ? 's' : ''} au total`
                : `Pas de ${level}ᵉ exemplaire — ${quantity} en collection`)
              : undefined}
          />

          {/* Nombre d'exemplaires, mis en avant dès qu'il y a doublon. */}
          {quantity > 0 && (
            <CopiesBadge
              quantity={quantity}
              tone={duplicated ? 'volt' : 'mint'}
              title={copiesTitle}
              className="absolute right-2 top-2"
            />
          )}

          {/* Favoris : un point par liste. */}
          {favs.length > 0 && (
            <div className="absolute left-2 top-10 flex flex-col items-start gap-1">
              {favs.slice(0, 3).map((f) => (
                <span
                  key={f._id}
                  title={f.name}
                  className="grid size-5 place-items-center rounded-full text-[0.6rem] shadow-sm ring-1 ring-ink-950/30"
                  style={{ background: f.color }}
                >
                  {f.emoji ?? '★'}
                </span>
              ))}
              {favs.length > 3 && (
                <span className="tabular rounded-full bg-ink-950/70 px-1.5 text-[0.62rem] font-semibold text-white/85">
                  +{favs.length - 3}
                </span>
              )}
            </div>
          )}

          {/* Mention explicite pour les cartes absentes de la collection. */}
          {!owned && (
            <div className="absolute inset-x-0 bottom-0 flex justify-center bg-gradient-to-t from-ink-950/85 via-ink-950/25 to-transparent p-2.5 pt-8">
              {/* Posée sur l'image assombrie : texte clair dans les deux thèmes. */}
              <span className="rounded-full border border-white/25 bg-ink-950/75 px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-wide text-white/85 backdrop-blur-sm">
                {level > 1 ? `Pas de ${level}ᵉ exemplaire` : 'Non possédée'}
              </span>
            </div>
          )}
        </div>

        <div className={cx('flex flex-1 flex-col gap-1.5', dense ? 'p-2.5' : 'p-3')}>
          <div className="flex items-baseline justify-between gap-2">
            <span className="tabular text-[0.72rem] font-semibold text-accent">{card.number}</span>
            <span className="tabular text-[0.76rem] font-semibold">{money(card.priceEur)}</span>
          </div>

          <h3 className={cx('truncate font-medium leading-tight', dense ? 'text-[0.8rem]' : 'text-[0.88rem]')} title={card.name}>
            {card.name}
          </h3>

          {printings && (
            <div className="truncate text-[0.74rem] font-semibold text-rose" title={`À trouver pour l'objectif : ${printings}`}>
              {printings} à trouver
            </div>
          )}

          {/* Valeur cumulée quand la carte est détenue plusieurs fois. */}
          {quantity > 1 && card.priceEur != null && (
            <div className="tabular text-[0.7rem] font-medium text-accent">
              {quantity} × {money(card.priceEur)} = {money(card.priceEur * quantity)}
            </div>
          )}

          <div className="mt-auto flex min-h-5 flex-wrap items-center gap-1 pt-0.5">
            {card.rarity && (
              <Badge tone={RARITY_TONE(card.rarity)} title={card.rarity}>
                <span className="max-w-24 truncate">{card.rarity}</span>
              </Badge>
            )}
            {(card.tags ?? []).slice(0, 2).map((t) => (
              <Badge key={t} tone="neutral" title={`Tag : ${t}`}>
                <TagIcon className="size-2.5" />
                <span className="max-w-20 truncate">{t}</span>
              </Badge>
            ))}
            {(card.tags ?? []).length > 2 && (
              <Badge tone="neutral">+{card.tags.length - 2}</Badge>
            )}
          </div>
        </div>
      </button>

      {/* Barre d'actions : accès au détail et ajustement des exemplaires. */}
      <div className="flex items-center justify-between gap-1 border-t border-[var(--line)] bg-[var(--surface-2)]/60 px-1.5 py-1">
        <button
          type="button"
          onClick={() => onOpen?.(card)}
          title="Voir le détail de la carte"
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[0.72rem] font-medium text-[var(--text-2)] transition-colors hover:bg-[var(--surface-3)] hover:text-[var(--text-1)]"
        >
          <Eye className="size-3.5" /> Détail
        </button>

        {onIncrement && (
          <span className="flex items-center gap-0.5">
            {owned && (
              <button
                type="button"
                onClick={() => onDecrement?.(card)}
                title="Retirer un exemplaire"
                className="grid size-7 place-items-center rounded-lg text-[var(--text-2)] transition-colors hover:bg-rose-500/15 hover:text-rose"
              >
                <Minus className="size-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onIncrement?.(card)}
              title={owned ? 'Ajouter un exemplaire' : 'Ajouter à ma collection'}
              className={cx(
                'grid size-7 place-items-center rounded-lg transition-colors',
                owned ? 'text-accent hover:bg-volt-400/20' : 'text-mint hover:bg-mint-500/15',
              )}
            >
              <Plus className="size-3.5" />
            </button>
          </span>
        )}
      </div>

    </article>
  );
});

/** Ligne compacte : listes d'ajout, récapitulatifs de lot. */
export function CardRow({ card, right, onClick, className, note }) {
  const owned = (card.quantity ?? 0) > 0;
  return (
    <div
      className={cx(
        'flex items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-2 transition-colors',
        onClick && 'cursor-pointer hover:border-[var(--line-strong)]',
        className,
      )}
      onClick={onClick}
    >
      <div className="w-11 shrink-0 overflow-hidden rounded-lg border border-[var(--line)]">
        <CardVisual card={card} owned={owned || undefined} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="tabular text-[0.72rem] font-semibold text-accent">{card.number}</span>
          {card.seriesName && <span className="truncate text-[0.68rem] text-faint">{card.seriesName}</span>}
        </div>
        <div className="truncate text-[0.84rem] font-medium leading-tight">{card.name}</div>
        {note ?? (
          <div className="tabular mt-0.5 text-[0.72rem] text-muted">{money(card.priceEur)}</div>
        )}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}
