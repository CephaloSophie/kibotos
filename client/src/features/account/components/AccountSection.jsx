export function AccountSection({ icon: Icon, title, subtitle, children }) {
  return (
    <section className="surface rounded-3xl border border-[var(--line)] p-5 sm:p-6">
      <div className="mb-4 flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--surface-2)] text-[var(--text-2)]">
          <Icon className="size-[1.1rem]" />
        </span>
        <div>
          <h2 className="font-display text-[1.05rem] font-semibold">{title}</h2>
          {subtitle && <p className="text-[0.8rem] text-muted">{subtitle}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}
