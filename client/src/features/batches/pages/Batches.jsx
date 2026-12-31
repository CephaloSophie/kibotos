import { useEffect } from 'react';
import { History } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState } from '../../../shared/ui/EmptyState.jsx';
import { Pagination } from '../../../shared/ui/Pagination.jsx';
import { Spinner } from '../../../shared/ui/Spinner.jsx';
import { useBatches } from '../batchQueries.js';
import { BatchCard } from '../components/BatchCard.jsx';

/**
 * Historique des lots d'ajout. Chaque lot reste modifiable après validation :
 * corriger une quantité, remplacer une carte, retirer une ligne, annuler le lot.
 */
export function Batches() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page')) || 1;
  const openId = params.get('lot');

  const { data, isFetching } = useBatches({ page, limit: 20 });
  const list = data?.data ?? [];
  const firstId = list[0]?._id;

  useEffect(() => {
    if (!openId && firstId) {
      setParams((p) => { const n = new URLSearchParams(p); n.set('lot', firstId); return n; }, { replace: true });
    }
  }, [openId, firstId, setParams]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">Historique des ajouts</h1>
        <p className="mt-1 text-[0.86rem] text-muted">
          Chaque validation forme un lot, que vous pouvez corriger ou annuler après coup.
        </p>
      </header>

      {isFetching && !list.length ? (
        <div className="grid place-items-center py-20"><Spinner /></div>
      ) : !list.length ? (
        <EmptyState icon={History} title="Aucun lot pour le moment">
          Les cartes ajoutées via la fenêtre « Ajouter des cartes » apparaîtront ici.
        </EmptyState>
      ) : (
        <>
          <ul className="space-y-3">
            {list.map((b) => (
              <BatchCard
                key={b._id}
                batch={b}
                expanded={openId === b._id}
                onToggle={() => setParams((p) => {
                  const n = new URLSearchParams(p);
                  if (openId === b._id) n.delete('lot'); else n.set('lot', b._id);
                  return n;
                }, { replace: true })}
              />
            ))}
          </ul>

          <Pagination
            meta={data.meta}
            onPage={(next) => setParams((p) => {
              const n = new URLSearchParams(p); n.set('page', String(next)); return n;
            })}
          />
        </>
      )}
    </div>
  );
}
