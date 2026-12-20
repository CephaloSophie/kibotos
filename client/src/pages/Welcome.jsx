import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { useAuth, useCategories } from '../auth.jsx';
import { Button, Spinner, cx } from '../components/ui.jsx';

/**
 * Choix des collections : à la première connexion, puis depuis « Mon compte ».
 * On peut en suivre plusieurs et en ajouter à tout moment.
 */
export function CategoryChooser({ onDone, submitLabel = 'Commencer', compact = false }) {
  const { user, update } = useAuth();
  const { data, isLoading } = useCategories();
  const [picked, setPicked] = useState(() => new Set((user?.categoryIds ?? []).map(String)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const categories = data?.data ?? [];

  useEffect(() => {
    // Une seule catégorie publiée : elle est cochée d'office.
    if (categories.length === 1 && picked.size === 0) setPicked(new Set([String(categories[0]._id)]));
  }, [categories, picked.size]);

  const toggle = (id) => setPicked((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const ids = [...picked];
      const active = user?.activeCategoryId && ids.includes(String(user.activeCategoryId))
        ? String(user.activeCategoryId)
        : ids[0];
      await update({ categoryIds: ids, activeCategoryId: active ?? 'all' });
      onDone?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (isLoading) return <div className="grid place-items-center py-10"><Spinner /></div>;

  return (
    <div className="space-y-4">
      <div className={cx('grid gap-2.5', compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3')}>
        {categories.map((c) => {
          const id = String(c._id);
          const on = picked.has(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(id)}
              className={cx(
                'relative flex min-h-[5.5rem] items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors',
                on
                  ? 'border-[var(--tpl-selected-border)] bg-[var(--tpl-selected-bg)]'
                  : 'border-[var(--line)] bg-[var(--surface-1)] hover:border-[var(--line-strong)]',
              )}
            >
              <span
                className="grid size-11 shrink-0 place-items-center rounded-xl text-xl"
                style={{ background: `${c.color ?? '#888888'}26`, boxShadow: `inset 0 0 0 1px ${c.color ?? '#888888'}55` }}
                aria-hidden
              >
                {c.icon ?? c.name.slice(0, 1)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[0.95rem] font-semibold">{c.name}</span>
                {c.publisher && <span className="block text-[0.74rem] text-[var(--text-2)]">{c.publisher}</span>}
                <span className="mt-0.5 block text-[0.76rem] text-muted">
                  {c.series ? `${c.series} série${c.series > 1 ? 's' : ''} au catalogue` : 'Bientôt des séries au catalogue'}
                  {c.copies ? ` · ${c.copies} exemplaire${c.copies > 1 ? 's' : ''} à vous` : ''}
                </span>
                {c.description && !compact && (
                  <span className="mt-1 line-clamp-2 block text-[0.74rem] text-faint">{c.description}</span>
                )}
              </span>
              <span
                className={cx(
                  'grid size-6 shrink-0 place-items-center rounded-full border',
                  on ? 'border-transparent grad-volt text-[var(--tpl-primary-fg,#070a14)]' : 'border-[var(--line-strong)]',
                )}
                aria-hidden
              >
                {on && <Check className="size-4" />}
              </span>
            </button>
          );
        })}
      </div>

      {!categories.length && (
        <p className="text-[0.85rem] text-muted">Aucune catégorie n'est encore publiée.</p>
      )}
      {error && <p role="alert" className="text-[0.82rem] text-rose">{error}</p>}

      <div className="flex items-center justify-between gap-3">
        <span className="text-[0.8rem] text-faint">
          {picked.size} collection{picked.size > 1 ? 's' : ''} choisie{picked.size > 1 ? 's' : ''}
        </span>
        <Button variant="primary" onClick={save} loading={busy} disabled={!picked.size}>
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}

/** Première connexion : on choisit ce qu'on collectionne. */
export default function Welcome() {
  const { user } = useAuth();
  return (
    <div className="relative z-10 mx-auto max-w-4xl px-4 py-12 sm:py-16">
      <div className="mb-8 anim-rise">
        <p className="text-[0.8rem] font-medium uppercase tracking-wider text-faint">Bienvenue, {user?.displayName}</p>
        <h1 className="mt-2 font-display text-[1.8rem] font-semibold leading-tight tracking-tight sm:text-[2.2rem]">
          Que collectionnez-vous ?
        </h1>
        <p className="mt-2 max-w-xl text-[0.92rem] text-muted">
          Choisissez une ou plusieurs collections. Vous passerez de l'une à l'autre d'un geste,
          et vous pourrez en ajouter à tout moment depuis votre compte.
        </p>
      </div>
      <CategoryChooser />
    </div>
  );
}
