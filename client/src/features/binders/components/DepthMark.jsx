/** Combien de feuilles le regard traverse : un point par page. */
export function DepthMark({ depth }) {
  return (
    <span
      className="absolute right-1 top-1 flex items-center gap-[2px] rounded-full bg-ink-950/55 px-1 py-[3px] backdrop-blur-sm"
      title={`${depth} ${depth === 1 ? 'page traversée' : 'pages traversées'}`}
    >
      {Array.from({ length: Math.min(depth, 5) }).map((_, i) => (
        <span key={i} className="block size-[3px] rounded-full bg-white/75" />
      ))}
      {depth > 5 ? <span className="text-[0.72rem] font-bold leading-none text-white/75">+</span> : null}
    </span>
  );
}
