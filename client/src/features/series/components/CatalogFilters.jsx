import { Images, Search, X } from 'lucide-react';
import { Chip } from '../../../shared/ui/Chip.jsx';
import { FilterRow } from '../../../shared/ui/FilterRow.jsx';
import { Input } from '../../../shared/ui/Input.jsx';
import { Select } from '../../../shared/ui/Select.jsx';

const STATUS = [
  { key: '', label: 'Toutes' },
  { key: 'started', label: 'En cours' },
  { key: 'complete', label: 'Complètes' },
  { key: 'empty', label: 'Jamais ouvertes' },
];

const SORTS = [
  { key: 'tracked', label: 'Suivies d\'abord' },
  { key: 'name', label: 'Nom' },
  { key: 'set', label: 'Numéro de série' },
  { key: 'completion', label: 'Progression' },
  { key: 'value', label: 'Valeur possédée' },
  { key: 'owned', label: 'Exemplaires' },
  { key: 'release', label: 'Date de sortie' },
];

/** Chercher, filtrer et trier les séries du catalogue. */
export function CatalogFilters({ query, setQuery, preview, onTogglePreview }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 basis-56">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-3)]" />
          <Input
            defaultValue={query.q ?? ''}
            onChange={(e) => setQuery({ q: e.target.value || undefined, page: 1 })}
            placeholder="Nom, code ou numéro de série…"
            className="pl-9"
            aria-label="Rechercher une série"
          />
        </div>

        <FilterRow>
          <Chip
            active={query.tracked === 'true'}
            onClick={() => setQuery({ tracked: query.tracked === 'true' ? undefined : 'true', page: 1 })}
          >
            Suivies seulement
          </Chip>

          <Chip
            active={preview}
            onClick={onTogglePreview}
            title="Afficher un aperçu des cartes de chaque série"
          >
            <Images className="size-3.5" /> Aperçu des cartes
          </Chip>

          <Select
            value={query.sort ?? 'tracked'}
            onChange={(e) => setQuery({ sort: e.target.value, page: 1 })}
            className="w-auto min-w-44"
            aria-label="Trier les séries"
          >
            {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </Select>
        </FilterRow>
      </div>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 hide-scrollbar">
        {STATUS.map((s) => (
          <Chip
            key={s.key || 'all'}
            active={(query.status ?? '') === s.key}
            onClick={() => setQuery({ status: s.key || undefined, page: 1 })}
          >
            {s.label}
          </Chip>
        ))}
        {(query.q || query.tracked || query.status) && (
          <Chip onClick={() => setQuery({ q: undefined, tracked: undefined, status: undefined, page: 1 })}>
            <X className="size-3.5" /> Réinitialiser
          </Chip>
        )}
      </div>
    </div>
  );
}
