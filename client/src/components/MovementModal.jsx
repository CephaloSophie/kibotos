import { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, ArrowRight, Check, Gift, HeartCrack, Search, Tag } from 'lucide-react';
import {
  Badge, Button, Field, Input, Modal, Select, Textarea, useToast,
} from './ui.jsx';
import { CardVisual } from './CardTile.jsx';
import {
  DEFAULT_SALE_PRICE, MOVEMENT_KINDS, api, imageUrl, money,
} from '../api.js';
import { useCollectionMutations, useDebounced, useTrackedSeries } from '../hooks.js';

const ICONS = {
  trade: ArrowLeftRight,
  gift: Gift,
  sale: Tag,
  loss: HeartCrack,
};

const HELP = {
  trade: 'Une carte part, une autre arrive. Les deux collections se mettent à jour d\'un coup.',
  gift: 'La carte quitte la collection sans contrepartie.',
  sale: 'La carte part contre un prix. Sans précision, 10 centimes.',
  loss: 'La carte n\'est plus là : égarée, abîmée, introuvable au pointage.',
};

/**
 * Céder une carte : échange, don, vente ou perte.
 *
 * La saisie reste volontairement courte — la carte qui part, éventuellement
 * celle qui arrive, et c'est tout. Les champs « avec qui », « où » et le
 * commentaire sont facultatifs ; la date et l'heure sont enregistrées seules.
 * Rien n'est écrit avant un écran de confirmation qui récapitule l'opération.
 */
export default function MovementModal({ open, card, onClose, defaultKind = 'trade' }) {
  const toast = useToast();
  const { createMovement } = useCollectionMutations();

  const [kind, setKind] = useState(defaultKind);
  const [quantity, setQuantity] = useState(1);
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
  }, [open, defaultKind, card?._id]);

  const meta = MOVEMENT_KINDS[kind];
  const Icon = ICONS[kind];
  const max = card?.quantity ?? 1;
  const ready = !!card && (!meta.needsIn || incoming);

  const submit = async () => {
    try {
      await createMovement.mutateAsync({
        kind,
        outCardId: card._id,
        inCardId: incoming?._id ?? undefined,
        quantity,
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
        <Recap
          kind={kind} card={card} incoming={incoming} quantity={quantity}
          person={person} place={place} note={note}
          price={kind === 'sale' ? (price === '' ? DEFAULT_SALE_PRICE : Number(price)) : null}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {Object.entries(MOVEMENT_KINDS).map(([key, m]) => {
              const K = ICONS[key];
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
          <p className="text-sm text-slate-400">{HELP[kind]}</p>

          <div className="grid gap-4 sm:grid-cols-2">
            <OutgoingCard card={card} />
            {meta.needsIn
              ? <IncomingPicker value={incoming} onPick={setIncoming} excludeId={card._id} />
              : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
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

function OutgoingCard({ card }) {
  return (
    <div className="rounded-2xl border border-rose-400/25 bg-rose-500/5 p-3">
      <div className="mb-2 text-xs uppercase tracking-wide text-rose-300">Elle part</div>
      <div className="flex gap-3">
        <div className="w-20 shrink-0">
          <CardVisual card={card} trueColor />
        </div>
        <div className="min-w-0 text-sm">
          <div className="truncate font-semibold text-slate-100">{card.name}</div>
          <div className="text-slate-400">{card.number}</div>
          <div className="mt-1 text-amber-300">{money(card.priceEur)}</div>
          <Badge tone="neutral" className="mt-2">{card.quantity ?? 1} en collection</Badge>
        </div>
      </div>
    </div>
  );
}

/** Choix de la carte reçue : recherche par numéro ou par nom dans le catalogue. */
function IncomingPicker({ value, onPick, excludeId }) {
  const [term, setTerm] = useState('');
  const [seriesId, setSeriesId] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const debounced = useDebounced(term, 300);
  const { data: tracked } = useTrackedSeries();

  const options = useMemo(() => tracked?.data ?? [], [tracked]);

  // On cherche dans tout le catalogue : une carte reçue peut venir d'une
  // série qu'on ne collectionne pas encore.
  useEffect(() => {
    let alive = true;
    if (!debounced || debounced.length < 2) { setResults([]); return undefined; }
    setBusy(true);
    api.series.searchCards({ q: debounced, limit: 10, seriesId: seriesId || undefined })
      .then((res) => { if (alive) setResults(res?.data ?? []); })
      .catch(() => { if (alive) setResults([]); })
      .finally(() => { if (alive) setBusy(false); });
    return () => { alive = false; };
  }, [debounced, seriesId]);

  if (value) {
    return (
      <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/5 p-3">
        <div className="mb-2 text-xs uppercase tracking-wide text-emerald-300">Elle arrive</div>
        <div className="flex gap-3">
          <div className="w-20 shrink-0"><CardVisual card={value} trueColor /></div>
          <div className="min-w-0 text-sm">
            <div className="truncate font-semibold text-slate-100">{value.name}</div>
            <div className="text-slate-400">{value.number}</div>
            <div className="mt-1 text-amber-300">{money(value.priceEur)}</div>
            <Button variant="ghost" size="sm" className="mt-2" onClick={() => onPick(null)}>Changer</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-1)] p-3">
      <div className="mb-2 text-xs uppercase tracking-wide text-slate-400">Elle arrive</div>
      <Select value={seriesId} onChange={(e) => setSeriesId(e.target.value)} className="mb-2">
        <option value="">Dans mes séries suivies…</option>
        {options.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
      </Select>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
        <Input
          className="pl-9"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="N° ou nom de la carte reçue"
        />
      </div>
      <div className="mt-2 max-h-44 space-y-1 overflow-auto">
        {busy ? <div className="px-2 py-1 text-xs text-slate-500">Recherche…</div> : null}
        {!busy && debounced.length >= 2 && !results.length
          ? <div className="px-2 py-1 text-xs text-slate-500">Aucune carte trouvée</div>
          : null}
        {results.filter((c) => String(c._id) !== String(excludeId)).map((c) => (
          <button
            key={c._id}
            type="button"
            onClick={() => onPick(c)}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-[var(--surface-2)]"
          >
            <img
              src={imageUrl(c) ?? ''}
              alt=""
              className="h-10 w-7 rounded object-cover"
              onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
            />
            <span className="min-w-0 flex-1 truncate">{c.number} · {c.name}</span>
            <span className="text-xs text-amber-300">{money(c.priceEur)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Recap({ kind, card, incoming, quantity, person, place, note, price }) {
  const meta = MOVEMENT_KINDS[kind];
  const lines = [
    ['Opération', meta.label],
    ['Carte cédée', `${card.number} · ${card.name}`],
    incoming ? ['Carte reçue', `${incoming.number} · ${incoming.name}`] : null,
    ['Exemplaires', String(quantity)],
    price !== null ? ['Prix de vente', money(price)] : null,
    person ? ['Avec', person] : null,
    place ? ['Où', place] : null,
    note ? ['Commentaire', note] : null,
    ['Date', new Date().toLocaleString('fr-FR')],
  ].filter(Boolean);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-center gap-4">
        <div className="w-24 opacity-80"><CardVisual card={card} trueColor /></div>
        <ArrowRight className="size-5 text-slate-500" />
        {incoming
          ? <div className="w-24"><CardVisual card={incoming} trueColor /></div>
          : <div className="rounded-xl border border-dashed border-[var(--line-strong)] px-4 py-6 text-xs text-slate-500">Rien en retour</div>}
      </div>
      <dl className="divide-y divide-[var(--line)] rounded-2xl border border-[var(--line)]">
        {lines.map(([k, v]) => (
          <div key={k} className="flex gap-3 px-4 py-2 text-sm">
            <dt className="w-32 shrink-0 text-slate-400">{k}</dt>
            <dd className="min-w-0 flex-1 break-words text-slate-100">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-slate-500">
        L'opération restera annulable depuis la page Échanges : la collection reviendrait alors à son état actuel.
      </p>
    </div>
  );
}
