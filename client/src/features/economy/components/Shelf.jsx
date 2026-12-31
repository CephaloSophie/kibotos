export function Shelf({ title, hint, children }) {
  return (
    <section>
      <h2 className="font-display text-[1.05rem] font-semibold">{title}</h2>
      {hint && <p className="text-[0.8rem] text-muted">{hint}</p>}
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{children}</div>
    </section>
  );
}
