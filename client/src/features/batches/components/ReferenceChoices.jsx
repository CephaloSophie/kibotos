import { Button } from '../../../shared/ui/Button.jsx';

/** Désambiguïsation : plusieurs séries, ou plusieurs cartes, répondent à la référence. */
export function ReferenceChoices({ choices, onSeries, onCard }) {
  return (
    <div className="surface-2 space-y-2.5 rounded-2xl p-3.5 anim-rise">
      <p className="text-[0.8rem] text-muted">
        {choices.kind === 'series'
          ? `Plusieurs séries correspondent à « ${choices.ref} ». Laquelle ?`
          : `Plusieurs cartes correspondent à « ${choices.ref} ».`}
      </p>
      <div className="flex flex-wrap gap-2">
        {choices.kind === 'series'
          ? choices.options.map((s) => (
            <Button key={s._id} size="sm" variant="outline" onClick={() => onSeries(s)}>
              {s.name} <span className="tabular text-faint">({s.setNumber})</span>
            </Button>
          ))
          : choices.options.map((c) => (
            <Button key={c._id} size="sm" variant="outline" onClick={() => onCard(c)}>
              <span className="tabular text-accent">{c.number}</span> {c.name}
              {c.quantity > 0 && <span className="text-faint">×{c.quantity}</span>}
            </Button>
          ))}
      </div>
    </div>
  );
}
