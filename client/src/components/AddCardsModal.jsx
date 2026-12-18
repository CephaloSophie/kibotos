import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle, ArrowRight, Calendar, Check, CircleCheck, Inbox, Layers,
  Minus, PackagePlus, Pencil, Plus, Repeat2, Trash2, Undo2,
} from 'lucide-react';
import { api, money } from '../api.js';
import { useBoosters, useCollectionMutations, useDefaultSeries } from '../hooks.js';
import { Badge, Button, Field, Input, Modal, Select, cx, useToast } from './ui.jsx';
import { CardVisual } from './CardTile.jsx';
import { NewCardModal } from './NewCardModal.jsx';

/** Le booster d'une série qui n'en règle pas (lib.js, BOOSTER_MAX côté serveur). */
const DEFAULT_BOOSTER = { size: 50, countRepeats: false };
const today = () => new Date().toISOString().slice(0, 10);

/* --------------------------------------------------------- ligne brouillon */

function DraftLine({ line, onQuantity, onRemove, highlight, latest }) {
  const alreadyOwned = line.card.quantity ?? 0;
  return (
    <li
      className={cx(
        'anim-rise flex items-center gap-2.5 rounded-xl border p-2 transition-all duration-300',
        highlight
          ? 'border-volt-400/60 bg-volt-400/10 anim-ring'
          : 'border-[var(--line)] bg-[var(--surface-1)]',
      )}
    >
      <div className="w-10 shrink-0 overflow-hidden rounded-lg border border-[var(--line)]">
        <CardVisual card={line.card} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="tabular text-[0.7rem] font-semibold text-accent">{line.card.number}</span>
          <span className="tabular text-[0.66rem] text-faint">{money(line.card.priceEur)}</span>
          {latest && (
            <span className="whitespace-nowrap rounded-full bg-[var(--accent-soft)] px-1.5 py-px text-[0.6rem] font-semibold uppercase tracking-wide text-accent">
              Dernière
            </span>
          )}
        </div>
        <div className="truncate text-[0.8rem] font-medium leading-tight">{line.card.name}</div>
        <div className="mt-0.5 text-[0.68rem]">
          {alreadyOwned > 0 ? (
            <span className="text-accent">Déjà en collection ×{alreadyOwned}</span>
          ) : (
            <span className="text-mint">Nouvelle carte</span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-0.5 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] p-0.5">
        <button
          type="button"
          onClick={() => onQuantity(line.quantity - 1)}
          className="grid size-9 place-items-center rounded-md text-[var(--text-2)] hover:bg-[var(--surface-3)] hover:text-[var(--text-1)] sm:size-6"
          aria-label="Moins"
        >
          <Minus className="size-3" />
        </button>
        <span className="tabular w-6 text-center text-[0.8rem] font-semibold">{line.quantity}</span>
        <button
          type="button"
          onClick={() => onQuantity(line.quantity + 1)}
          className="grid size-9 place-items-center rounded-md text-accent hover:bg-volt-400/20 sm:size-6"
          aria-label="Plus"
        >
          <Plus className="size-3" />
        </button>
      </div>

      <button
        type="button"
        onClick={onRemove}
        className="grid size-10 shrink-0 place-items-center rounded-lg text-[var(--text-3)] transition-colors hover:bg-rose-500/15 hover:text-rose sm:size-7"
        aria-label={`Retirer ${line.card.name}`}
      >
        <Trash2 className="size-3.5" />
      </button>
    </li>
  );
}

/* --------------------------------------------------- ligne de révision */

function ReviewLine({ line, seriesId, onChanged }) {
  const toast = useToast();
  const { updateLine, removeLine } = useCollectionMutations();
  const [replacing, setReplacing] = useState(false);
  const [ref, setRef] = useState('');
  const [busy, setBusy] = useState(false);

  const setQuantity = async (quantity) => {
    if (quantity < 1) return;
    await updateLine.mutateAsync({ batchId: line.batchId, lineId: line._id, quantity });
    onChanged?.();
  };

  const replace = async () => {
    if (!ref.trim()) return;
    setBusy(true);
    try {
      const res = await api.collection.resolve(ref.trim(), seriesId);
      const card = res.card ?? res.cards?.[0];
      if (!card) throw new Error('Carte introuvable');
      await updateLine.mutateAsync({ batchId: line.batchId, lineId: line._id, cardId: card._id });
      toast.success(`Remplacée par ${card.number} — ${card.name}`);
      setReplacing(false);
      setRef('');
      onChanged?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    await removeLine.mutateAsync({ batchId: line.batchId, lineId: line._id });
    toast.info(`${line.card.number} retirée du lot`);
    onChanged?.();
  };

  return (
    <li className="rounded-2xl border border-[var(--line)] bg-[var(--surface-1)] p-3">
      <div className="flex items-start gap-3">
        <div className="w-14 shrink-0 overflow-hidden rounded-lg border border-[var(--line)]">
          <CardVisual card={line.card} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="tabular text-[0.74rem] font-semibold text-accent">{line.card.number}</span>
            <span className="truncate text-[0.88rem] font-medium">{line.card.name}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Badge tone="volt"><Layers className="size-2.5" />+{line.quantity} ajouté{line.quantity > 1 ? 's' : ''}</Badge>
            {line.currentQuantity !== undefined && (
              <Badge tone="neutral">en collection ×{line.currentQuantity}</Badge>
            )}
            {line.wasNew ? <Badge tone="mint">nouvelle</Badge> : <Badge tone="neutral">doublon</Badge>}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-0.5 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] p-0.5">
              <button
                type="button" onClick={() => setQuantity(line.quantity - 1)}
                disabled={line.quantity <= 1}
                className="grid size-6 place-items-center rounded-md text-[var(--text-2)] hover:bg-[var(--surface-3)] disabled:opacity-40"
                aria-label="Diminuer"
              >
                <Minus className="size-3" />
              </button>
              <span className="tabular w-6 text-center text-[0.8rem] font-semibold">{line.quantity}</span>
              <button
                type="button" onClick={() => setQuantity(line.quantity + 1)}
                className="grid size-6 place-items-center rounded-md text-accent hover:bg-volt-400/20"
                aria-label="Augmenter"
              >
                <Plus className="size-3" />
              </button>
            </div>

            <Button size="xs" variant="ghost" onClick={() => setReplacing((v) => !v)}>
              <Repeat2 className="size-3.5" /> Remplacer
            </Button>
            <Button size="xs" variant="ghost" className="hover:text-rose" onClick={remove}>
              <Trash2 className="size-3.5" /> Retirer
            </Button>
          </div>

          {replacing && (
            <div className="mt-2.5 flex items-center gap-2 anim-rise">
              <Input
                autoFocus
                value={ref}
                onChange={(e) => setRef(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); replace(); } }}
                placeholder="Nouvelle référence, ex. 72/103"
                className="h-9 text-[0.84rem]"
              />
              <Button size="sm" variant="primary" loading={busy} onClick={replace}>
                <Check className="size-4" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

/* ------------------------------------------------------------- fenêtre */

/**
 * Ajout de plusieurs cartes sans fermer la fenêtre.
 * Étape 1 : saisie des références (10 maximum, liste visible en direct).
 * Étape 2 : révision du lot validé — correction, remplacement, suppression.
 */
export function AddCardsModal({ open, onClose, seriesId: initialSeriesId, onAdded }) {
  const toast = useToast();
  const { list: trackedList, defaultId, remember } = useDefaultSeries();
  const { createBatch } = useCollectionMutations();

  const [seriesId, setSeriesId] = useState(initialSeriesId ?? '');
  const [ref, setRef] = useState('');
  const [lines, setLines] = useState([]);
  const [acquiredAt, setAcquiredAt] = useState(today());
  const [resolving, setResolving] = useState(false);
  const [error, setError] = useState(null);
  const [choices, setChoices] = useState(null);
  const [highlight, setHighlight] = useState(null);
  const [batch, setBatch] = useState(null);
  const [step, setStep] = useState('input');
  const [creatingCard, setCreatingCard] = useState(false);
  const [showOptions, setShowOptions] = useState(false);

  const inputRef = useRef(null);
  const listRef = useRef(null);

  /*
   * Remise à zéro à l'ouverture seulement. Ajouter une carte retient sa série
   * comme série par défaut : si ce changement relançait la remise à zéro, la
   * première carte saisie dans une nouvelle série disparaissait du lot.
   */
  const wasOpen = useRef(false);
  const seriesChosen = useRef(false);
  useEffect(() => {
    if (open && !wasOpen.current) {
      seriesChosen.current = false;
      setSeriesId(initialSeriesId || defaultId || '');
      setStep('input');
      setBatch(null);
      setLines([]);
      setRef('');
      setError(null);
      setChoices(null);
      setAcquiredAt(today());
      setShowOptions(false);
    }
    wasOpen.current = open;
  }, [open, initialSeriesId, defaultId]);

  // La liste des séries suivies peut arriver après l'ouverture — sans écraser
  // un choix fait à la main, « Déduire de la référence » compris.
  useEffect(() => {
    if (open && !initialSeriesId && defaultId && !seriesChosen.current) setSeriesId((cur) => cur || defaultId);
  }, [open, initialSeriesId, defaultId]);

  useEffect(() => {
    if (open && step === 'input') setTimeout(() => inputRef.current?.focus(), 120);
  }, [open, step]);

  const totalCopies = useMemo(() => lines.reduce((s, l) => s + l.quantity, 0), [lines]);
  const totalValue = useMemo(
    () => lines.reduce((s, l) => s + (l.card.priceEur ?? 0) * l.quantity, 0),
    [lines],
  );
  /*
   * Chaque série du lot s'arrête à son booster : `size` cartes différentes, ou
   * `size` exemplaires si une carte répétée compte. Un lot peut mêler des
   * séries, chacune garde sa limite.
   */
  const boosters = useBoosters([seriesId, ...lines.map((l) => l.card.seriesId)]);
  const boosterOf = useCallback((id) => boosters[String(id)] ?? DEFAULT_BOOSTER, [boosters]);
  const loadOf = useCallback((list, id, countRepeats) => list
    .filter((l) => String(l.card.seriesId) === String(id))
    .reduce((s, l) => s + (countRepeats ? l.quantity : 1), 0), []);
  const focusSeries = seriesId || lines[0]?.card.seriesId || null;
  const focusBooster = boosterOf(focusSeries);
  const focusLoad = focusSeries ? loadOf(lines, focusSeries, focusBooster.countRepeats) : lines.length;
  const full = !!focusSeries && focusLoad >= focusBooster.size;
  const boosterRef = useRef({ boosterOf, loadOf });
  boosterRef.current = { boosterOf, loadOf };

  /** Ajoute une carte résolue au brouillon (ou incrémente la ligne existante). */
  /*
   * La dernière carte saisie monte toujours en tête de liste — nouvelle ou
   * incrémentée : c'est elle qu'on veut vérifier d'un coup d'œil, juste sous
   * le champ de saisie, sans faire défiler.
   */
  const pushCard = useCallback((card) => {
    setLines((prev) => {
      const { boosterOf: bOf, loadOf: lOf } = boosterRef.current;
      const b = bOf(card.seriesId);
      const at = prev.findIndex((l) => l.card._id === card._id);
      const grows = at === -1 || b.countRepeats;
      if (grows && lOf(prev, card.seriesId, b.countRepeats) >= b.size) {
        toast.error(`${b.name ? `« ${b.name} » : ` : ''}${b.size} ${b.countRepeats ? 'exemplaires' : 'cartes différentes'} au plus par lot`);
        return prev;
      }
      if (at !== -1) {
        const bumped = { ...prev[at], quantity: prev[at].quantity + 1 };
        setHighlight(card._id);
        toast.info(`${card.number} — ${card.name} : ×${bumped.quantity} dans ce lot`);
        return [bumped, ...prev.filter((_, i) => i !== at)];
      }
      setHighlight(card._id);
      return [{ key: card._id, card, quantity: 1 }, ...prev];
    });
    listRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => setHighlight(null), 900);
  }, [toast]);

  const resolve = useCallback(async (value, forcedSeries) => {
    const text = (value ?? '').trim();
    if (!text) return;
    setResolving(true);
    setError(null);
    setChoices(null);
    try {
      const res = await api.collection.resolve(text, forcedSeries ?? seriesId ?? undefined);
      if (res.ambiguous) {
        setChoices({ kind: 'series', index: res.index, options: res.seriesCandidates, ref: text });
      } else if (res.multiple) {
        setChoices({ kind: 'cards', options: res.cards, ref: text });
      } else if (res.card) {
        pushCard(res.card);
        setRef('');
        remember(res.card.seriesId);
      }
    } catch (err) {
      setError(err.message);
      if (err.body?.needSeries) setError(`${err.message}.`);
    } finally {
      setResolving(false);
      inputRef.current?.focus();
    }
  }, [seriesId, pushCard, remember]);

  const validate = async () => {
    if (!lines.length) return;
    try {
      const created = await createBatch.mutateAsync({
        lines: lines.map((l) => ({ cardId: l.card._id, quantity: l.quantity, acquiredAt })),
        note: null,
      });
      setBatch({
        ...created,
        lines: created.lines.map((l) => ({ ...l, batchId: created._id })),
      });
      setStep('review');
      toast.success(
        `${created.totals.copies} exemplaire${created.totals.copies > 1 ? 's' : ''} ajouté${created.totals.copies > 1 ? 's' : ''} ` +
        `(${created.totals.newCards} nouvelle${created.totals.newCards > 1 ? 's' : ''})`,
      );
      onAdded?.(created);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const reloadBatch = useCallback(async () => {
    if (!batch?._id) return;
    try {
      const fresh = await api.collection.batch(batch._id);
      setBatch({ ...fresh, lines: fresh.lines.map((l) => ({ ...l, batchId: fresh._id })) });
    } catch {
      setBatch(null);
      setStep('input');
    }
  }, [batch?._id]);

  const restart = () => {
    setLines([]);
    setRef('');
    setBatch(null);
    setStep('input');
    setError(null);
    setTimeout(() => inputRef.current?.focus(), 120);
  };

  /* ------------------------------------------------------------ rendu */

  const footer = step === 'input' ? (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="tabular text-[0.82rem] font-semibold">
          {lines.length} carte{lines.length > 1 ? 's' : ''} · {totalCopies} exemplaire{totalCopies > 1 ? 's' : ''}
        </div>
        <div className="tabular text-[0.72rem] text-muted">{money(totalValue)} de valeur ajoutée</div>
      </div>
      <Button variant="primary" size="md" disabled={!lines.length} loading={createBatch.isPending} onClick={validate}>
        Valider l'ajout <ArrowRight className="size-4" />
      </Button>
    </div>
  ) : (
    <div className="flex items-center justify-between gap-3">
      <Button variant="ghost" size="md" onClick={restart}>
        <PackagePlus className="size-4" /> Nouveau lot
      </Button>
      <Button variant="primary" size="md" onClick={onClose}>
        <CircleCheck className="size-4" /> Terminer
      </Button>
    </div>
  );

  return (
    <>
      <NewCardModal
        open={creatingCard}
        onClose={() => setCreatingCard(false)}
        defaultName={ref.trim()}
        onCreated={(card) => { pushCard(card); setRef(''); setError(null); }}
      />
      <Modal
      open={open}
      onClose={onClose}
      size="xl"
      phone="full"
      bodyClass="p-0 sm:p-0 max-lg:p-0!"
      title={step === 'input' ? 'Ajouter des cartes' : 'Vérifier le lot ajouté'}
      subtitle={step === 'input'
        ? 'Saisissez une référence (ex. 51/103) et validez avec Entrée — la fenêtre reste ouverte'
        : 'Corrigez les quantités, remplacez ou retirez une carte'}
      footer={footer}
    >
      {step === 'input' ? (
        <div className="flex min-h-0 flex-col lg:grid lg:grid-cols-[1fr_23rem] lg:grid-rows-[auto_1fr]">
          {/* ------------------------------------------------- saisie */}
          {/* Sur téléphone la saisie reste collée en haut pendant qu'on fait
              défiler le lot : le champ et la dernière carte restent visibles
              au-dessus du clavier. */}
          <div className="space-y-4 px-5 py-5 sm:px-6 lg:col-start-1 lg:row-start-1 lg:border-r lg:border-[var(--line)] max-lg:sticky max-lg:top-0 max-lg:z-10 max-lg:space-y-3 max-lg:border-b max-lg:border-[var(--line)] max-lg:bg-[var(--surface-1)] max-lg:px-4 max-lg:py-3">
            {/* Série et date : une ligne repliée sur petit écran. */}
            <button
              type="button"
              onClick={() => setShowOptions((v) => !v)}
              aria-expanded={showOptions}
              className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2 text-left text-[0.8rem] lg:hidden"
            >
              <Layers className="size-4 shrink-0 text-[var(--text-3)]" />
              <span className="min-w-0 flex-1 truncate">
                <span className="font-medium">{trackedList.find((x) => x._id === seriesId)?.name ?? 'Série déduite de la référence'}</span>
                <span className="text-muted"> · {acquiredAt === today() ? "aujourd'hui" : acquiredAt.split('-').reverse().join('/')}</span>
              </span>
              <span className="shrink-0 text-[0.74rem] font-semibold text-accent">{showOptions ? 'Fermer' : 'Modifier'}</span>
            </button>

            <div className={cx('grid gap-3 sm:grid-cols-2', !showOptions && 'max-lg:hidden')}>
              <Field label="Série visée" hint="Utilisée quand la référence n'indique pas la série">
                <Select
                  value={seriesId}
                  onChange={(e) => { seriesChosen.current = true; setSeriesId(e.target.value); remember(e.target.value); }}
                >
                  <option value="">Déduire de la référence</option>
                  {trackedList.map((s) => (
                    <option key={s._id} value={s._id}>{s.name} ({s.setNumber})</option>
                  ))}
                </Select>
              </Field>

              <Field label="Date d'obtention" hint="Appliquée aux cartes de ce lot">
                <div className="relative">
                  <Calendar className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-3)]" />
                  <Input
                    type="date"
                    value={acquiredAt}
                    max={today()}
                    onChange={(e) => setAcquiredAt(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </Field>
            </div>

            {!full ? (
              <Field
                label="Référence de la carte"
                error={error}
                hint={!error ? 'Ex. 51/103, DLR-51, ou un nom de carte' : undefined}
              >
                <div className="flex gap-2">
                  <Input
                    ref={inputRef}
                    value={ref}
                    onChange={(e) => { setRef(e.target.value); setError(null); }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') { e.preventDefault(); resolve(ref); }
                    }}
                    placeholder="51/103"
                    autoComplete="off"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="done"
                    inputMode="text"
                    className="h-12 text-[1rem] font-medium"
                  />
                  <Button
                    variant="primary"
                    size="lg"
                    loading={resolving}
                    onClick={() => resolve(ref)}
                    className="shrink-0 px-4"
                  >
                    <Plus className="size-5" />
                    <span className="max-[380px]:sr-only">Ajouter</span>
                  </Button>
                </div>
              </Field>
            ) : (
              <div className="flex items-start gap-2.5 rounded-xl border border-volt-400/40 bg-volt-400/10 p-3.5 anim-rise">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-accent" />
                <div className="text-[0.82rem]">
                  <strong className="font-semibold">
                    Booster complet ({focusBooster.size} {focusBooster.countRepeats ? 'exemplaires' : 'cartes différentes'}).
                  </strong>
                  <span className="text-muted"> Validez ce lot pour continuer à en ajouter.</span>
                </div>
              </div>
            )}

            {/* Carte inconnue : on propose de la déclarer soi-même. */}
            {error && !choices && ref.trim() && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--line-strong)] bg-[var(--surface-2)]/60 px-3.5 py-3 anim-rise">
                <p className="min-w-0 flex-1 text-[0.82rem] text-muted">
                  Cette carte n'est déclarée par aucune série importée.
                </p>
                <Button size="sm" variant="outline" onClick={() => setCreatingCard(true)}>
                  <Plus className="size-3.5" /> La déclarer moi-même
                </Button>
              </div>
            )}

            {/* Désambiguïsation : plusieurs séries ou plusieurs cartes. */}
            {choices && (
              <div className="surface-2 space-y-2.5 rounded-2xl p-3.5 anim-rise">
                <p className="text-[0.8rem] text-muted">
                  {choices.kind === 'series'
                    ? `Plusieurs séries correspondent à « ${choices.ref} ». Laquelle ?`
                    : `Plusieurs cartes correspondent à « ${choices.ref} ».`}
                </p>
                <div className="flex flex-wrap gap-2">
                  {choices.kind === 'series'
                    ? choices.options.map((s) => (
                      <Button
                        key={s._id} size="sm" variant="outline"
                        onClick={() => { setSeriesId(s._id); resolve(`${choices.index}`, s._id); }}
                      >
                        {s.name} <span className="tabular text-faint">({s.setNumber})</span>
                      </Button>
                    ))
                    : choices.options.map((c) => (
                      <Button
                        key={c._id} size="sm" variant="outline"
                        onClick={() => { pushCard(c); setRef(''); setChoices(null); }}
                      >
                        <span className="tabular text-accent">{c.number}</span> {c.name}
                        {c.quantity > 0 && <span className="text-faint">×{c.quantity}</span>}
                      </Button>
                    ))}
                </div>
              </div>
            )}

          </div>

          {/* --------------------------------------- brouillon en direct */}
          <aside className="flex min-h-0 flex-col border-t border-[var(--line)] bg-[var(--surface-2)]/45 lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:border-t-0">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-3">
              <h3 className="text-[0.88rem] font-semibold">Dans ce lot</h3>
              <span
                className={cx(
                  'tabular rounded-full border px-2 py-0.5 text-[0.72rem] font-semibold',
                  full
                    ? 'border-volt-400/50 bg-volt-400/15 text-accent'
                    : 'border-[var(--line)] bg-[var(--surface-1)] text-[var(--text-2)]',
                )}
              >
                {focusLoad} / {focusBooster.size}
                <span className="sr-only"> {focusBooster.countRepeats ? 'exemplaires' : 'cartes différentes'} dans ce booster</span>
              </span>
            </div>

            <ul
              ref={listRef}
              className="min-h-28 flex-1 space-y-2 p-3 lg:max-h-[26rem] lg:overflow-y-auto"
            >
              {lines.length === 0 ? (
                <li className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-center">
                  <Inbox className="size-7 text-[var(--text-3)]" />
                  <p className="text-[0.8rem] text-muted">
                    Les cartes saisies apparaissent ici, avec leur visuel et ce que vous possédez déjà.
                  </p>
                </li>
              ) : (
                lines.map((line, i) => (
                  <DraftLine
                    key={line.key}
                    line={line}
                    latest={i === 0 && lines.length > 1}
                    highlight={highlight === line.card._id}
                    onQuantity={(q) => setLines((prev) => {
                      if (q < 1) return prev.filter((l) => l.key !== line.key);
                      const b = boosterOf(line.card.seriesId);
                      if (b.countRepeats && q > line.quantity && loadOf(prev, line.card.seriesId, true) >= b.size) {
                        toast.error(`${b.size} exemplaires au plus par lot`);
                        return prev;
                      }
                      return prev.map((l) => (l.key === line.key ? { ...l, quantity: Math.min(99, q) } : l));
                    })}
                    onRemove={() => setLines((prev) => prev.filter((l) => l.key !== line.key))}
                  />
                ))
              )}
            </ul>

            {lines.length > 0 && (
              <div className="border-t border-[var(--line)] px-4 py-2.5">
                <Button variant="ghost" size="xs" onClick={() => setLines([])} className="max-sm:min-h-10 max-sm:px-3">
                  <Undo2 className="size-3.5" /> Vider le lot
                </Button>
              </div>
            )}
          </aside>

          {/* Raccourcis de saisie : sous la liste sur mobile, sous les champs sur grand écran. */}
          <div className="border-t border-[var(--line)] px-5 py-4 sm:px-6 lg:col-start-1 lg:row-start-2 lg:border-r">
            <QuickPicks seriesId={seriesId} onPick={pushCard} disabled={full} />
          </div>
        </div>
      ) : (
        /* ------------------------------------------------- révision */
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-mint-500/35 bg-mint-500/10 p-3.5">
            <CircleCheck className="size-5 shrink-0 text-mint" />
            <div className="min-w-0 flex-1 text-[0.85rem]">
              <strong className="font-semibold">Lot enregistré.</strong>{' '}
              <span className="text-muted">
                {batch?.totals.copies} exemplaire{batch?.totals.copies > 1 ? 's' : ''} ·{' '}
                {batch?.totals.newCards} nouvelle{batch?.totals.newCards > 1 ? 's' : ''} ·{' '}
                {money(batch?.totals.valueEur)}
              </span>
            </div>
            <Badge tone="neutral"><Pencil className="size-2.5" /> modifiable</Badge>
          </div>

          <ul className="space-y-2.5">
            {(batch?.lines ?? []).map((line) => (
              <ReviewLine key={line._id} line={line} seriesId={seriesId} onChanged={reloadBatch} />
            ))}
          </ul>

          {batch?.lines?.length === 0 && (
            <p className="py-6 text-center text-[0.85rem] text-muted">
              Toutes les lignes de ce lot ont été retirées.
            </p>
          )}

          <p className="text-[0.76rem] text-faint">
            Ce lot reste consultable depuis « Historique des ajouts ».
          </p>
        </div>
      )}
      </Modal>
    </>
  );
}

/* --------------------------------------------- suggestions de saisie */

/** Trois cartes manquantes de la série, pour compléter sans taper. */
function QuickPicks({ seriesId, onPick, disabled }) {
  const [cards, setCards] = useState([]);

  useEffect(() => {
    let alive = true;
    if (!seriesId) { setCards([]); return undefined; }
    api.series.cards(seriesId, { filter: 'missing', limit: 6, sort: 'index' })
      .then((r) => { if (alive) setCards(r.data ?? []); })
      .catch(() => { if (alive) setCards([]); });
    return () => { alive = false; };
  }, [seriesId]);

  if (!cards.length || disabled) return null;

  return (
    <div className="space-y-2">
      <h4 className="text-[0.76rem] font-medium uppercase tracking-wide text-faint">
        Premières manquantes de la série
      </h4>
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
        {cards.map((c) => (
          <button
            key={c._id}
            type="button"
            onClick={() => onPick(c)}
            className="group flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] py-1 pl-1 pr-2.5 text-left transition-all hover:border-volt-400/45"
          >
            <span className="w-7 overflow-hidden rounded-md border border-[var(--line)]">
              <CardVisual card={c} owned={false} />
            </span>
            <span className="min-w-0">
              <span className="tabular block text-[0.68rem] font-semibold text-accent">{c.number}</span>
              <span className="block max-w-24 truncate text-[0.74rem]">{c.name}</span>
            </span>
            <Plus className="size-3.5 shrink-0 text-[var(--text-3)] transition-colors group-hover:text-accent" />
          </button>
        ))}
      </div>
    </div>
  );
}
