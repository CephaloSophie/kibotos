import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CalendarDays, CircleCheck, CircleSlash, Copy, Eye, History, Plus, Scan, Search, Tag as TagIcon,
} from 'lucide-react';
import { api, dateShort, money } from '../api.js';
import { useCollectionMutations } from '../hooks.js';
import { Badge, Button, Field, Input, Modal, cx, useToast } from './ui.jsx';
import { CardVisual, CopiesBadge, OwnedBadge } from './CardTile.jsx';

/**
 * Vérifier une carte sans quitter la série : on saisit une référence et on
 * obtient aussitôt « possédée » ou « non possédée », le nombre d'exemplaires
 * et les détails. On peut enchaîner les vérifications, ajouter la carte à la
 * collection ou ouvrir sa fiche complète.
 */
export function CheckCardModal({ open, onClose, seriesId, seriesName, onOpenDetail }) {
  const toast = useToast();
  const { increment } = useCollectionMutations();

  const [ref, setRef] = useState('');
  const [result, setResult] = useState(null);
  const [choices, setChoices] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState([]);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setRef(''); setResult(null); setChoices(null); setError(null); setHistory([]);
    setTimeout(() => inputRef.current?.focus(), 120);
  }, [open]);

  const show = useCallback((card) => {
    setResult(card);
    setChoices(null);
    setRef('');
    setHistory((prev) => [card, ...prev.filter((c) => c._id !== card._id)].slice(0, 12));
    setTimeout(() => inputRef.current?.focus(), 60);
  }, []);

  const check = useCallback(async (value) => {
    const text = (value ?? '').trim();
    if (!text) return;
    setBusy(true); setError(null); setChoices(null);
    try {
      const res = await api.collection.resolve(text, seriesId);
      if (res.ambiguous) setChoices({ kind: 'series', index: res.index, options: res.seriesCandidates });
      else if (res.multiple) setChoices({ kind: 'cards', options: res.cards });
      else if (res.card) show(res.card);
    } catch (err) {
      setError(err.message);
      setResult(null);
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }, [seriesId, show]);

  /** Recharge la carte affichée après une modification. */
  const reload = async (cardId) => {
    const fresh = await api.collection.card(cardId);
    setResult(fresh);
    setHistory((prev) => prev.map((c) => (c._id === cardId ? { ...c, quantity: fresh.quantity } : c)));
  };

  const owned = (result?.quantity ?? 0) > 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Vérifier une carte"
      subtitle={seriesName
        ? `Dans « ${seriesName} » — le numéro seul suffit, par exemple 51`
        : 'Saisissez une référence, par exemple 51/103'}
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-[0.76rem] text-faint">
            {history.length > 0
              ? `${history.length} carte${history.length > 1 ? 's' : ''} vérifiée${history.length > 1 ? 's' : ''}`
              : 'La fenêtre reste ouverte : enchaînez les vérifications.'}
          </span>
          <Button variant="secondary" onClick={onClose}>Fermer</Button>
        </div>
      }
    >
      <div className="space-y-5">
        <Field
          label="Référence de la carte"
          error={error}
          hint={!error ? 'Formats acceptés : 51, 51/103, DLR-51, ou un nom de carte' : undefined}
        >
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-3)]" />
              <Input
                ref={inputRef}
                value={ref}
                onChange={(e) => { setRef(e.target.value); setError(null); }}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); check(ref); } }}
                placeholder={seriesId ? '51' : '51/103'}
                autoComplete="off"
                className="h-12 pl-9 text-[1rem] font-medium"
              />
            </div>
            <Button variant="primary" size="lg" loading={busy} onClick={() => check(ref)} className="shrink-0 px-4">
              <Scan className="size-5" />
              <span className="hidden sm:inline">Vérifier</span>
            </Button>
          </div>
        </Field>

        {/* Désambiguïsation */}
        {choices && (
          <div className="surface-2 space-y-2.5 rounded-2xl p-3.5 anim-rise">
            <p className="text-[0.8rem] text-muted">
              {choices.kind === 'series' ? 'Plusieurs séries correspondent. Laquelle ?' : 'Plusieurs cartes correspondent.'}
            </p>
            <div className="flex flex-wrap gap-2">
              {choices.kind === 'series'
                ? choices.options.map((s) => (
                  <Button key={s._id} size="sm" variant="outline" onClick={() => check(`${choices.index}/${s.setNumber}`)}>
                    {s.name} <span className="tabular text-faint">({s.setNumber})</span>
                  </Button>
                ))
                : choices.options.map((c) => (
                  <Button key={c._id} size="sm" variant="outline" onClick={() => show(c)}>
                    <OwnedBadge quantity={c.quantity ?? 0} size="sm" />
                    <span className="tabular text-accent">{c.number}</span> {c.name}
                  </Button>
                ))}
            </div>
          </div>
        )}

        {/* Résultat */}
        {result && (
          <div
            className={cx(
              'overflow-hidden rounded-2xl border anim-rise',
              owned ? 'border-mint-500/40 bg-mint-500/[0.06]' : 'border-[var(--line-strong)] bg-[var(--surface-2)]/50',
            )}
          >
            <div className={cx(
              'flex items-center gap-2.5 border-b px-4 py-3',
              owned ? 'border-mint-500/25' : 'border-[var(--line)]',
            )}>
              {owned
                ? <CircleCheck className="size-6 shrink-0 text-mint" />
                : <CircleSlash className="size-6 shrink-0 text-[var(--text-3)]" />}
              <div className="min-w-0 flex-1">
                <p className={cx('font-display text-[1.05rem] font-semibold', owned ? 'text-mint' : 'text-[var(--text-2)]')}>
                  {owned ? 'Carte possédée' : 'Carte non possédée'}
                </p>
                <p className="text-[0.78rem] text-muted">
                  {owned
                    ? `${result.quantity} exemplaire${result.quantity > 1 ? 's' : ''} en collection${result.quantity > 1 ? ' — doublon' : ''}`
                    : 'Elle manque encore à votre collection.'}
                </p>
              </div>
              {owned && <CopiesBadge quantity={result.quantity} />}
            </div>

            <div className="flex flex-col gap-4 p-4 sm:flex-row">
              <div className="w-28 shrink-0 overflow-hidden rounded-xl border border-[var(--line)] sm:w-32">
                <CardVisual card={result} owned={owned} eager />
              </div>

              <div className="min-w-0 flex-1 space-y-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="tabular text-[0.8rem] font-semibold text-accent">{result.number}</span>
                    <h3 className="truncate font-display text-[1.1rem] font-semibold">{result.name}</h3>
                  </div>
                  <p className="mt-0.5 text-[0.78rem] text-muted">
                    {result.seriesName} · {result.rarity ?? 'rareté inconnue'}
                    {result.illustrator && ` · ${result.illustrator}`}
                  </p>
                </div>

                <dl className="grid grid-cols-2 gap-2 text-[0.8rem] sm:grid-cols-3">
                  <Cell label="Valeur unitaire" value={money(result.priceEur)} />
                  {owned && (
                    <Cell
                      label="Total possédé"
                      value={money((result.priceEur ?? 0) * result.quantity)}
                      tone="accent"
                    />
                  )}
                  {owned && (
                    <Cell
                      label="Dernière obtention"
                      value={dateShort(result.lastAcquiredAt)}
                      icon={CalendarDays}
                    />
                  )}
                </dl>

                {(result.tags ?? []).length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {result.tags.map((t) => (
                      <Badge key={t} tone="neutral"><TagIcon className="size-2.5" />{t}</Badge>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-0.5">
                  <Button
                    size="sm"
                    variant={owned ? 'secondary' : 'primary'}
                    onClick={async () => {
                      await increment.mutateAsync({ cardId: result._id, delta: 1 });
                      await reload(result._id);
                      toast.success(`${result.number} — ${result.name} ×${(result.quantity ?? 0) + 1}`);
                    }}
                  >
                    <Plus className="size-4" />
                    {owned ? 'Un exemplaire de plus' : 'Ajouter à ma collection'}
                  </Button>

                  <Button size="sm" variant="ghost" onClick={() => { onOpenDetail?.(result._id); onClose?.(); }}>
                    <Eye className="size-4" /> Fiche complète
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Vérifications précédentes */}
        {history.length > 1 && (
          <section>
            <h4 className="mb-2 flex items-center gap-1.5 text-[0.76rem] font-semibold uppercase tracking-wide text-faint">
              <History className="size-3.5" /> Vérifiées à l'instant
            </h4>
            <ul className="flex flex-wrap gap-1.5">
              {history.slice(1).map((c) => (
                <li key={c._id}>
                  <button
                    type="button"
                    onClick={() => show(c)}
                    className="flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] py-1 pl-1 pr-2.5 transition-colors hover:border-[var(--line-strong)]"
                  >
                    <span className="w-7 overflow-hidden rounded-md border border-[var(--line)]">
                      <CardVisual card={c} owned={(c.quantity ?? 0) > 0} />
                    </span>
                    <span className="min-w-0 text-left">
                      <span className="tabular block text-[0.68rem] font-semibold text-accent">{c.number}</span>
                      <span className="block max-w-28 truncate text-[0.74rem]">{c.name}</span>
                    </span>
                    {(c.quantity ?? 0) > 0
                      ? <span className="tabular text-[0.72rem] font-bold text-mint">×{c.quantity}</span>
                      : <Copy className="size-3 text-[var(--text-3)]" />}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Modal>
  );
}

function Cell({ label, value, tone, icon: Icon }) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-1)] px-3 py-2">
      <dt className="flex items-center gap-1 text-[0.66rem] uppercase tracking-wide text-faint">
        {Icon && <Icon className="size-3" />}{label}
      </dt>
      <dd className={cx('tabular mt-0.5 font-semibold', tone === 'accent' && 'text-accent')}>{value}</dd>
    </div>
  );
}
