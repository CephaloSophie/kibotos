import { cx } from '../../../shared/ui/cx.js';
import { CardBack } from '../../cards/components/CardBack.jsx';
import { CardVisual } from '../../cards/components/CardVisual.jsx';
import { DepthMark } from './DepthMark.jsx';
import { SlotMark } from './SlotMark.jsx';

/*
 * Plus la carte vue au travers est loin, plus elle s'efface **et** se trouble :
 * c'est ce qui dit « ce n'est pas la carte de cette page ». Cinq pas suffisent
 * — au-delà, on ne distingue plus grand-chose dans un vrai classeur non plus.
 */
const DEPTH_FADE = [0.46, 0.34, 0.25, 0.19, 0.15];

const DEPTH_BLUR = [0.6, 1.4, 2.2, 3, 3.6];

/**
 * Pochette vide d'un classeur transparent : ce que le plastique laisse voir en
 * remontant les pages.
 *
 * Une feuille a deux faces. À la première page traversée on regarde la
 * pochette d'en face par l'arrière : c'est le DOS de la carte qui apparaît.
 * À la suivante on retrouve un recto, puis un dos, et ainsi de suite — d'où
 * `ghost.face`. Plus on regarde loin, plus l'image s'efface : la profondeur
 * se lit à l'opacité, et se compte sur les points en haut à droite.
 */
export function GhostPocket({ card, ghost, highlighted, backImage, showEmpty, immersive, slot, onOpenCard }) {
  const fill = immersive ? 'h-full' : 'card-ratio';
  const depth = ghost.depth ?? 1;
  const isBack = ghost.face === 'back';
  const step = Math.min(depth, DEPTH_FADE.length) - 1;
  const fade = DEPTH_FADE[step];
  const blur = DEPTH_BLUR[step];
  // « dos » / « recto » : sans ce mot, le numéro se confondrait avec celui
  // de la pochette elle-même.
  const provenance = `${isBack ? 'dos' : 'recto'} · ${ghost.card.number}`;

  return (
    <div
      className={cx(
        'pocket-glass group relative overflow-hidden rounded-lg border border-[var(--line)]',
        'bg-[var(--surface-2)]/70 transition-all duration-200 hover:-translate-y-0.5',
        highlighted && 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface-1)]',
      )}
    >
      <button
        type="button"
        disabled={!card}
        onClick={() => onOpenCard?.(card)}
        className="block w-full text-left"
        title={`${card ? `${card.number} — ${card.name} · manquante` : 'Pochette vide'}. Au travers, ${depth === 1 ? 'une page' : `${depth} pages`} plus loin : ${isBack ? 'le dos de la carte' : 'la carte'} ${ghost.card.number} (page ${ghost.page}, pochette ${ghost.slot}).`}
      >
        <span
          className="block saturate-[0.6]"
          style={{ opacity: fade, filter: `blur(${blur}px)` }}
        >
          {isBack
            ? <span className={cx(fill, 'block')}><CardBack src={backImage} /></span>
            : <CardVisual card={ghost.card} trueColor fit="contain" ratio={!immersive} />}
        </span>

        {/* Le numéro de la pochette reste lisible : c'est elle qui manque. */}
        {card && <span className="absolute inset-0 grid place-items-center">
          <span className="tabular rounded-md border border-dashed border-[var(--line-strong)] bg-[var(--surface-1)]/70 px-1.5 py-0.5 text-[0.72rem] font-semibold text-[var(--text-2)] backdrop-blur-[1px]">
            {card.number}
          </span>
        </span>}

        {/* Repère de place : la grille du classeur reste lisible même quand
            la pochette laisse voir une autre carte. */}
        {showEmpty ? (
          <>
            <span className="pointer-events-none absolute inset-0 rounded-[inherit] bg-ink-950/55 ring-1 ring-inset ring-white/15" />
            <SlotMark slot={slot} />
          </>
        ) : null}

        <DepthMark depth={depth} />

        <span className="tabular absolute inset-x-0 bottom-0 truncate bg-ink-950/60 px-1.5 py-0.5 text-center text-[0.72rem] text-white/60 backdrop-blur-sm">
          {provenance} p.{ghost.page}
        </span>
      </button>
    </div>
  );
}
