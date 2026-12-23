import { CalendarDays, Layers, Trash2 } from 'lucide-react';
import { dateInput } from '../../../../shared/format/dates.js';
import { useCopyMutations } from '../../copyMutations.js';
import { DetailSection } from './DetailSection.jsx';

/** Les exemplaires possédés, chacun avec sa date d'obtention, modifiable. */
export function CardCopies({ card }) {
  const { updateCopy, removeCopy } = useCopyMutations();
  const copies = card.copies ?? [];

  return (
    <DetailSection icon={Layers} title={<>Exemplaires ({copies.length})</>}>
      <ul className="space-y-1.5">
        {copies.map((copy, i) => (
          <li
            key={copy._id}
            className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] px-2.5 py-1.5"
          >
            <span className="tabular w-6 shrink-0 text-[0.75rem] font-semibold text-faint">#{i + 1}</span>
            <CalendarDays className="size-3.5 shrink-0 text-[var(--text-3)]" />
            <input
              type="date"
              value={dateInput(copy.acquiredAt)}
              onChange={(e) => updateCopy.mutateAsync({ cardId: card._id, copyId: copy._id, acquiredAt: e.target.value })}
              className="min-w-0 flex-1 bg-transparent text-[0.8rem] outline-none"
            />
            <button
              type="button"
              onClick={() => removeCopy.mutateAsync({ cardId: card._id, copyId: copy._id })}
              className="grid size-6 shrink-0 place-items-center rounded-lg text-[var(--text-3)] hover:bg-rose-500/15 hover:text-rose"
              aria-label="Supprimer cet exemplaire"
            >
              <Trash2 className="size-3.5" />
            </button>
          </li>
        ))}
      </ul>
    </DetailSection>
  );
}
