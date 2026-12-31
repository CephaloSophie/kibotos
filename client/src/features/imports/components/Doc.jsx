export function Doc({ label, required, children }) {
  return (
    <li className="border-l-2 border-[var(--line)] pl-2.5">
      <code className="text-[0.76rem] font-semibold text-accent">{label}</code>
      {required && <span className="ml-1.5 text-[0.68rem] uppercase text-rose">requis</span>}
      <p className="mt-0.5 text-[0.78rem] text-muted">{children}</p>
    </li>
  );
}
