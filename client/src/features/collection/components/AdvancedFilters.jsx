import { X } from 'lucide-react';
import { Button } from '../../../shared/ui/Button.jsx';
import { Input } from '../../../shared/ui/Input.jsx';
import { Select } from '../../../shared/ui/Select.jsx';

/** Liste de favoris, étiquette, rareté et fourchette de prix. */
export function AdvancedFilters({ query, onChange, favorites, tags, rarities, resettable }) {
  return (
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

      {resettable && (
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
  );
}
