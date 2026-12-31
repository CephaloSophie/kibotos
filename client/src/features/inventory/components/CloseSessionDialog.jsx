import { RotateCcw } from 'lucide-react';
import { count } from '../../../shared/format/numbers.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { Modal } from '../../../shared/ui/Modal.jsx';
import { Stat } from '../../../shared/ui/Stat.jsx';

/** Confirmation de clôture : aligner la collection, ou garder les écarts ouverts. */
export function CloseSessionDialog({ open, stats, pending, onCancel, onConfirm }) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title="Clôturer le pointage"
      subtitle={`${stats.ecarts} écart(s) sur ${stats.pointees} ligne(s) pointée(s)`}
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={onCancel}>Revenir</Button>
          <Button variant="ghost" onClick={() => onConfirm(false)} disabled={pending}>
            Laisser les écarts ouverts
          </Button>
          <Button onClick={() => onConfirm(true)} disabled={pending}>
            <RotateCcw className="size-4" />
            {pending ? 'Enregistrement…' : 'Aligner la collection'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-sm">
        <div className="grid gap-3 sm:grid-cols-2">
          <Stat label="Exemplaires manquants" value={count(stats.manques)} tone={stats.manques ? 'danger' : 'neutral'} />
          <Stat label="Exemplaires en trop" value={count(stats.surplus)} tone={stats.surplus ? 'amber' : 'neutral'} />
        </div>
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-4 text-slate-300">
          <p className="font-semibold text-slate-100">Aligner la collection</p>
          <p className="mt-1 text-slate-400">
            La collection prend la valeur comptée. Les {count(stats.manques)} exemplaire(s) manquant(s)
            sortent comme <strong className="text-slate-200">pertes</strong> : vous les retrouverez dans
            les mouvements, et chaque perte reste annulable.
          </p>
        </div>
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-4 text-slate-300">
          <p className="font-semibold text-slate-100">Laisser les écarts ouverts</p>
          <p className="mt-1 text-slate-400">
            Rien ne change dans la collection. Les écarts remontent dans les anomalies, à trancher
            quand vous aurez cherché la carte.
          </p>
        </div>
      </div>
    </Modal>
  );
}
