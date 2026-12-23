/** Le code de la série, ou un vide qui garde la marque à droite. */
export function CoverCode({ theme, code }) {
  if (!code) return <span />;
  return (
    <span className="tabular text-[0.68rem] font-bold uppercase tracking-[0.08em]" style={{ color: theme.accent }}>
      {code}
    </span>
  );
}
