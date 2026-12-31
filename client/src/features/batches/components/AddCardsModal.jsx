import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, CircleCheck, PackagePlus, Plus } from 'lucide-react';
import { today } from '../../../shared/format/dates.js';
import { money, plural } from '../../../shared/format/numbers.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { Modal } from '../../../shared/ui/Modal.jsx';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { useCardReference } from '../../collection/hooks/useCardReference.js';
import { NewCardModal } from '../../series/components/NewCardModal.jsx';
import { useDefaultSeries } from '../../series/hooks/useDefaultSeries.js';
import { useBatchMutations } from '../batchMutations.js';
import { batchesApi } from '../batchesApi.js';
import { useBatchDraft } from '../hooks/useBatchDraft.js';
import { BatchReview } from './BatchReview.jsx';
import { BatchTarget } from './BatchTarget.jsx';
import { DraftPanel } from './DraftPanel.jsx';
import { QuickPicks } from './QuickPicks.jsx';
import { ReferenceChoices } from './ReferenceChoices.jsx';
import { ReferenceField } from './ReferenceField.jsx';

const withBatchId = (batch) => ({ ...batch, lines: batch.lines.map((line) => ({ ...line, batchId: batch._id })) });

/**
 * Ajout de plusieurs cartes sans fermer la fenêtre.
 * Étape 1 : saisie des références, jusqu'au booster de la série, liste visible en direct.
 * Étape 2 : révision du lot validé — correction, remplacement, suppression.
 */
export function AddCardsModal({ open, onClose, seriesId: initialSeriesId, onAdded }) {
  const toast = useToast();
  const { list: trackedList, defaultId, remember } = useDefaultSeries();
  const { createBatch } = useBatchMutations();

  const [seriesId, setSeriesId] = useState(initialSeriesId ?? '');
  const [acquiredAt, setAcquiredAt] = useState(today());
  const [batch, setBatch] = useState(null);
  const [opening, setOpening] = useState(0);
  const [creatingCard, setCreatingCard] = useState(false);
  const inputRef = useRef(null);

  const draft = useBatchDraft(seriesId);
  const { push, clear } = draft;
  const addResolved = useCallback((card) => { push(card); remember(card.seriesId); }, [push, remember]);
  const focusInput = useCallback(() => inputRef.current?.focus(), []);
  const reference = useCardReference({ seriesId, onCard: addResolved, onSettled: focusInput });
  const { reset } = reference;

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
      setBatch(null);
      setAcquiredAt(today());
      setOpening((n) => n + 1);
      clear();
      reset();
    }
    wasOpen.current = open;
  }, [open, initialSeriesId, defaultId, clear, reset]);

  // La liste des séries suivies peut arriver après l'ouverture — sans écraser
  // un choix fait à la main, « Déduire de la référence » compris.
  useEffect(() => {
    if (open && !initialSeriesId && defaultId && !seriesChosen.current) setSeriesId((cur) => cur || defaultId);
  }, [open, initialSeriesId, defaultId]);

  useEffect(() => {
    if (open && !batch) setTimeout(focusInput, 120);
  }, [open, batch, focusInput]);

  const validate = async () => {
    if (!draft.lines.length) return;
    try {
      const created = await createBatch.mutateAsync({
        lines: draft.lines.map(({ card, quantity, version }) => ({ cardId: card._id, quantity, version, acquiredAt })),
        note: null,
      });
      setBatch(withBatchId(created));
      const { copies, newCards } = created.totals;
      toast.success(`${copies} exemplaire${plural(copies)} ajouté${plural(copies)} (${newCards} nouvelle${plural(newCards)})`);
      onAdded?.(created);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const reloadBatch = useCallback(async () => {
    if (!batch?._id) return;
    // Un lot dont on a retiré la dernière carte n'existe plus : retour à la saisie.
    setBatch(await batchesApi.get(batch._id).then(withBatchId, () => null));
  }, [batch?._id]);

  const restart = () => { clear(); reset(); setBatch(null); };

  const footer = batch ? (
    <div className="flex items-center justify-between gap-3">
      <Button variant="ghost" size="md" onClick={restart}>
        <PackagePlus className="size-4" /> Nouveau lot
      </Button>
      <Button variant="primary" size="md" onClick={onClose}>
        <CircleCheck className="size-4" /> Terminer
      </Button>
    </div>
  ) : (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="tabular text-[0.82rem] font-semibold">
          {draft.lines.length} carte{plural(draft.lines.length)} · {draft.totals.copies} exemplaire{plural(draft.totals.copies)}
        </div>
        <div className="tabular text-[0.72rem] text-muted">{money(draft.totals.valueEur)} de valeur ajoutée</div>
      </div>
      <Button variant="primary" size="md" disabled={!draft.lines.length} loading={createBatch.isPending} onClick={validate}>
        Valider l'ajout <ArrowRight className="size-4" />
      </Button>
    </div>
  );

  return (
    <>
      <NewCardModal
        open={creatingCard}
        onClose={() => setCreatingCard(false)}
        defaultName={reference.text.trim()}
        onCreated={(card) => { push(card); reference.type(''); }}
      />
      <Modal
        open={open}
        onClose={onClose}
        size="xl"
        phone="full"
        bodyClass="p-0 sm:p-0 max-lg:p-0!"
        title={batch ? 'Vérifier le lot ajouté' : 'Ajouter des cartes'}
        subtitle={batch
          ? 'Corrigez les quantités, remplacez ou retirez une carte'
          : 'Saisissez une référence (ex. 51/103) et validez avec Entrée — la fenêtre reste ouverte'}
        footer={footer}
      >
        {batch ? (
          <BatchReview batch={batch} seriesId={seriesId} onChanged={reloadBatch} />
        ) : (
          <div className="flex min-h-0 flex-col lg:grid lg:grid-cols-[1fr_23rem] lg:grid-rows-[auto_1fr]">
            {/* Sur téléphone la saisie reste collée en haut pendant qu'on fait
                défiler le lot : le champ et la dernière carte restent visibles
                au-dessus du clavier. */}
            <div className="space-y-4 px-5 py-5 sm:px-6 lg:col-start-1 lg:row-start-1 lg:border-r lg:border-[var(--line)] max-lg:sticky max-lg:top-0 max-lg:z-10 max-lg:space-y-3 max-lg:border-b max-lg:border-[var(--line)] max-lg:bg-[var(--surface-1)] max-lg:px-4 max-lg:py-3">
              <BatchTarget
                key={opening}
                series={trackedList} seriesId={seriesId} acquiredAt={acquiredAt} onDate={setAcquiredAt}
                onSeries={(id) => { seriesChosen.current = true; setSeriesId(id); remember(id); }}
              />

              <ReferenceField ref={inputRef} reference={reference} booster={draft.booster} full={draft.full} />

              {/* Carte inconnue : on propose de la déclarer soi-même. */}
              {reference.error && !reference.choices && reference.text.trim() && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--line-strong)] bg-[var(--surface-2)]/60 px-3.5 py-3 anim-rise">
                  <p className="min-w-0 flex-1 text-[0.82rem] text-muted">
                    Cette carte n'est déclarée par aucune série importée.
                  </p>
                  <Button size="sm" variant="outline" onClick={() => setCreatingCard(true)}>
                    <Plus className="size-3.5" /> La déclarer moi-même
                  </Button>
                </div>
              )}

              {reference.choices && (
                <ReferenceChoices
                  choices={reference.choices}
                  onSeries={(s) => { setSeriesId(s._id); reference.resolve(`${reference.choices.index}`, s._id); }}
                  onCard={(card) => { push(card); reset(); }}
                />
              )}
            </div>

            <DraftPanel draft={draft} />

            {/* Raccourcis de saisie : sous la liste sur mobile, sous les champs sur grand écran. */}
            <div className="border-t border-[var(--line)] px-5 py-4 sm:px-6 lg:col-start-1 lg:row-start-2 lg:border-r">
              <QuickPicks seriesId={seriesId} onPick={push} disabled={draft.full} />
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
