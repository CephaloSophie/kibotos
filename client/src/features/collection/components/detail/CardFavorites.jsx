import { Star } from 'lucide-react';
import { useToast } from '../../../../shared/ui/ToastProvider.jsx';
import { cx } from '../../../../shared/ui/cx.js';
import { useFavoriteMutations } from '../../../favorites/favoriteMutations.js';
import { useFavorites } from '../../../favorites/favoriteQueries.js';
import { DetailSection } from './DetailSection.jsx';

/** Les listes de favoris ; un clic y met la carte, ou l'en retire. */
export function CardFavorites({ card, owned }) {
  const toast = useToast();
  const { data } = useFavorites();
  const { assignFavorite } = useFavoriteMutations();
  const favorites = data?.data ?? [];
  const holds = (favorite) => (card.favoriteIds ?? []).map(String).includes(favorite._id);

  const toggle = async (favorite) => {
    if (!owned) { toast.error('Ajoutez d\'abord la carte à votre collection'); return; }
    await assignFavorite.mutateAsync({ favoriteId: favorite._id, cardId: card._id, remove: holds(favorite) });
  };

  return (
    <DetailSection icon={Star} title="Listes de favoris">
      <div className="flex flex-wrap gap-1.5">
        {favorites.length === 0 && (
          <p className="text-[0.8rem] text-muted">Aucune liste — créez-en depuis l'onglet Favoris.</p>
        )}
        {favorites.map((f) => {
          const active = holds(f);
          return (
            <button
              key={f._id}
              type="button"
              onClick={() => toggle(f)}
              className={cx(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.78rem] transition-all',
                active
                  ? 'font-semibold text-ink-950'
                  : 'border-[var(--line)] bg-[var(--surface-1)] text-[var(--text-2)] hover:border-[var(--line-strong)]',
              )}
              style={active ? { background: f.color, borderColor: f.color } : undefined}
            >
              <span>{f.emoji}</span>{f.name}
            </button>
          );
        })}
      </div>
    </DetailSection>
  );
}
