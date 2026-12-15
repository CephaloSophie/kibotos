import { useEffect, useMemo, useState } from 'react';
import { ImagePlus, Info, X } from 'lucide-react';
import { marketPrice, money } from '../api.js';
import { useCollectionMutations, useTrackedSeries } from '../hooks.js';
import { Button, Field, Input, Modal, Select, useToast } from './ui.jsx';

const MAX_IMAGE = 3 * 1024 * 1024;

/** Lit un fichier image en base64, prêt pour l'API. */
const toBase64 = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => reject(new Error('Image illisible'));
  reader.readAsDataURL(file);
});

/**
 * Déclare une carte qu'aucun import ne connaît.
 *
 * Ces cartes vivent dans une série personnelle : vous en choisissez le nom, et
 * ce nom reste le vôtre. Pour les séries importées, le nom officiel ne bouge
 * pas — on ne peut pas y ajouter de carte libre, justement pour que la série
 * reste fidèle à sa référence.
 */
export function NewCardModal({ open, onClose, defaultName = '', seriesId, onCreated }) {
  const toast = useToast();
  const m = useCollectionMutations();
  const { data: trackedData } = useTrackedSeries();

  const customSeries = useMemo(
    () => (trackedData?.data ?? []).filter((s) => s.custom),
    [trackedData],
  );

  const [target, setTarget] = useState('');
  const [newSeries, setNewSeries] = useState('');
  const [name, setName] = useState('');
  const [number, setNumber] = useState('');
  const [price, setPrice] = useState('');
  const [rarity, setRarity] = useState('');
  const [image, setImage] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(defaultName);
    setNumber('');
    setPrice('');
    setRarity('');
    setImage(null);
    setError(null);
    const preset = seriesId && customSeries.some((s) => s._id === seriesId) ? seriesId : customSeries[0]?._id ?? '';
    setTarget(preset);
    setNewSeries('');
  }, [open, defaultName, seriesId, customSeries]);

  const pickImage = async (file) => {
    if (!file) return;
    if (file.size > MAX_IMAGE) { setError('Visuel trop lourd (3 Mo maximum)'); return; }
    try {
      setImage({ data: await toBase64(file), name: file.name });
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const submit = async () => {
    setError(null);
    setBusy(true);
    try {
      let destination = target;
      if (!destination) {
        if (!newSeries.trim()) throw new Error('Choisissez une série personnelle ou donnez un nom à créer');
        const created = await m.createCustomSeries.mutateAsync({ name: newSeries.trim() });
        destination = created._id;
      }

      const res = await m.addCustomCard.mutateAsync({
        seriesId: destination,
        name: name.trim(),
        number: number.trim() || undefined,
        priceEur: price === '' ? null : Number(price),
        rarity: rarity.trim() || undefined,
        imageBase64: image?.data,
      });

      toast.success(`« ${res.card.name} » créée`);
      onCreated?.(res.card);
      onClose?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title="Déclarer une carte"
      subtitle="Une carte absente des séries importées"
      footer={(
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Annuler</Button>
          <Button variant="primary" onClick={submit} disabled={!name.trim() || busy} loading={busy}>
            Créer la carte
          </Button>
        </div>
      )}
    >
      <div className="space-y-4">
        {customSeries.length > 0 ? (
          <Field label="Dans quelle série personnelle" hint="Seules vos séries personnelles acceptent des cartes libres.">
            <Select value={target} onChange={(e) => setTarget(e.target.value)}>
              {customSeries.map((s) => (
                <option key={s._id} value={s._id}>{s.name} ({s.setNumber})</option>
              ))}
              <option value="">+ Créer une nouvelle série personnelle…</option>
            </Select>
          </Field>
        ) : (
          <div className="flex gap-2.5 rounded-2xl border border-aqua-500/30 bg-aqua-500/[0.07] px-3.5 py-3">
            <Info className="mt-0.5 size-4 shrink-0 text-aqua" />
            <p className="text-[0.8rem] text-[var(--text-2)]">
              Vous n'avez pas encore de série personnelle : donnez-lui un nom ci-dessous, elle sera
              créée avec la carte.
            </p>
          </div>
        )}

        {!target && (
          <Field label="Nom de la nouvelle série" hint="Ce nom est le vôtre, modifiable à tout moment.">
            <Input
              value={newSeries}
              onChange={(e) => setNewSeries(e.target.value)}
              placeholder="ex. Mes cartes sans série"
            />
          </Field>
        )}

        <Field label="Nom de la carte">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="ex. Pikachu promo" autoFocus />
        </Field>

        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Numéro" hint="Automatique si vide">
            <Input value={number} onChange={(e) => setNumber(e.target.value)} placeholder="007/PERSO1" />
          </Field>
          <Field
            label="Prix de référence (€)"
            hint={price !== '' && Number.isFinite(Number(price))
              ? `Valeur retenue : ${money(marketPrice(price))}`
              : 'La valeur retenue applique + 60 %, comme pour les cartes importées.'}
          >
            <Input
              type="number" step="0.01" min="0" inputMode="decimal"
              value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0,00"
            />
          </Field>
          <Field label="Rareté">
            <Input value={rarity} onChange={(e) => setRarity(e.target.value)} placeholder="ex. Holo" />
          </Field>
        </div>

        <Field label="Visuel (facultatif)" hint="Enregistré dans le dossier de la série, comme les cartes importées.">
          {image ? (
            <div className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2">
              <img src={image.data} alt="" className="h-12 w-9 rounded object-cover" />
              <span className="min-w-0 flex-1 truncate text-[0.8rem]">{image.name}</span>
              <button
                type="button"
                onClick={() => setImage(null)}
                className="grid size-7 place-items-center rounded-lg text-[var(--text-3)] hover:bg-rose-500/15 hover:text-rose"
                aria-label="Retirer le visuel"
              >
                <X className="size-4" />
              </button>
            </div>
          ) : (
            <label className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[var(--line-strong)] px-3 text-[0.84rem] text-[var(--text-2)] hover:border-volt-400/50">
              <ImagePlus className="size-4" /> Choisir une image
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => pickImage(e.target.files?.[0])}
              />
            </label>
          )}
        </Field>

        {error && (
          <p className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-[0.82rem] text-rose">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
