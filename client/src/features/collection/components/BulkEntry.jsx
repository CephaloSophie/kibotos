import { useState } from 'react';
import { ListPlus } from 'lucide-react';
import { count, plural } from '../../../shared/format/numbers.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { Field } from '../../../shared/ui/Field.jsx';
import { Select } from '../../../shared/ui/Select.jsx';
import { Textarea } from '../../../shared/ui/Textarea.jsx';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { useSeriesList } from '../../series/seriesQueries.js';
import { useCopyMutations } from '../copyMutations.js';
import { bulkCopies, bulkLines } from '../domain/bulkText.js';
import { BulkReport } from './BulkReport.jsx';

const EXAMPLE = `1 x5
005 x8
7 x3
011 x9
20
21
25`;

/** Saisie rapide de cartes déjà possédées : une référence par ligne, la quantité en option. */
export function BulkEntry({ report, onReport }) {
  const toast = useToast();
  const { bulkAdd } = useCopyMutations();
  const { data } = useSeriesList({ limit: 200, sort: 'name', dir: 'asc' });
  const series = data?.data ?? [];

  const [text, setText] = useState('');
  const [setNumber, setSetNumber] = useState('');
  const [mode, setMode] = useState('merge');
  const lines = bulkLines(text);
  const copies = bulkCopies(lines);

  const submit = async () => {
    if (!lines.length) return;
    try {
      const res = await bulkAdd.mutateAsync({ text, setNumber: setNumber || undefined, mode });
      onReport(res);
      if (res.added) {
        toast.success(`${res.added} carte(s), ${res.copies} exemplaire(s) ajoutés`);
        setText('');
      } else {
        toast.error('Aucune référence reconnue');
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <section className="surface rounded-3xl p-5 sm:p-6">
      <header className="mb-4 flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-volt-400/15 text-accent">
          <ListPlus className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold">Saisie rapide de cartes possédées</h2>
          <p className="text-[0.84rem] text-muted">
            Une référence par ligne, la quantité en option. Sans limite de 10 :
            c'est le moyen de charger toute une collection d'un coup.
          </p>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1fr_17rem]">
        <Field
          label="Références"
          hint={`Formats : « 51 », « 51/103 », « DLR-51 », avec « x5 », « ×5 » ou « 5 » pour la quantité.`}
        >
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={10}
            spellCheck={false}
            placeholder={EXAMPLE}
            className="tabular font-mono text-[0.86rem] leading-relaxed"
          />
        </Field>

        <div className="space-y-4">
          <Field label="Série par défaut" hint="Pour les références sans numéro de série.">
            <Select value={setNumber} onChange={(e) => setSetNumber(e.target.value)}>
              <option value="">Aucune — référence complète attendue</option>
              {series.map((s) => (
                <option key={s._id} value={s.setNumber}>{s.name} ({s.setNumber})</option>
              ))}
            </Select>
          </Field>

          <Field label="Quantités" hint={mode === 'merge'
            ? 'Les exemplaires s\'ajoutent à ce que vous avez déjà.'
            : 'La quantité indiquée devient la quantité possédée.'}>
            <Select value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="merge">Ajouter aux exemplaires existants</option>
              <option value="set">Fixer la quantité exacte</option>
            </Select>
          </Field>

          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-2)]/60 p-3">
            <p className="tabular text-[0.82rem]">
              <span className="font-semibold text-accent">{count(lines.length)}</span>
              <span className="text-muted"> référence{plural(lines.length)} · </span>
              <span className="font-semibold">{count(copies)}</span>
              <span className="text-muted"> exemplaire{plural(copies)}</span>
            </p>
          </div>

          <Button
            variant="primary" className="w-full" size="lg"
            disabled={!lines.length}
            loading={bulkAdd.isPending}
            onClick={submit}
          >
            <ListPlus className="size-4" /> Ajouter à ma collection
          </Button>
        </div>
      </div>

      {report && <BulkReport report={report} />}
    </section>
  );
}
