import { Lock } from 'lucide-react';
import { Input } from '../../../../shared/ui/Input.jsx';

/** Le nom officiel : toujours affiché, modifiable seulement sur une série personnelle. */
export function OfficialName({ series, value, onChange }) {
  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-2)]/60 px-3.5 py-3">
      <div className="flex items-center gap-1.5 text-[0.72rem] uppercase tracking-wide text-faint">
        <Lock className="size-3.5" /> Nom officiel
      </div>
      {series.custom ? (
        <>
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="mt-1.5"
            placeholder="Nom de votre série"
          />
          <p className="mt-1.5 text-[0.74rem] text-muted">
            Série personnelle : c'est vous qui l'avez créée, son nom vous appartient.
          </p>
        </>
      ) : (
        <>
          <p className="mt-1 font-display text-[1.05rem] font-semibold">{series.name}</p>
          <p className="mt-1 text-[0.74rem] text-muted">
            Défini par la série importée. Toujours affiché, jamais modifiable — c'est la
            référence qui permet de retrouver vos cartes.
          </p>
        </>
      )}
    </div>
  );
}
