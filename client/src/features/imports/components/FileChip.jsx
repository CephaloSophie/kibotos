import { X } from 'lucide-react';

export function FileChip({ file, icon: Icon, onRemove }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface-2)] py-1 pl-2.5 pr-1 text-[0.8rem]">
      <Icon className="size-3.5 text-accent" />
      <span className="max-w-44 truncate">{file.name}</span>
      <span className="tabular text-faint">{(file.size / 1024 / 1024).toFixed(1)} Mo</span>
      <button
        type="button" onClick={onRemove}
        className="grid size-5 place-items-center rounded-full text-[var(--text-3)] hover:bg-rose-500/20 hover:text-rose"
        aria-label="Retirer"
      >
        <X className="size-3" />
      </button>
    </span>
  );
}
