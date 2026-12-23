import { useRef, useState } from 'react';
import { FileArchive, FileJson, Upload } from 'lucide-react';
import { Button } from '../../../shared/ui/Button.jsx';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { cx } from '../../../shared/ui/cx.js';
import { FileChip } from './FileChip.jsx';

/** Déposer, ou choisir, le JSON d'une série et l'archive de ses visuels. */
export function DropZone({ jsonFile, zipFile, onFiles }) {
  const toast = useToast();
  const [dragging, setDragging] = useState(false);
  const jsonInput = useRef(null);
  const zipInput = useRef(null);

  const take = (files) => {
    for (const file of files) {
      if (file.name.toLowerCase().endsWith('.json')) onFiles({ jsonFile: file });
      else if (/\.(zip)$/i.test(file.name)) onFiles({ zipFile: file });
      else toast.error(`Format non géré : ${file.name}`);
    }
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => { e.preventDefault(); setDragging(false); take(e.dataTransfer.files); }}
      className={cx(
        'rounded-3xl border-2 border-dashed p-6 text-center transition-all duration-300 sm:p-10',
        dragging
          ? 'border-volt-400/70 bg-volt-400/10'
          : 'border-[var(--line-strong)] bg-[var(--surface-1)]/60 hover:border-[var(--text-3)]',
      )}
    >
      <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-[var(--surface-3)]">
        <Upload className="size-6 text-accent" />
      </div>
      <h2 className="mt-4 font-display text-lg font-semibold">Déposez vos fichiers ici</h2>
      <p className="mx-auto mt-1 max-w-sm text-[0.84rem] text-muted">
        Un <code className="rounded bg-[var(--surface-3)] px-1 py-0.5 text-[0.78rem]">.json</code> de série,
        et si besoin un <code className="rounded bg-[var(--surface-3)] px-1 py-0.5 text-[0.78rem]">.zip</code> de visuels.
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <Button variant="primary" onClick={() => jsonInput.current?.click()}>
          <FileJson className="size-4" /> Choisir le JSON
        </Button>
        <Button variant="secondary" onClick={() => zipInput.current?.click()}>
          <FileArchive className="size-4" /> Archive d'images
        </Button>
      </div>

      <input
        ref={jsonInput} type="file" accept=".json,application/json" className="hidden"
        onChange={(e) => e.target.files?.[0] && onFiles({ jsonFile: e.target.files[0] })}
      />
      <input
        ref={zipInput} type="file" accept=".zip,application/zip" className="hidden"
        onChange={(e) => e.target.files?.[0] && onFiles({ zipFile: e.target.files[0] })}
      />

      {(jsonFile || zipFile) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {jsonFile && <FileChip file={jsonFile} icon={FileJson} onRemove={() => onFiles({ jsonFile: null })} />}
          {zipFile && <FileChip file={zipFile} icon={FileArchive} onRemove={() => onFiles({ zipFile: null })} />}
        </div>
      )}
    </div>
  );
}
