/** Jauge en anneau de la mise en page « centrée ». */
export function CoverRing({ theme, share, children }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative mx-auto aspect-square w-[62%]">
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="7" stroke={theme.light ? 'rgba(0,0,0,0.16)' : 'rgba(0,0,0,0.3)'} />
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="7" strokeLinecap="round" stroke={theme.accent} strokeDasharray={`${share * c} ${c}`} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}
