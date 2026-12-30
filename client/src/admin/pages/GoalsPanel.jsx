import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { count } from '../../api.js';
import { GOALS, piecesOf, readRanges, writeRanges } from '../../goals.js';
import { Badge, Button, Chip, EmptyState, Field, Input, Spinner, Switch, cx, useToast } from '../../components/ui.jsx';
import { adminApi } from '../adminApi.js';
import { Panel } from '../common.jsx';

const HINTS = {
  principal: 'Les cartes jusqu\'au total imprimé, chacune une fois.',
  master: 'Toutes les cartes, secrètes comprises, avec la reverse de celles qui en ont une.',
  ultra: 'Le master set, plus les tirages spéciaux et les cartes hors numérotation.',
};

const toForm = (series) => Object.fromEntries(GOALS.map(({ key }) => {
  const g = series.goals?.find((x) => x.key === key);
  return [key, {
    on: !!g,
    cards: g?.cards ?? '',
    mode: g?.versions === '*' ? 'all' : g?.versions ? 'some' : 'none',
    versions: Array.isArray(g?.versions) ? g.versions : [],
    note: g?.note ?? '',
  }];
}));

const toVersions = (f) => (f.mode === 'all' ? '*' : f.mode === 'some' && f.versions.length ? f.versions : null);

/**
 * Ce que « finir cette série » veut dire : le set principal, le master set et
 * le master ultra set — quelles cartes, quels tirages, combien en tout. Rien
 * n'est coché : la série n'a pas d'objectif, et ses collectionneurs ne voient
 * que leur progression sur la série entière.
 */
export default function GoalsPanel({ series, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(() => toForm(series));
  const [busy, setBusy] = useState(false);
  useEffect(() => { setForm(toForm(series)); }, [series.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps
  const ro = !series.rights.edit;

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin', 'series', series._id, 'goals'],
    queryFn: () => adminApi.series.goalCards(series._id),
  });
  const cards = data?.cards ?? [];
  const printings = useMemo(() => [...new Set(cards.flatMap((c) => c.versions))], [cards]);

  if (isLoading) return <div className="grid place-items-center py-12"><Spinner /></div>;
  if (error) return <EmptyState title="Cartes illisibles">{error.message}</EmptyState>;

  const patch = (key, next) => setForm((f) => ({ ...f, [key]: { ...f[key], ...next } }));
  const dirty = JSON.stringify(form) !== JSON.stringify(toForm(series));
  const wrong = GOALS.find(({ key }) => form[key].on && !select(cards, form[key].cards)?.length);

  const save = async () => {
    setBusy(true);
    try {
      const goals = GOALS.filter(({ key }) => form[key].on).map(({ key }) => ({
        key, cards: form[key].cards, versions: toVersions(form[key]), note: form[key].note || null,
      }));
      await adminApi.series.update(series._id, { goals });
      toast.success(goals.length ? 'Objectifs enregistrés' : 'La série n\'a plus d\'objectif');
      onSaved();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel
      title="Objectifs de la série"
      actions={!ro && (
        <Button size="sm" variant="primary" onClick={save} loading={busy} disabled={!dirty || !!wrong}>Enregistrer</Button>
      )}
    >
      <p className="border-b border-[var(--line)] px-4 py-3 text-[0.82rem] text-muted">
        Ce que « finir cette série » veut dire. Chaque collectionneur choisit l'objectif qu'il poursuit ; son classeur, son
        pourcentage et ses manquantes le suivent.
        {wrong && <strong className="mt-1 block text-rose">{wrong.name} : dites quelles cartes en font partie.</strong>}
      </p>
      {!cards.length ? (
        <p className="px-4 py-10 text-center text-[0.86rem] text-muted">Ajoutez d'abord les cartes de la série.</p>
      ) : (
        <div className="divide-y divide-[var(--line)]">
          {GOALS.map((g) => (
            <GoalEditor
              key={g.key} goal={g} form={form[g.key]} cards={cards} printings={printings} printed={series.printedTotal}
              disabled={ro} onChange={(next) => patch(g.key, next)}
            />
          ))}
        </div>
      )}
    </Panel>
  );
}

/** Les cartes de la série que ces positions désignent ; undefined si le texte est faux. */
function select(cards, text) {
  const set = readRanges(text);
  if (set === undefined) return undefined;
  return set === null ? cards : cards.filter((c) => set.has(c.index));
}

function GoalEditor({ goal, form, cards, printings, printed, disabled, onChange }) {
  const [open, setOpen] = useState(false);
  const chosen = select(cards, form.cards);
  const versions = toVersions(form);
  const pieces = (chosen ?? []).reduce((n, c) => n + piecesOf(c, versions), 0);
  const inside = new Set((chosen ?? []).map((c) => c.index));
  const rarities = useMemo(() => [...new Set(cards.map((c) => c.rarity).filter(Boolean))], [cards]);
  const main = printed ? cards.filter((c) => Number.parseInt(c.number, 10) <= printed && String(c.number).endsWith(`/${String(printed).padStart(3, '0')}`)) : [];

  const write = (list) => onChange({ cards: list.length === cards.length ? '*' : writeRanges(list.map((c) => c.index)) });
  const toggle = (group) => {
    const all = group.every((c) => inside.has(c.index));
    write(cards.filter((c) => (group.includes(c) ? !all : inside.has(c.index))));
  };

  return (
    <section className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-3">
        <Switch checked={form.on} onChange={(on) => !disabled && onChange({ on, ...(on && !form.cards ? { cards: '*' } : {}) })} label={goal.name} />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold">{goal.name}</h3>
          <p className="text-[0.78rem] text-muted">{HINTS[goal.key]}</p>
        </div>
        {form.on && (
          <p className="tabular flex gap-1.5">
            <Badge tone="volt">{count(chosen?.length ?? 0)} cartes</Badge>
            {pieces !== (chosen?.length ?? 0) && <Badge tone="aqua">{count(pieces)} à réunir, tirages compris</Badge>}
          </p>
        )}
      </div>

      {form.on && (
        <div className="mt-4 grid gap-4">
          <Field
            label="Quelles cartes" id={`g-${goal.key}-cards`}
            hint="Positions dans la série : « 1-103, 141 », ou « * » pour toutes."
            error={chosen === undefined ? 'Écrivez des positions ou des intervalles, séparés par des virgules.' : undefined}
          >
            <Input id={`g-${goal.key}-cards`} value={form.cards} onChange={(e) => onChange({ cards: e.target.value })} disabled={disabled} />
          </Field>
          {!disabled && (
            <div className="flex flex-wrap items-center gap-1.5">
              {main.length > 0 && <Chip onClick={() => write(main)}>Jusqu'au total imprimé ({main.length})</Chip>}
              <Chip onClick={() => write(cards)}>Toutes ({cards.length})</Chip>
              {rarities.map((r) => {
                const group = cards.filter((c) => c.rarity === r);
                return (
                  <Chip key={r} active={group.every((c) => inside.has(c.index))} onClick={() => toggle(group)} title={`Ajouter ou retirer les ${r}`}>
                    {r} ({group.length})
                  </Chip>
                );
              })}
              <Chip active={open} onClick={() => setOpen((v) => !v)}>Carte par carte</Chip>
            </div>
          )}
          {open && (
            <ul className="grid max-h-80 grid-cols-[repeat(auto-fill,minmax(3.4rem,1fr))] gap-1 overflow-y-auto rounded-xl border border-[var(--line)] bg-[var(--surface-2)]/40 p-2">
              {cards.map((c) => (
                <li key={c.index}>
                  <button
                    type="button" disabled={disabled} aria-pressed={inside.has(c.index)} onClick={() => toggle([c])}
                    title={`${c.number} — ${c.name}${c.versions.length > 1 ? ` (${c.versions.join(', ')})` : ''}`}
                    className={cx(
                      'tabular h-10 w-full truncate rounded-lg border px-1 text-[0.76rem] font-semibold',
                      inside.has(c.index)
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-1)]'
                        : 'border-dashed border-[var(--line-strong)] text-[var(--text-3)]',
                    )}
                  >
                    {String(c.number).split('/')[0]}
                  </button>
                </li>
              ))}
            </ul>
          )}

          <fieldset disabled={disabled}>
            <legend className="mb-1.5 text-[0.8rem] font-medium text-[var(--text-2)]">Quels tirages de chaque carte</legend>
            <div className="flex flex-wrap items-center gap-1.5">
              <Chip active={form.mode === 'none'} onClick={() => !disabled && onChange({ mode: 'none' })}>Un seul suffit</Chip>
              {printings.length > 1 && (
                <>
                  <Chip
                    active={form.mode === 'some'}
                    onClick={() => !disabled && onChange({ mode: 'some', versions: form.versions.length ? form.versions : printings.slice(0, 2) })}
                  >
                    Ceux que je choisis
                  </Chip>
                  <Chip active={form.mode === 'all'} onClick={() => !disabled && onChange({ mode: 'all' })}>Tous ses tirages</Chip>
                </>
              )}
            </div>
            {form.mode === 'some' && (
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5">
                {printings.map((v) => (
                  <label key={v} className="flex min-h-9 items-center gap-2 text-[0.84rem]">
                    <input
                      type="checkbox" className="size-4 accent-[var(--accent)]" checked={form.versions.includes(v)}
                      onChange={(e) => onChange({ versions: e.target.checked ? printings.filter((p) => p === v || form.versions.includes(p)) : form.versions.filter((x) => x !== v) })}
                    />
                    {v} <span className="tabular text-faint">({cards.filter((c) => c.versions.includes(v)).length})</span>
                  </label>
                ))}
              </div>
            )}
          </fieldset>

          <Field label="Ce que le collectionneur lit" id={`g-${goal.key}-note`} hint="Une phrase courte, facultative.">
            <Input id={`g-${goal.key}-note`} value={form.note} maxLength={160} onChange={(e) => onChange({ note: e.target.value })} disabled={disabled} />
          </Field>
        </div>
      )}
    </section>
  );
}
