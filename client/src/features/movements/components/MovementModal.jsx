import { useEffect, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { Button } from '../../../shared/ui/Button.jsx';
import { Field } from '../../../shared/ui/Field.jsx';
import { Input } from '../../../shared/ui/Input.jsx';
import { Modal } from '../../../shared/ui/Modal.jsx';
import { Select } from '../../../shared/ui/Select.jsx';
import { Textarea } from '../../../shared/ui/Textarea.jsx';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { MOVEMENT_HELP, MOVEMENT_ICONS } from '../domain/movementHelp.js';
import { DEFAULT_SALE_PRICE, MOVEMENT_KINDS } from '../domain/movementKinds.js';
import { cedable, heldPrintings, possiblePrintings } from '../domain/printingOptions.js';
import { useMovementMutations } from '../movementMutations.js';
import { IncomingPicker } from './IncomingPicker.jsx';
import { MovementRecap } from './MovementRecap.jsx';
import { OutgoingCard } from './OutgoingCard.jsx';
import { PrintingField } from './PrintingField.jsx';

/**
 * Céder une carte : échange, don, vente ou perte.
 *
 * La saisie reste volontairement courte — la carte qui part, éventuellement
 * celle qui arrive, et c'est tout. Les champs « avec qui », « où » et le
 * commentaire sont facultatifs ; la date et l'heure sont enregistrées seules.
 * Rien n'est écrit avant un écran de confirmation qui récapitule l'opération.
 */
export function MovementModal({ open, card, onClose, defaultKind = 'trade' }) {
  const toast = useToast();
  const { createMovement } = useMovementMutations();

  const [kind, setKind] = useState(defaultKind);
  const [quantity, setQuantity] = useState(1);
  const [outVersion, setOutVersion] = useState('');
  const [inVersion, setInVersion] = useState('');
  const [person, setPerson] = useState('');
  const [place, setPlace] = useState('');
  const [note, setNote] = useState('');
  const [price, setPrice] = useState('');
  const [incoming, setIncoming] = useState(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!open) return;
    setKind(defaultKind);
    setQuantity(1);
    setPerson(''); setPlace(''); setNote(''); setPrice('');
    setIncoming(null); setConfirming(false);
    setOutVersion(''); setInVersion('');
  }, [open, defaultKind, card?._id]);

  const meta = MOVEMENT_KINDS[kind];
  const max = cedable(card, outVersion);
  const ready = !!card && (!meta.needsIn || incoming);

  const submit = async () => {
    try {
      await createMovement.mutateAsync({
        kind,
        outCardId: card._id,
        inCardId: incoming?._id ?? undefined,
        quantity,
        outVersion: outVersion || undefined,
        inVersion: (meta.needsIn && inVersion) || undefined,
        person: person.trim() || undefined,
        place: place.trim() || undefined,
        note: note.trim() || undefined,
        priceEur: kind === 'sale' && price !== '' ? Number(price) : undefined,
      });
      toast.success(`${meta.label} enregistré${kind === 'sale' || kind === 'loss' ? 'e' : ''}`);
      onClose?.();
    } catch (err) {
      toast.error(err.message);
      setConfirming(false);
    }
  };

  if (!card) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={confirming ? 'Confirmer l\'opération' : 'Céder cette carte'}
      subtitle={confirming ? 'Rien n\'est encore enregistré.' : `${card.number} · ${card.name}`}
      size="lg"
      footer={confirming ? (
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirming(false)}>Revenir</Button>
          <Button onClick={submit} disabled={createMovement.isPending}>
            <Check className="size-4" />
            {createMovement.isPending ? 'Enregistrement…' : `Confirmer : ${meta.label.toLowerCase()}`}
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Annuler</Button>
          <Button onClick={() => setConfirming(true)} disabled={!ready}>
            {meta.verb} <ArrowRight className="size-4" />
          </Button>
        </div>
      )}
    >
      {confirming ? (
        <MovementRecap
          kind={kind} card={card} incoming={incoming} quantity={quantity}
          outVersion={outVersion} inVersion={inVersion}
          person={person} place={place} note={note}
          price={kind === 'sale' ? (price === '' ? DEFAULT_SALE_PRICE : Number(price)) : null}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {Object.entries(MOVEMENT_KINDS).map(([key, m]) => {
              const K = MOVEMENT_ICONS[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setKind(key)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm transition ${
                    kind === key
                      ? 'border-amber-400/60 bg-amber-400/10 text-amber-200'
                      : 'border-[var(--line)] text-slate-300 hover:border-[var(--line-strong)]'
                  }`}
                >
                  <K className="size-4" /> {m.label}
                </button>
              );
            })}
          </div>
          <p className="text-sm text-slate-400">{MOVEMENT_HELP[kind]}</p>

          <div className="grid gap-4 sm:grid-cols-2">
            <OutgoingCard card={card} />
            {meta.needsIn
              ? <IncomingPicker value={incoming} onPick={(next) => { setIncoming(next); setInVersion(''); }} excludeId={card._id} />
              : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <PrintingField
              label="Quel tirage part" automatic="Un double d'abord" options={heldPrintings(card)}
              value={outVersion} onChange={(version) => { setOutVersion(version); setQuantity(1); }}
            />
            {meta.needsIn ? (
              <PrintingField
                label="Quel tirage arrive" options={possiblePrintings(incoming)}
                value={inVersion} onChange={setInVersion}
              />
            ) : null}
            {max > 1 ? (
              <Field label="Combien d'exemplaires" hint={`Vous en avez ${max}`}>
                <Select value={quantity} onChange={(e) => setQuantity(Number(e.target.value))}>
                  {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </Select>
              </Field>
            ) : null}
            {meta.hasPrice ? (
              <Field label="Prix de vente (€)" hint="Facultatif — 10 centimes par défaut">
                <Input
                  type="number" step="0.01" min="0" inputMode="decimal"
                  value={price} placeholder="0,10"
                  onChange={(e) => setPrice(e.target.value)}
                />
              </Field>
            ) : null}
            <Field label="Avec qui" hint="Facultatif">
              <Input value={person} onChange={(e) => setPerson(e.target.value)} placeholder="Prénom, pseudo, boutique…" />
            </Field>
            <Field label="Où" hint="Facultatif">
              <Input value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Club, brocante, en ligne…" />
            </Field>
          </div>

          <Field label="Commentaire" hint="Facultatif — la date et l'heure sont enregistrées automatiquement">
            <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </div>
      )}
    </Modal>
  );
}
