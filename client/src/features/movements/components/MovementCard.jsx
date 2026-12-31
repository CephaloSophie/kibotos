import { useState } from 'react';
import { ArrowLeftRight, ArrowRight, RotateCcw, Undo2 } from 'lucide-react';
import { dateLong } from '../../../shared/format/dates.js';
import { money } from '../../../shared/format/numbers.js';
import { Badge } from '../../../shared/ui/Badge.jsx';
import { Button } from '../../../shared/ui/Button.jsx';
import { cx } from '../../../shared/ui/cx.js';
import { MOVEMENT_ICONS } from '../domain/movementHelp.js';
import { MOVEMENT_KINDS } from '../domain/movementKinds.js';
import { MovementFace } from './MovementFace.jsx';

const TONES = { trade: 'volt', gift: 'neutral', sale: 'success', loss: 'danger' };

/** Un mouvement : ce qui est parti, ce qui est arrivé en retour, et de quoi l'annuler. */
export function MovementCard({ movement, pending, onCancel }) {
  const [confirming, setConfirming] = useState(false);
  const meta = MOVEMENT_KINDS[movement.kind] ?? { label: movement.kind };
  const Icon = MOVEMENT_ICONS[movement.kind] ?? ArrowLeftRight;
  const cancel = async () => {
    await onCancel(movement);
    setConfirming(false);
  };

  return (
    <li
      className={cx('rounded-2xl border border-[var(--line)] bg-[var(--surface-1)] p-4', movement.cancelled && 'opacity-60')}
    >
      <div className="flex flex-wrap items-center gap-3">
        <Badge tone={TONES[movement.kind] ?? 'neutral'}>
          <Icon className="size-3.5" /> {meta.label}
        </Badge>
        <span className="text-xs text-slate-400">{dateLong(movement.at)}</span>
        {movement.cancelled ? <Badge tone="neutral">annulé</Badge> : null}
        {movement.priceEur !== null && movement.priceEur !== undefined
          ? <Badge tone="success">{money(movement.priceEur * (movement.out?.quantity ?? 1))}</Badge>
          : null}
        {movement.out?.quantity > 1 ? <Badge tone="amber">×{movement.out.quantity}</Badge> : null}

        {!movement.cancelled ? (
          confirming ? (
            <span className="ml-auto flex items-center gap-2">
              <span className="text-xs text-slate-400">Annuler ce mouvement ?</span>
              <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>Non</Button>
              <Button size="sm" onClick={cancel} disabled={pending}>
                <RotateCcw className="size-3.5" /> Oui, annuler
              </Button>
            </span>
          ) : (
            <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setConfirming(true)}>
              <Undo2 className="size-3.5" /> Annuler
            </Button>
          )
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4">
        <MovementFace side={movement.out} tone="rose" label="part" />
        <ArrowRight className="size-4 shrink-0 text-slate-600" />
        {movement.in
          ? <MovementFace side={movement.in} tone="emerald" label="arrive" />
          : <span className="text-sm text-slate-500">
            {movement.kind === 'sale' ? 'Vendue' : movement.kind === 'gift' ? 'Donnée' : 'Perdue'}
          </span>}
      </div>

      {(movement.person || movement.place || movement.note) ? (
        <p className="mt-3 text-sm text-slate-400">
          {[movement.person && `avec ${movement.person}`, movement.place && `à ${movement.place}`, movement.note]
            .filter(Boolean).join(' · ')}
        </p>
      ) : null}
    </li>
  );
}
