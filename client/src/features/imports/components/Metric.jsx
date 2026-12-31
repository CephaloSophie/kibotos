export function Metric({ label, value }) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)]/60 px-3 py-2">
      <dt className="text-[0.68rem] uppercase tracking-wide text-faint">{label}</dt>
      <dd className="tabular mt-0.5 font-semibold">{value}</dd>
    </div>
  );
}
