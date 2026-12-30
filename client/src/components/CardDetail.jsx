import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight, CalendarDays, ExternalLink, Layers, Maximize2, Minus, Plus, Star,
  Tag as TagIcon, Trash2, X,
} from 'lucide-react';
import { dateInput, dateShort, money } from '../api.js';
import { useCardDetail, useCollectionMutations, useFavorites, useTags } from '../hooks.js';
import { Badge, Button, Input, Modal, Spinner, cx, useToast } from './ui.jsx';
import { CardVisual, CopiesBadge, OwnedBadge } from './CardTile.jsx';
import { CardZoom } from './CardZoom.jsx';
import MovementModal from './MovementModal.jsx';

/** Fiche complète d'une carte : possession, exemplaires, étiquettes, favoris. */
export function CardDetail({ cardId, open, onClose }) {
  const toast = useToast();
  const { data: card, isLoading } = useCardDetail(open ? cardId : null);
  const { data: favData } = useFavorites();
  const { data: tagData } = useTags();
  const m = useCollectionMutations();

  const [tagDraft, setTagDraft] = useState('');
  const [zoom, setZoom] = useState(false);
  const [ceding, setCeding] = useState(false);
  useEffect(() => { setTagDraft(''); setZoom(false); setCeding(false); }, [cardId]);

  const favorites = favData?.data ?? [];
  const knownTags = (tagData?.data ?? []).map((t) => t.name);
  const owned = (card?.quantity ?? 0) > 0;

  const suggestions = useMemo(
    () => knownTags.filter((t) => !(card?.tags ?? []).includes(t)).slice(0, 6),
    [knownTags, card?.tags],
  );

  const addTag = async (value) => {
    const name = value.trim();
    if (!name || !card) return;
    if ((card.tags ?? []).includes(name)) { setTagDraft(''); return; }
    if (!owned) { toast.error('Ajoutez d\'abord la carte à votre collection'); return; }
    await m.updateCard.mutateAsync({ cardId: card._id, tags: [...(card.tags ?? []), name] });
    setTagDraft('');
  };

  const removeTag = (name) =>
    m.updateCard.mutateAsync({ cardId: card._id, tags: (card.tags ?? []).filter((t) => t !== name) });

  const toggleFavorite = async (fav) => {
    if (!owned) { toast.error('Ajoutez d\'abord la carte à votre collection'); return; }
    const has = (card.favoriteIds ?? []).map(String).includes(fav._id);
    await m.assignFavorite.mutateAsync({ favoriteId: fav._id, cardId: card._id, remove: has });
  };

  return (
    <>
      <CardZoom card={card} open={open && zoom && !!card} onClose={() => setZoom(false)} />
      <MovementModal open={open && ceding && !!card} card={card} onClose={() => setCeding(false)} />
      <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={card ? card.name : 'Carte'}
      subtitle={card ? `${card.number} · ${card.seriesName ?? ''}` : undefined}
      footer={card && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-1">
            <Button
              variant="ghost" size="iconSm"
              disabled={!owned}
              onClick={() => m.increment.mutateAsync({ cardId: card._id, delta: -1 })}
              title="Retirer un exemplaire"
              className="hover:text-rose"
            >
              <Minus className="size-4" />
            </Button>
            <span className="tabular min-w-12 text-center text-[0.9rem] font-semibold">
              {card.quantity ?? 0} ex.
            </span>
            <Button
              variant="ghost" size="iconSm"
              onClick={() => m.increment.mutateAsync({ cardId: card._id, delta: 1 })}
              title="Ajouter un exemplaire"
              className="text-accent"
            >
              <Plus className="size-4" />
            </Button>
          </div>

          {owned && (
            <Button
              variant="danger" size="sm"
              onClick={async () => {
                await m.removeCard.mutateAsync({ cardId: card._id });
                toast.info(`${card.number} retirée de la collection`);
                onClose?.();
              }}
            >
              <Trash2 className="size-4" /> Tout retirer
            </Button>
          )}
        </div>
      )}
    >
      {isLoading || !card ? (
        <div className="grid place-items-center py-16"><Spinner /></div>
      ) : (
        <div className="space-y-4">
          <div className={cx(
            'flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5',
            owned
              ? 'border-mint-500/40 bg-mint-500/[0.07]'
              : 'border-[var(--line-strong)] bg-[var(--surface-2)]/60',
          )}>
            <OwnedBadge quantity={card.quantity ?? 0} />
            <div className="min-w-0 flex-1">
              <p className={cx('text-[0.92rem] font-semibold', owned ? 'text-mint' : 'text-[var(--text-2)]')}>
                {owned ? 'Carte possédée' : 'Carte non possédée'}
              </p>
              <p className="text-[0.76rem] text-muted">
                {owned
                  ? `${card.quantity} exemplaire${card.quantity > 1 ? 's' : ''}${card.quantity > 1 ? ' — doublon' : ''} · ${money((card.priceEur ?? 0) * card.quantity)} au total`
                  : 'Elle manque encore à votre collection.'}
              </p>
            </div>
            {owned && <CopiesBadge quantity={card.quantity} />}
          </div>

          <div className="grid gap-5 sm:grid-cols-[minmax(0,13rem)_1fr]">
          {/* ----------------------------------------------- visuel */}
          <div className="space-y-3">
            {/* En vraies couleurs, possédée ou non : ici on regarde la carte. */}
            <button
              type="button"
              onClick={() => setZoom(true)}
              title="Voir le visuel en grand"
              className={cx(
                'group relative block w-full overflow-hidden rounded-2xl border transition-all',
                'hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-volt-400/60',
                owned ? 'border-[var(--line)]' : 'border-dashed border-[var(--line-strong)]',
              )}
            >
              <CardVisual card={card} owned={owned} eager trueColor />
              <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-gradient-to-t from-ink-950/85 to-transparent px-2 pb-2 pt-6 text-[0.72rem] font-semibold text-white/90 opacity-0 transition-opacity group-hover:opacity-100">
                <Maximize2 className="size-3.5" /> Voir en grand
              </span>
            </button>

            <Button variant="secondary" size="sm" className="w-full" onClick={() => setZoom(true)}>
              <Maximize2 className="size-4" /> Visuel plein écran
            </Button>

            {owned && (
              <Button variant="secondary" size="sm" className="w-full" onClick={() => setCeding(true)}>
                <ArrowLeftRight className="size-4" /> Céder cette carte
              </Button>
            )}

            <div className="tabular flex items-baseline justify-between text-[0.85rem]">
              <span className="text-muted">Valeur retenue</span>
              <span className="font-semibold">{money(card.priceEur)}</span>
            </div>
            {/* Le prix source reste visible : la valeur retenue en découle (+60 %). */}
            {card.basePriceEur !== null && card.basePriceEur !== undefined && (
              <div className="tabular flex items-baseline justify-between text-[0.78rem] text-faint">
                <span>Prix de référence</span>
                <span>{money(card.basePriceEur)} + 60 %</span>
              </div>
            )}
            {owned && card.quantity > 1 && (
              <div className="tabular flex items-baseline justify-between text-[0.85rem]">
                <span className="text-muted">Total possédé</span>
                <span className="font-semibold text-accent">{money((card.priceEur ?? 0) * card.quantity)}</span>
              </div>
            )}
          </div>

          {/* ----------------------------------------------- détails */}
          <div className="space-y-5">
            <dl className="grid grid-cols-2 gap-3 text-[0.82rem]">
              <Info label="Numéro" value={card.number} mono />
              <Info label="Rareté" value={card.rarity ?? '—'} />
              <Info label="Illustrateur" value={card.illustrator ?? '—'} />
              <Info label="Tirages" value={(card.versions ?? []).join(', ') || '—'} />
              <Info label="Première obtention" value={dateShort(card.firstAcquiredAt)} />
              <Info label="Dernière obtention" value={dateShort(card.lastAcquiredAt)} />
            </dl>

            <Printings card={card} m={m} />

            {/* Favoris */}
            <section>
              <h4 className="mb-2 flex items-center gap-1.5 text-[0.78rem] font-semibold uppercase tracking-wide text-faint">
                <Star className="size-3.5" /> Listes de favoris
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {favorites.length === 0 && (
                  <p className="text-[0.8rem] text-muted">Aucune liste — créez-en depuis l'onglet Favoris.</p>
                )}
                {favorites.map((f) => {
                  const active = (card.favoriteIds ?? []).map(String).includes(f._id);
                  return (
                    <button
                      key={f._id}
                      type="button"
                      onClick={() => toggleFavorite(f)}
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
            </section>

            {/* Étiquettes */}
            <section>
              <h4 className="mb-2 flex items-center gap-1.5 text-[0.78rem] font-semibold uppercase tracking-wide text-faint">
                <TagIcon className="size-3.5" /> Étiquettes
              </h4>
              <div className="flex flex-wrap items-center gap-1.5">
                {(card.tags ?? []).map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface-2)] py-1 pl-2.5 pr-1 text-[0.78rem]"
                  >
                    {t}
                    <button
                      type="button"
                      onClick={() => removeTag(t)}
                      className="grid size-5 place-items-center rounded-full text-[var(--text-3)] hover:bg-rose-500/20 hover:text-rose"
                      aria-label={`Retirer ${t}`}
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                ))}
              </div>

              <div className="mt-2 flex gap-2">
                <Input
                  value={tagDraft}
                  onChange={(e) => setTagDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(tagDraft); } }}
                  placeholder="Nouvelle étiquette…"
                  className="h-9 text-[0.84rem]"
                  list="tag-suggestions"
                />
                <datalist id="tag-suggestions">
                  {knownTags.map((t) => <option key={t} value={t} />)}
                </datalist>
                <Button size="sm" variant="secondary" onClick={() => addTag(tagDraft)} disabled={!tagDraft.trim()}>
                  <Plus className="size-4" />
                </Button>
              </div>

              {suggestions.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {suggestions.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => addTag(t)}
                      className="rounded-full border border-dashed border-[var(--line-strong)] px-2 py-0.5 text-[0.72rem] text-[var(--text-3)] hover:border-volt-400/50 hover:text-accent"
                    >
                      + {t}
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Exemplaires */}
            {owned && (
              <section>
                <h4 className="mb-2 flex items-center gap-1.5 text-[0.78rem] font-semibold uppercase tracking-wide text-faint">
                  <Layers className="size-3.5" /> Exemplaires ({card.copies?.length ?? 0})
                </h4>
                <ul className="space-y-1.5">
                  {(card.copies ?? []).map((copy, i) => (
                    <li
                      key={copy._id}
                      className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] px-2.5 py-1.5"
                    >
                      <span className="tabular w-6 shrink-0 text-[0.75rem] font-semibold text-faint">#{i + 1}</span>
                      <CalendarDays className="size-3.5 shrink-0 text-[var(--text-3)]" />
                      <input
                        type="date"
                        value={dateInput(copy.acquiredAt)}
                        onChange={(e) => m.updateCopy.mutateAsync({
                          cardId: card._id, copyId: copy._id, acquiredAt: e.target.value,
                        })}
                        className="min-w-0 flex-1 bg-transparent text-[0.8rem] outline-none"
                      />
                      {(card.versions ?? []).length > 1 && (
                        <select
                          aria-label={`Tirage de l'exemplaire ${i + 1}`}
                          value={copy.version ?? card.versions[0]}
                          onChange={(e) => m.updateCopy.mutateAsync({ cardId: card._id, copyId: copy._id, version: e.target.value })}
                          className="h-9 max-w-[9rem] rounded-lg border border-[var(--line)] bg-[var(--surface-2)] px-1.5 text-[0.78rem]"
                        >
                          {card.versions.map((v) => <option key={v} value={v}>{v}</option>)}
                        </select>
                      )}
                      <button
                        type="button"
                        onClick={() => m.removeCopy.mutateAsync({ cardId: card._id, copyId: copy._id })}
                        className="grid size-6 shrink-0 place-items-center rounded-lg text-[var(--text-3)] hover:bg-rose-500/15 hover:text-rose"
                        aria-label="Supprimer cet exemplaire"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {card.sourceUrl && (
              <a
                href={card.sourceUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1.5 text-[0.8rem] text-aqua hover:underline"
              >
                <ExternalLink className="size-3.5" /> Fiche d'origine
              </a>
            )}
            </div>
          </div>
        </div>
      )}
      </Modal>
    </>
  );
}

/**
 * Les tirages de la carte — ordinaire, reverse, tampon — et combien on en a :
 * c'est ce que comptent le master set et le master ultra set. Un exemplaire
 * dont on n'a rien dit vaut le premier tirage, la carte ordinaire ; on le
 * précise dans la liste des exemplaires.
 */
function Printings({ card, m }) {
  const toast = useToast();
  const versions = card.versions ?? [];
  if (versions.length < 2) return null;
  const held = (v) => (card.copies ?? []).filter((c) => (c.version ?? versions[0]) === v).length;
  const add = async (version) => {
    try {
      await m.increment.mutateAsync({ cardId: card._id, delta: 1, version });
    } catch (err) { toast.error(err.message); }
  };
  return (
    <section>
      <h4 className="mb-2 flex items-center gap-1.5 text-[0.78rem] font-semibold uppercase tracking-wide text-faint">
        <Layers className="size-3.5" /> Tirages
      </h4>
      <ul className="grid gap-1.5 sm:grid-cols-2">
        {versions.map((v) => {
          const n = held(v);
          return (
            <li
              key={v}
              className={cx(
                'flex items-center gap-2 rounded-xl border py-1 pl-3 pr-1',
                n ? 'border-mint-500/40 bg-mint-500/[0.07]' : 'border-dashed border-[var(--line-strong)]',
              )}
            >
              <span className="min-w-0 flex-1 truncate text-[0.82rem] font-medium" title={v}>{v}</span>
              <span className={cx('tabular text-[0.8rem] font-semibold', n ? 'text-mint' : 'text-faint')}>{n ? `×${n}` : 'à trouver'}</span>
              <Button variant="ghost" size="iconSm" onClick={() => add(v)} title={`Ajouter un exemplaire : ${v}`} className="text-accent">
                <Plus className="size-4" />
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Info({ label, value, mono }) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)]/60 px-3 py-2">
      <dt className="text-[0.68rem] uppercase tracking-wide text-faint">{label}</dt>
      <dd className={cx('mt-0.5 truncate font-medium', mono && 'tabular')} title={String(value)}>{value}</dd>
    </div>
  );
}
