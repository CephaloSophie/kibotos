import { ArrowRight } from 'lucide-react';
import { money } from '../../../shared/format/numbers.js';
import { CardVisual } from '../../cards/components/CardVisual.jsx';
import { MOVEMENT_KINDS } from '../domain/movementKinds.js';

const named = (card, version) => `${card.number} · ${card.name}${version ? ` · ${version}` : ''}`;

export function MovementRecap({ kind, card, incoming, quantity, outVersion, inVersion, person, place, note, price }) {
  const meta = MOVEMENT_KINDS[kind];
  const lines = [
    ['Opération', meta.label],
    ['Carte cédée', named(card, outVersion)],
    incoming ? ['Carte reçue', named(incoming, inVersion)] : null,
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
