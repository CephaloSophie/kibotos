import { Boxes, ClipboardCheck, Layers, Library, ListChecks, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQueryState } from '../../../shared/hooks/useQueryState.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { Chip } from '../../../shared/ui/Chip.jsx';
import { InventoryBySeries } from '../components/InventoryBySeries.jsx';
import { InventoryCards } from '../components/InventoryCards.jsx';
import { InventoryIssues } from '../components/InventoryIssues.jsx';
import { InventorySession } from '../components/InventorySession.jsx';
import { InventorySummary } from '../components/InventorySummary.jsx';
import { useInventoryIssues } from '../inventoryQueries.js';

/**
 * Espace inventaire.
 *
 * Le but n'est pas d'afficher des chiffres de plus : c'est de **confronter**
 * l'application aux vraies cartes. D'où quatre entrées — la synthèse, le détail
 * par série, les cartes filtrables, et le pointage, qui est le seul endroit où
 * l'on déclare ce qu'on a réellement en main.
 */
const TABS = [
  { key: 'synthese', label: 'Synthèse', icon: Boxes },
  { key: 'series', label: 'Par série', icon: Library },
  { key: 'cartes', label: 'Cartes', icon: Layers },
  { key: 'pointage', label: 'Pointage', icon: ClipboardCheck },
  { key: 'soucis', label: 'Anomalies', icon: TriangleAlert },
];

export function Inventory() {
  const [query, setQuery] = useQueryState({ onglet: 'synthese' });
  const tab = TABS.some((t) => t.key === query.onglet) ? query.onglet : 'synthese';
  const { data: issues } = useInventoryIssues();
  const alerts = issues?.totals?.erreurs ?? 0;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Inventaire</h1>
          <p className="mt-1 text-sm text-slate-400">
            Vérifier que l'application dit bien ce que contiennent vos classeurs et vos boîtes.
          </p>
        </div>
        <Link to="/echanges">
          <Button variant="ghost"><ListChecks className="size-4" /> Échanges et cessions</Button>
        </Link>
      </header>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {TABS.map((t) => (
          <Chip
            key={t.key}
            active={tab === t.key}
            onClick={() => setQuery({ onglet: t.key, page: undefined })}
            count={t.key === 'soucis' && alerts ? alerts : undefined}
            tone={t.key === 'soucis' && alerts ? 'danger' : undefined}
          >
            <t.icon className="size-3.5" /> {t.label}
          </Chip>
        ))}
      </div>

      {tab === 'synthese' ? <InventorySummary /> : null}
      {tab === 'series' ? <InventoryBySeries query={query} setQuery={setQuery} /> : null}
      {tab === 'cartes' ? <InventoryCards query={query} setQuery={setQuery} /> : null}
      {tab === 'pointage' ? <InventorySession /> : null}
      {tab === 'soucis' ? <InventoryIssues /> : null}
    </div>
  );
}
