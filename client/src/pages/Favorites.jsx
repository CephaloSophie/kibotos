import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, LayoutDashboard, Pencil, Plus, Star, Trash2, X } from 'lucide-react';
import { count, money } from '../api.js';
import {
  useCollectionCards, useCollectionMutations, useFavorites, useQueryState,
} from '../hooks.js';
import {
  Button, EmptyState, Field, Input, Modal, Spinner, cx, useToast,
} from '../components/ui.jsx';
import { CardGrid } from '../components/CardGrid.jsx';
import { CardDetail } from '../components/CardDetail.jsx';

const PALETTE = ['#f43f5e', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#eab308'];
const EMOJIS = ['★', '❤️', '💎', '🔁', '🔥', '🏆', '🌟', '🎯', '🧊', '⚡'];

export default function Favorites() {
  const toast = useToast();
  const [query, setQuery] = useQueryState({ filter: 'owned', sort: 'price', dir: 'desc', page: 1, limit: 48 });
  const [editing, setEditing] = useState(null);
  const [detail, setDetail] = useState(null);

  const { data: favData, isLoading } = useFavorites();
  const m = useCollectionMutations();
  const favorites = favData?.data ?? [];

  const selected = query.favorite ?? '';
  const { data: cards, isFetching } = useCollectionCards(
    selected ? { ...query, favorite: selected } : { ...query, filter: 'favorites' },
  );

  const current = favorites.find((f) => f._id === selected);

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
              <article
                key={f._id}
                className={cx(
                  'surface group relative overflow-hidden rounded-2xl p-4 transition-all duration-300',
                  selected === f._id ? 'ring-2' : 'hover:-translate-y-0.5 hover:shadow-lift',
                )}
                style={selected === f._id ? { '--tw-ring-color': f.color } : undefined}
              >
                <span
                  className="absolute inset-x-0 top-0 h-1"
                  style={{ background: f.color }}
                  aria-hidden
                />

                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => setQuery({ favorite: selected === f._id ? undefined : f._id, page: 1 })}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="grid size-8 shrink-0 place-items-center rounded-xl text-base shadow-sm"
                        style={{ background: f.color }}
                      >
                        {f.emoji}
                      </span>
                      <h2 className="truncate font-display text-[1.02rem] font-semibold">{f.name}</h2>
                    </div>
                    <p className="tabular mt-2 text-[0.78rem] text-muted">
                      {count(f.cards)} carte{f.cards > 1 ? 's' : ''} · {count(f.copies)} ex. ·{' '}
                      <span className="font-semibold text-[var(--text-1)]">{money(f.valueEur)}</span>
                    </p>
                  </button>

                  <div className="flex shrink-0 gap-0.5">
                    <Button variant="ghost" size="iconSm" onClick={() => setEditing(f)} title="Renommer">
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost" size="iconSm" className="hover:text-rose" title="Supprimer la liste"
                      onClick={async () => {
                        if (!window.confirm(`Supprimer la liste « ${f.name} » ? Les cartes restent dans la collection.`)) return;
                        await m.removeFavorite.mutateAsync({ id: f._id });
                        if (selected === f._id) setQuery({ favorite: undefined });
                        toast.info('Liste supprimée');
                      }}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </article>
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
        onSave={async (body) => {
          try {
            if (body._id) {
              await m.updateFavorite.mutateAsync({ id: body._id, name: body.name, color: body.color, emoji: body.emoji });
              toast.success('Liste mise à jour');
            } else {
              await m.createFavorite.mutateAsync({ name: body.name, color: body.color, emoji: body.emoji });
              toast.success(`Liste « ${body.name} » créée`);
            }
            setEditing(null);
          } catch (err) {
            toast.error(err.message);
          }
        }}
      />

      <CardDetail cardId={detail} open={!!detail} onClose={() => setDetail(null)} />
    </div>
  );
}

function FavoriteEditor({ value, onClose, onSave }) {
  const [draft, setDraft] = useState(value);
  const open = !!value;

  if (!open || !draft) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={draft._id ? 'Modifier la liste' : 'Nouvelle liste de favoris'}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Annuler</Button>
          <Button variant="primary" disabled={!draft.name?.trim()} onClick={() => onSave(draft)}>
            <Check className="size-4" /> Enregistrer
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="Nom de la liste">
          <Input
            autoFocus
            value={draft.name ?? ''}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            onKeyDown={(e) => { if (e.key === 'Enter' && draft.name?.trim()) onSave(draft); }}
            placeholder="Coups de cœur, à échanger…"
          />
        </Field>

        <Field label="Icône">
          <div className="flex flex-wrap gap-1.5">
            {EMOJIS.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => setDraft({ ...draft, emoji: e })}
                className={cx(
                  'grid size-9 place-items-center rounded-xl border text-base transition-all',
                  draft.emoji === e
                    ? 'border-volt-400/60 bg-volt-400/15'
                    : 'border-[var(--line)] bg-[var(--surface-2)] hover:border-[var(--line-strong)]',
                )}
              >
                {e}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Couleur">
          <div className="flex flex-wrap gap-2">
            {PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setDraft({ ...draft, color: c })}
                className={cx(
                  'size-8 rounded-xl transition-all',
                  draft.color === c ? 'ring-2 ring-offset-2 ring-offset-[var(--surface-1)]' : 'opacity-70 hover:opacity-100',
                )}
                style={{ background: c, '--tw-ring-color': c }}
                aria-label={`Couleur ${c}`}
              />
            ))}
          </div>
        </Field>
      </div>
    </Modal>
  );
}
