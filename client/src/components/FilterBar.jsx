import { useEffect, useRef, useState } from 'react';
import {
  ArrowDownUp, CircleSlash, Copy, Grid2x2, Search, SlidersHorizontal, Sparkles, Star, Tag as TagIcon, X,
} from 'lucide-react';
import { Button, Chip, Input, Select, cx } from './ui.jsx';

const FILTER_TABS = [
  { key: 'all', label: 'Toutes', icon: Grid2x2 },
  { key: 'owned', label: 'Possédées', icon: Sparkles },
  { key: 'missing', label: 'Manquantes', icon: CircleSlash },
  { key: 'duplicates', label: 'Doublons', icon: Copy },
  { key: 'favorites', label: 'Favorites', icon: Star },
  { key: 'tagged', label: 'Étiquetées', icon: TagIcon },
];

const SORTS = [
  { key: 'index', label: 'Numéro dans la série' },
  { key: 'acquired', label: "Date d'obtention" },
  { key: 'price', label: 'Valeur' },
  { key: 'name', label: 'Nom' },
  { key: 'quantity', label: 'Exemplaires' },
  { key: 'rarity', label: 'Rareté' },
];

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
              className="absolute right-2.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-lg text-[var(--text-3)] hover:bg-[var(--surface-3)] hover:text-[var(--text-1)]"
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
              <span className="tabular absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-aqua-500 text-[0.6rem] font-bold text-white">
                {activeExtras}
              </span>
            )}
          </Button>
        </div>
      </div>

      {open && (
        <div className="surface-2 grid gap-3 rounded-2xl p-3.5 anim-rise sm:grid-cols-2 lg:grid-cols-4">
          <label className="block">
            <span className="mb-1.5 block text-[0.74rem] font-medium text-[var(--text-2)]">Liste de favoris</span>
            <Select
              value={query.favorite ?? ''}
              onChange={(e) => onChange({ favorite: e.target.value || undefined, page: 1 })}
            >
              <option value="">Toutes</option>
              {favorites.map((f) => (
                <option key={f._id} value={f._id}>{f.emoji} {f.name} ({f.cards})</option>
              ))}
            </Select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[0.74rem] font-medium text-[var(--text-2)]">Étiquette</span>
            <Select
              value={query.tag ?? ''}
              onChange={(e) => onChange({ tag: e.target.value || undefined, page: 1 })}
            >
              <option value="">Toutes</option>
              {tags.map((t) => <option key={t.name} value={t.name}>{t.name} ({t.count})</option>)}
            </Select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[0.74rem] font-medium text-[var(--text-2)]">Rareté</span>
            <Select
              value={query.rarity ?? ''}
              onChange={(e) => onChange({ rarity: e.target.value || undefined, page: 1 })}
            >
              <option value="">Toutes</option>
              {rarities.map((r) => <option key={r} value={r}>{r}</option>)}
            </Select>
          </label>

          <div className="flex items-end gap-2">
            <label className="block flex-1">
              <span className="mb-1.5 block text-[0.74rem] font-medium text-[var(--text-2)]">Prix min</span>
              <Input
                type="number" step="0.01" min="0" inputMode="decimal" placeholder="0"
                value={query.priceMin ?? ''}
                onChange={(e) => onChange({ priceMin: e.target.value || undefined, page: 1 })}
              />
            </label>
            <label className="block flex-1">
              <span className="mb-1.5 block text-[0.74rem] font-medium text-[var(--text-2)]">Prix max</span>
              <Input
                type="number" step="0.01" min="0" inputMode="decimal" placeholder="∞"
                value={query.priceMax ?? ''}
                onChange={(e) => onChange({ priceMax: e.target.value || undefined, page: 1 })}
              />
            </label>
          </div>

          {activeExtras > 0 && (
            <div className="sm:col-span-2 lg:col-span-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onChange({
                  favorite: undefined, tag: undefined, rarity: undefined,
                  priceMin: undefined, priceMax: undefined, page: 1,
                })}
              >
                <X className="size-3.5" /> Réinitialiser les filtres avancés
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export { FILTER_TABS, SORTS };
