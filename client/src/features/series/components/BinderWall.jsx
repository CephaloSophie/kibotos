import { useMemo, useState } from 'react';
import { CheckSquare } from 'lucide-react';
import { counted } from '../../../shared/format/numbers.js';
import { useDebounced } from '../../../shared/hooks/useDebounced.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { Chip } from '../../../shared/ui/Chip.jsx';
import { Spinner } from '../../../shared/ui/Spinner.jsx';
import { binderWall } from '../../binders/domain/binderWall.js';
import { wallEntries, wallFilter } from '../domain/shelf.js';
import { useTrackedSeries } from '../seriesQueries.js';
import { WallBinder } from './WallBinder.jsx';
import { WallSettings } from './WallSettings.jsx';

const sectionId = (index) => `mur-${index}`;

/** Tous les classeurs sur une page, là où ils sont rangés : deux ou cinq cents, on y retrouve le sien d'un coup d'œil. `empty` : ce qu'on montre à qui n'en a pas. */
export function BinderWall({ order, search, starred, empty }) {
  const { data, isLoading } = useTrackedSeries();
  const typed = useDebounced(search ?? '', 120);
  const [chosen, setChosen] = useState(null);
  const entries = useMemo(() => wallEntries(data?.data ?? []), [data]);
  const shown = useMemo(() => wallFilter(entries, { search: typed, starred }), [entries, typed, starred]);
  const groups = useMemo(() => binderWall(shown, order), [shown, order]);
  const places = useMemo(() => [...new Set(entries.map((entry) => entry.place).filter(Boolean))].sort(), [entries]);

  const choose = (ids, on) => setChosen((before) => {
    const next = new Set(before);
    for (const id of ids) { if (on) next.add(id); else next.delete(id); }
    return next;
  });

  if (isLoading) return <div className="grid place-items-center py-20"><Spinner /></div>;
  if (!entries.length) return empty;
  if (!shown.length) return <p className="py-16 text-center text-muted">Aucun classeur ne répond à cette recherche.</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="tabular mr-auto text-[0.8rem] text-muted">{counted(shown.length, 'classeur')}</p>
        {groups.length > 1 && (
          <div className="order-last flex basis-full gap-2 overflow-x-auto pb-1 sm:order-none sm:basis-auto sm:flex-wrap sm:pb-0">
            {groups.map((group, i) => (
              <Chip key={group.label} count={group.entries.length} onClick={() => document.getElementById(sectionId(i))?.scrollIntoView({ block: 'start', behavior: 'smooth' })}>{group.label}</Chip>
            ))}
          </div>
        )}
        {!chosen && <Button size="sm" onClick={() => setChosen(new Set())}><CheckSquare className="size-4" /> Ranger</Button>}
      </div>

      {groups.map((group, i) => (
        <section key={group.label} id={sectionId(i)} className="scroll-mt-20 space-y-2">
          {group.label && (
            <h2 className="flex items-center gap-3 font-display text-lg font-semibold">
              {group.label}
              {chosen && <Button size="xs" variant="outline" onClick={() => choose(group.entries.map((entry) => entry.id), !group.entries.every((entry) => chosen.has(entry.id)))}>Tout choisir</Button>}
            </h2>
          )}
          <div className="grid grid-cols-[repeat(auto-fill,minmax(4.9rem,1fr))] gap-2 sm:grid-cols-[repeat(auto-fill,minmax(6.25rem,1fr))]">
            {group.entries.map((entry) => (
              <WallBinder key={entry.id} entry={entry} choosing={Boolean(chosen)} chosen={Boolean(chosen?.has(entry.id))} onChoose={choose} />
            ))}
          </div>
        </section>
      ))}
      {chosen && <WallSettings chosen={chosen} places={places} onDone={() => setChosen(null)} />}
    </div>
  );
}
