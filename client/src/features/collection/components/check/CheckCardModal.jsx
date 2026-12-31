import { useCallback, useEffect, useRef, useState } from 'react';
import { Scan, Search } from 'lucide-react';
import { plural } from '../../../../shared/format/numbers.js';
import { Button } from '../../../../shared/ui/Button.jsx';
import { Field } from '../../../../shared/ui/Field.jsx';
import { Input } from '../../../../shared/ui/Input.jsx';
import { Modal } from '../../../../shared/ui/Modal.jsx';
import { useToast } from '../../../../shared/ui/ToastProvider.jsx';
import { OwnedBadge } from '../../../cards/components/OwnedBadge.jsx';
import { collectionApi } from '../../collectionApi.js';
import { useCopyMutations } from '../../copyMutations.js';
import { useCardReference } from '../../hooks/useCardReference.js';
import { CheckHistory } from './CheckHistory.jsx';
import { CheckedCard } from './CheckedCard.jsx';

/** Cartes vérifiées gardées sous la main. */
const HISTORY = 12;

/**
 * Vérifier une carte sans quitter la série : on saisit une référence et on
 * obtient aussitôt « possédée » ou « non possédée », le nombre d'exemplaires
 * et les détails. On peut enchaîner les vérifications, ajouter la carte à la
 * collection ou ouvrir sa fiche complète.
 */
export function CheckCardModal({ open, onClose, seriesId, seriesName, onOpenDetail }) {
  const toast = useToast();
  const { increment } = useCopyMutations();

  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const inputRef = useRef(null);

  const focusInput = useCallback(() => inputRef.current?.focus(), []);
  const forget = useCallback(() => setResult(null), []);
  const show = useCallback((card) => {
    setResult(card);
    setHistory((prev) => [card, ...prev.filter((c) => c._id !== card._id)].slice(0, HISTORY));
    setTimeout(focusInput, 60);
  }, [focusInput]);
  const { text, type, resolving, error, choices, resolve, reset } = useCardReference({
    seriesId, onCard: show, onError: forget, onSettled: focusInput,
  });

  useEffect(() => {
    if (!open) return;
    reset();
    setResult(null);
    setHistory([]);
    setTimeout(focusInput, 120);
  }, [open, reset, focusInput]);

  /** Reprendre une carte proposée ou déjà vérifiée. */
  const pick = (card) => { reset(); show(card); };

  /** Recharge la carte affichée après une modification. */
  const reload = async (cardId) => {
    const fresh = await collectionApi.card(cardId);
    setResult(fresh);
    setHistory((prev) => prev.map((c) => (c._id === cardId ? { ...c, quantity: fresh.quantity } : c)));
  };

  const addCopy = async () => {
    await increment.mutateAsync({ cardId: result._id, delta: 1 });
    await reload(result._id);
    toast.success(`${result.number} — ${result.name} ×${(result.quantity ?? 0) + 1}`);
  };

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
              ? `${history.length} carte${plural(history.length)} vérifiée${plural(history.length)}`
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
                value={text}
                onChange={(e) => type(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); resolve(text); } }}
                placeholder={seriesId ? '51' : '51/103'}
                autoComplete="off"
                className="h-12 pl-9 text-[1rem] font-medium"
              />
            </div>
            <Button variant="primary" size="lg" loading={resolving} onClick={() => resolve(text)} className="shrink-0 px-4">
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
                  <Button key={s._id} size="sm" variant="outline" onClick={() => resolve(`${choices.index}/${s.setNumber}`)}>
                    {s.name} <span className="tabular text-faint">({s.setNumber})</span>
                  </Button>
                ))
                : choices.options.map((c) => (
                  <Button key={c._id} size="sm" variant="outline" onClick={() => pick(c)}>
                    <OwnedBadge quantity={c.quantity ?? 0} size="sm" />
                    <span className="tabular text-accent">{c.number}</span> {c.name}
                  </Button>
                ))}
            </div>
          </div>
        )}

        {result && (
          <CheckedCard
            card={result}
            onAdd={addCopy}
            onOpenDetail={() => { onOpenDetail?.(result._id); onClose?.(); }}
          />
        )}

        {history.length > 1 && <CheckHistory cards={history.slice(1)} onPick={pick} />}
      </div>
    </Modal>
  );
}
