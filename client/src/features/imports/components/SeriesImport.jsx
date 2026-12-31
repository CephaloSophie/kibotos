import { useState } from 'react';
import { Lock, Upload } from 'lucide-react';
import { useRefreshCollection } from '../../../shared/query/useWrite.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { Chip } from '../../../shared/ui/Chip.jsx';
import { Field } from '../../../shared/ui/Field.jsx';
import { Select } from '../../../shared/ui/Select.jsx';
import { Spinner } from '../../../shared/ui/Spinner.jsx';
import { Textarea } from '../../../shared/ui/Textarea.jsx';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { useActiveCategory } from '../../categories/categoryQueries.js';
import { seriesApi } from '../../series/seriesApi.js';
import { DropZone } from './DropZone.jsx';
import { ImportResult } from './ImportResult.jsx';

/** Importer sa propre série : elle reste privée, ses visuels aussi. */
export function SeriesImport() {
  const toast = useToast();
  const refresh = useRefreshCollection();
  const { id: activeCategoryId, followed } = useActiveCategory();

  const [files, setFiles] = useState({ jsonFile: null, zipFile: null });
  const [pasted, setPasted] = useState('');
  const [mode, setMode] = useState('merge');
  const [categoryId, setCategoryId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const targetCategory = categoryId ?? activeCategoryId ?? (followed[0] ? String(followed[0]._id) : '');

  /** Un formulaire quand il y a un fichier à envoyer, le JSON collé sinon. */
  const send = () => {
    const { jsonFile, zipFile } = files;
    if (!jsonFile && !zipFile) {
      if (!pasted.trim()) throw new Error('Choisissez un fichier JSON ou collez son contenu');
      return seriesApi.importJson(JSON.parse(pasted), mode, targetCategory);
    }
    const form = new FormData();
    if (jsonFile) form.append('json', jsonFile);
    else if (pasted.trim()) form.append('json', pasted);
    if (zipFile) form.append('images', zipFile);
    form.append('mode', mode);
    if (targetCategory) form.append('categoryId', targetCategory);
    return seriesApi.importFiles(form);
  };

  const submit = async () => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await send();
      setResult(res);
      refresh();
      toast.success(`${res.series.name} : ${res.cardsImported} cartes importées`);
    } catch (err) {
      setError(err instanceof SyntaxError ? `JSON invalide : ${err.message}` : err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface-1)] p-4">
        <Lock className="mt-0.5 size-4 shrink-0 text-aqua" />
        <p className="text-[0.82rem] text-muted">
          Une série importée ici est <strong className="text-[var(--text-1)]">privée</strong> : elle n'apparaît
          que pour vous. Les séries du catalogue partagé sont préparées puis validées par l'équipe d'administration.
        </p>
      </div>

      {followed.length > 0 && (
        <Field label="Catégorie de la série" id="imp-cat">
          <Select id="imp-cat" value={targetCategory} onChange={(e) => setCategoryId(e.target.value)}>
            {followed.map((c) => (
              <option key={c._id} value={c._id}>{c.icon ? `${c.icon} ` : ''}{c.name}</option>
            ))}
          </Select>
        </Field>
      )}

      <DropZone {...files} onFiles={(change) => setFiles((current) => ({ ...current, ...change }))} />

      <Field
        label="…ou collez le JSON"
        hint="Pratique pour un petit lot de cartes, ou avec des visuels en base64."
      >
        <Textarea
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
          placeholder='{ "series": { "setNumber": "103", … }, "cards": [ … ] }'
          className="min-h-36 font-mono text-[0.78rem]"
          spellCheck={false}
        />
      </Field>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[0.82rem] font-medium text-muted">Si la série existe déjà :</span>
        <Chip active={mode === 'merge'} onClick={() => setMode('merge')}>
          Mettre à jour (prix, visuels)
        </Chip>
        <Chip active={mode === 'replace'} onClick={() => setMode('replace')}>
          Remplacer les cartes
        </Chip>
      </div>

      {error && (
        <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-[0.84rem] text-rose">
          {error}
        </p>
      )}

      <Button
        variant="primary" size="lg" loading={busy}
        disabled={!files.jsonFile && !pasted.trim()}
        onClick={submit}
        className="w-full sm:w-auto"
      >
        <Upload className="size-5" /> Lancer l'import
      </Button>

      {busy && (
        <div className="flex items-center gap-3 text-[0.85rem] text-muted">
          <Spinner /> Import en cours — les visuels sont écrits sur le disque…
        </div>
      )}

      {result && <ImportResult result={result} />}
    </div>
  );
}
