import { useState } from 'react';
import { Plus, Tag, X } from 'lucide-react';
import { Button } from '../../../../shared/ui/Button.jsx';
import { Input } from '../../../../shared/ui/Input.jsx';
import { useToast } from '../../../../shared/ui/ToastProvider.jsx';
import { useTags } from '../../collectionQueries.js';
import { useCopyMutations } from '../../copyMutations.js';
import { DetailSection } from './DetailSection.jsx';

const SUGGESTIONS = 6;

/** Les étiquettes de la carte, et celles qu'on utilise déjà ailleurs. */
export function CardTags({ card, owned }) {
  const toast = useToast();
  const { data } = useTags();
  const { updateCard } = useCopyMutations();
  const [draft, setDraft] = useState('');

  const tags = card.tags ?? [];
  const known = (data?.data ?? []).map((tag) => tag.name);
  const suggestions = known.filter((name) => !tags.includes(name)).slice(0, SUGGESTIONS);

  const add = async (value) => {
    const name = value.trim();
    if (!name) return;
    if (tags.includes(name)) { setDraft(''); return; }
    if (!owned) { toast.error('Ajoutez d\'abord la carte à votre collection'); return; }
    await updateCard.mutateAsync({ cardId: card._id, tags: [...tags, name] });
    setDraft('');
  };
  const remove = (name) => updateCard.mutateAsync({ cardId: card._id, tags: tags.filter((tag) => tag !== name) });

  return (
    <DetailSection icon={Tag} title="Étiquettes">
      <div className="flex flex-wrap items-center gap-1.5">
        {tags.map((name) => (
          <span
            key={name}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface-2)] py-1 pl-2.5 pr-1 text-[0.78rem]"
          >
            {name}
            <button
              type="button"
              onClick={() => remove(name)}
              className="grid size-5 place-items-center rounded-full text-[var(--text-3)] hover:bg-rose-500/20 hover:text-rose"
              aria-label={`Retirer ${name}`}
            >
              <X className="size-3" />
            </button>
          </span>
        ))}
      </div>

      <div className="mt-2 flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(draft); } }}
          placeholder="Nouvelle étiquette…"
          className="h-9 text-[0.84rem]"
          list="tag-suggestions"
        />
        <datalist id="tag-suggestions">
          {known.map((name) => <option key={name} value={name} />)}
        </datalist>
        <Button size="sm" variant="secondary" onClick={() => add(draft)} disabled={!draft.trim()}>
          <Plus className="size-4" />
        </Button>
      </div>

      {suggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {suggestions.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => add(name)}
              className="rounded-full border border-dashed border-[var(--line-strong)] px-2 py-0.5 text-[0.72rem] text-[var(--text-3)] hover:border-volt-400/50 hover:text-accent"
            >
              + {name}
            </button>
          ))}
        </div>
      )}
    </DetailSection>
  );
}
