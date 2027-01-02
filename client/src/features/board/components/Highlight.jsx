import { CardVisual } from '../../cards/components/CardVisual.jsx';

export function Highlight({ label, card, note, onOpen }) {
  if (!card) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--line)] p-3 text-[0.76rem] text-faint">
        {label} — rien à montrer
      </div>
    );
  }
  const Tag = onOpen ? 'button' : 'div';
  return (
    <Tag
      {...(onOpen ? { type: 'button', onClick: () => onOpen(card) } : {})}
      className="group rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-2.5 text-left transition-colors hover:border-[var(--line-strong)]"
    >
      <div className="text-[0.72rem] uppercase tracking-wide text-faint">{label}</div>
      <div className="mt-2 overflow-hidden rounded-lg">
        <CardVisual card={card} trueColor />
      </div>
      <div className="mt-2 truncate text-[0.82rem] font-semibold">{card.name}</div>
      <div className="truncate text-[0.74rem] text-accent">{note?.(card) ?? card.number}</div>
    </Tag>
  );
}
