import { useState } from 'react';
import { LayoutDashboard, Plus, Star, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQueryState } from '../../../shared/hooks/useQueryState.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { EmptyState } from '../../../shared/ui/EmptyState.jsx';
import { Spinner } from '../../../shared/ui/Spinner.jsx';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { CardGrid } from '../../cards/components/CardGrid.jsx';
import { useCollectionCards } from '../../collection/collectionQueries.js';
import { CardDetail } from '../../collection/components/detail/CardDetail.jsx';
import { FavoriteCard } from '../components/FavoriteCard.jsx';
import { FavoriteEditor, PALETTE } from '../components/FavoriteEditor.jsx';
import { useFavoriteMutations } from '../favoriteMutations.js';
import { useFavorites } from '../favoriteQueries.js';

export function Favorites() {
  const toast = useToast();
  const [query, setQuery] = useQueryState({ filter: 'owned', sort: 'price', dir: 'desc', page: 1, limit: 48 });
  const [editing, setEditing] = useState(null);
  const [detail, setDetail] = useState(null);

  const { data: favData, isLoading } = useFavorites();
  const { removeFavorite, updateFavorite, createFavorite } = useFavoriteMutations();
  const favorites = favData?.data ?? [];

  const selected = query.favorite ?? '';
  const { data: cards, isFetching } = useCollectionCards(
    selected ? { ...query, favorite: selected } : { ...query, filter: 'favorites' },
  );

  const current = favorites.find((f) => f._id === selected);

  const remove = async (favorite) => {
    if (!window.confirm(`Supprimer la liste « ${favorite.name} » ? Les cartes restent dans la collection.`)) return;
    await removeFavorite.mutateAsync({ id: favorite._id });
    if (selected === favorite._id) setQuery({ favorite: undefined });
    toast.info('Liste supprimée');
  };

  const save = async (body) => {
    try {
      if (body._id) {
        await updateFavorite.mutateAsync({ id: body._id, name: body.name, color: body.color, emoji: body.emoji });
        toast.success('Liste mise à jour');
      } else {
        await createFavorite.mutateAsync({ name: body.name, color: body.color, emoji: body.emoji });
        toast.success(`Liste « ${body.name} » créée`);
      }
      setEditing(null);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold sm:text-3xl">Favoris</h1>
          <p className="mt-1 text-[0.86rem] text-muted">
            Créez autant de listes que vous voulez et assignez vos cartes en un clic.
          </p>
        </div>
        <Button variant="primary" onClick={() => setEditing({ name: '', color: PALETTE[favorites.length % PALETTE.length], emoji: '★' })}>
          <Plus className="size-4" /> Nouvelle liste
        </Button>
      </header>

      {isLoading ? (
        <div className="grid place-items-center py-20"><Spinner /></div>
      ) : favorites.length === 0 ? (
        <EmptyState
          icon={Star}
          title="Aucune liste de favoris"
          action={
            <Button variant="primary" onClick={() => setEditing({ name: '', color: PALETTE[0], emoji: '★' })}>
              <Plus className="size-4" /> Créer ma première liste
            </Button>
          }
        >
          Une liste regroupe les cartes que vous voulez garder sous la main : coups de cœur,
          cartes à échanger, pièces maîtresses…
        </EmptyState>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {favorites.map((f) => (
              <FavoriteCard
                key={f._id}
                favorite={f}
                selected={selected === f._id}
                onSelect={() => setQuery({ favorite: selected === f._id ? undefined : f._id, page: 1 })}
                onEdit={() => setEditing(f)}
                onRemove={() => remove(f)}
              />
            ))}
          </div>

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold">
                {current ? (
                  <span className="flex items-center gap-2">
                    <span>{current.emoji}</span> {current.name}
                  </span>
                ) : 'Toutes les cartes favorites'}
              </h2>
              {current && (
                <>
                  {/* Chaque liste a son propre tableau de bord. */}
                  <Button as={Link} to={`/?liste=${current._id}`} variant="ghost" size="sm">
                    <LayoutDashboard className="size-3.5" /> Tableau de bord de la liste
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setQuery({ favorite: undefined, page: 1 })}>
                    <X className="size-3.5" /> Voir toutes les listes
                  </Button>
                </>
              )}
            </div>

            <CardGrid
              cards={cards?.data}
              meta={cards?.meta}
              favorites={favorites}
              loading={isFetching}
              onPage={(page) => setQuery({ page })}
              onOpen={(card) => setDetail(card._id)}
              emptyTitle="Aucune carte dans cette sélection"
              emptyHint="Ouvrez une carte de votre collection pour l'assigner à une liste."
            />
          </section>
        </>
      )}

      <FavoriteEditor
        key={editing?._id ?? (editing ? 'new' : 'closed')}
        value={editing}
        onClose={() => setEditing(null)}
        onSave={save}
      />

      <CardDetail cardId={detail} open={!!detail} onClose={() => setDetail(null)} />
    </div>
  );
}
