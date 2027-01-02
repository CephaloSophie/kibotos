import { cx } from '../../../../shared/ui/cx.js';

/** Pendant qu'on range, chaque pochette se prend et reçoit : au doigt, à la souris ou au clavier. */
export function ArrangeSlot({ pocket, card, arrange, children }) {
  const { held, touch, take, apply, busy } = arrange;
  const mine = held?.pocket === pocket;
  // Un vide voulu se referme d'un toucher : les cartes suivantes remontent.
  const hole = !card && !held && arrange.blanks.includes(pocket);
  const name = card ? `${card.number} ${card.name}` : 'Pochette vide';
  const label = hole ? 'Refermer cette pochette laissée vide' : mine ? `Reposer ${name}` : held ? `Poser ici : ${name}` : card ? `Prendre ${name}` : name;
  return (
    <div className={cx('relative rounded-lg', mine && 'z-10 -translate-y-1 scale-105 shadow-lift transition-transform')}>
      {children}
      <button
        type="button"
        aria-label={label}
        title={label}
        disabled={busy || (!held && !card && !hole)}
        draggable={!!card}
        onClick={() => (hole ? apply({ action: 'blank', pocket, on: false }) : touch(pocket, card))}
        onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; take(pocket, card); }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); touch(pocket, card); }}
        className={cx(
          'absolute inset-0 grid place-items-center rounded-lg ring-inset transition-shadow',
          mine ? 'ring-[3px] ring-[var(--accent)]' : held ? 'ring-2 ring-[var(--accent)]/45 hover:ring-[var(--accent)]' : 'cursor-grab hover:ring-2 hover:ring-[var(--accent)]',
        )}
      >
        {hole && <span className="text-[0.72rem] text-[var(--text-2)]">vide</span>}
      </button>
    </div>
  );
}
