import { imageUrl } from '../../cards/domain/imageUrl.js';

export function MovementFace({ side, tone, label }) {
  const image = imageUrl(side?.card);
  const printings = [...new Set((side?.versions ?? []).filter(Boolean))].join(', ');
  return (
    <div className="flex min-w-0 items-center gap-2">
      {image ? (
        <img src={image} alt="" className="h-14 w-10 rounded object-cover"
          onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
      ) : null}
      <div className="min-w-0">
        <div className={`text-[11px] uppercase tracking-wide ${tone === 'rose' ? 'text-rose-300' : 'text-emerald-300'}`}>
          {label}
        </div>
        <div className="truncate text-sm text-slate-100">{side?.card?.name ?? 'Carte'}</div>
        <div className="text-xs text-slate-500">{side?.card?.number}{printings ? ` · ${printings}` : ''}</div>
      </div>
    </div>
  );
}
