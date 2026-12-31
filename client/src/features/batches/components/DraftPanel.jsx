import { useEffect, useRef } from 'react';
import { Inbox, Undo2 } from 'lucide-react';
import { Button } from '../../../shared/ui/Button.jsx';
import { cx } from '../../../shared/ui/cx.js';
import { boosterUnit } from '../domain/draft.js';
import { DraftLine } from './DraftLine.jsx';

/** Le lot en direct : la dernière carte saisie en tête, et ce que pèse le booster. */
export function DraftPanel({ draft }) {
  const { lines, highlight, booster, load, full } = draft;
  const listRef = useRef(null);

  useEffect(() => {
    if (highlight) listRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [highlight]);

  return (
    <aside className="flex min-h-0 flex-col border-t border-[var(--line)] bg-[var(--surface-2)]/45 lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:border-t-0">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-3">
        <h3 className="text-[0.88rem] font-semibold">Dans ce lot</h3>
        <span
          className={cx(
            'tabular rounded-full border px-2 py-0.5 text-[0.72rem] font-semibold',
            full
              ? 'border-volt-400/50 bg-volt-400/15 text-accent'
              : 'border-[var(--line)] bg-[var(--surface-1)] text-[var(--text-2)]',
          )}
        >
          {load} / {booster.size}
          <span className="sr-only"> {boosterUnit(booster)} dans ce booster</span>
        </span>
      </div>

      <ul ref={listRef} className="min-h-28 flex-1 space-y-2 p-3 lg:max-h-[26rem] lg:overflow-y-auto">
        {lines.length === 0 ? (
          <li className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-center">
            <Inbox className="size-7 text-[var(--text-3)]" />
            <p className="text-[0.8rem] text-muted">
              Les cartes saisies apparaissent ici, avec leur visuel et ce que vous possédez déjà.
            </p>
          </li>
        ) : (
          lines.map((line, i) => (
            <DraftLine
              key={line.key}
              line={line}
              latest={i === 0 && lines.length > 1}
              highlight={highlight === line.card._id}
              onQuantity={(quantity) => draft.setQuantity(line, quantity)}
              onPrinting={(version) => draft.setPrinting(line, version)}
              onRemove={() => draft.remove(line)}
            />
          ))
        )}
      </ul>

      {lines.length > 0 && (
        <div className="border-t border-[var(--line)] px-4 py-2.5">
          <Button variant="ghost" size="xs" onClick={draft.clear} className="max-sm:min-h-10 max-sm:px-3">
            <Undo2 className="size-3.5" /> Vider le lot
          </Button>
        </div>
      )}
    </aside>
  );
}
