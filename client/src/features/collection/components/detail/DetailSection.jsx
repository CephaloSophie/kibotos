/** Une rubrique de la fiche d'une carte : son titre et ce qu'elle contient. */
export function DetailSection({ icon: Icon, title, children }) {
  return (
    <section>
      <h4 className="mb-2 flex items-center gap-1.5 text-[0.78rem] font-semibold uppercase tracking-wide text-faint">
        <Icon className="size-3.5" /> {title}
      </h4>
      {children}
    </section>
  );
}
