import { useEffect, useRef, useState } from 'react';
import { ArrowDownUp, Search, SlidersHorizontal, X } from 'lucide-react';
import { Button } from '../../../shared/ui/Button.jsx';
import { Chip } from '../../../shared/ui/Chip.jsx';
import { Input } from '../../../shared/ui/Input.jsx';
import { Select } from '../../../shared/ui/Select.jsx';
import { cx } from '../../../shared/ui/cx.js';
import { FILTER_TABS, SORTS } from '../domain/filters.js';
import { AdvancedFilters } from './AdvancedFilters.jsx';

/**
 * Barre de filtres commune à la vue « série » et à la vue globale.
 * `tabs` permet de masquer les onglets non pertinents (vue globale).
 */
export function FilterBar({
  query, onChange, counts, favorites = [], tags = [], rarities = [],
  tabs = FILTER_TABS, sorts = SORTS, placeholder = 'Nom, numéro, illustrateur…',
}) {
  const [search, setSearch] = useState(query.q ?? '');
  const [open, setOpen] = useState(false);
  const timer = useRef(null);

  useEffect(() => { setSearch(query.q ?? ''); }, [query.q]);

  const debounced = (value) => {
    setSearch(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onChange({ q: value || undefined, page: 1 }), 320);
  };

  const activeExtras = [query.tag, query.favorite, query.rarity, query.priceMin, query.priceMax]
    .filter(Boolean).length;

  return (
    <div className="space-y-3">
      {/* Onglets de filtre : défilement horizontal sur mobile. */}
      {tabs.length > 0 && (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 hide-scrollbar">
          {tabs.map(({ key, label, icon: Icon }) => (
            <Chip
              key={key}
              active={(query.filter ?? tabs[0].key) === key}
              onClick={() => onChange({ filter: key, page: 1 })}
              count={counts?.[key]}
            >
              <Icon className="size-3.5" />
              {label}
            </Chip>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 basis-56">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-3)]" />
          <Input
            value={search}
            onChange={(e) => debounced(e.target.value)}
            placeholder={placeholder}
            className="pl-9 pr-9"
            aria-label="Rechercher"
          />
          {search && (
            <button
              type="button"
              onClick={() => debounced('')}
              className="absolute right-1 top-1/2 grid size-8 pointer-coarse:size-10 -translate-y-1/2 place-items-center rounded-lg text-[var(--text-3)] hover:bg-[var(--surface-3)] hover:text-[var(--text-1)]"
              aria-label="Effacer"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Select
            value={query.sort ?? 'index'}
            onChange={(e) => onChange({ sort: e.target.value, page: 1 })}
            aria-label="Trier par"
            className="w-auto min-w-40"
          >
            {sorts.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </Select>

          <Button
            variant="secondary"
            size="icon"
            title={query.dir === 'asc' ? 'Ordre croissant' : 'Ordre décroissant'}
            onClick={() => onChange({ dir: query.dir === 'asc' ? 'desc' : 'asc', page: 1 })}
          >
            <ArrowDownUp className={cx('size-4 transition-transform duration-300', query.dir === 'asc' && 'rotate-180')} />
          </Button>

          <Button
            variant={open || activeExtras ? 'primary' : 'secondary'}
            size="icon"
            title="Filtres avancés"
            onClick={() => setOpen((v) => !v)}
            className="relative"
          >
            <SlidersHorizontal className="size-4" />
            {activeExtras > 0 && (
              <span className="tabular absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-aqua-500 text-[0.72rem] font-bold text-white">
                {activeExtras}
              </span>
            )}
          </Button>
        </div>
      </div>

      {open && (
        <AdvancedFilters
          query={query}
          onChange={onChange}
          favorites={favorites}
          tags={tags}
          rarities={rarities}
          resettable={activeExtras > 0}
        />
      )}
    </div>
  );
}
