import { useRef, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, FileJson, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import { count, plural } from '../../../shared/format/numbers.js';
import { useRefreshCollection } from '../../../shared/query/useWrite.js';
import { Badge } from '../../../shared/ui/Badge.jsx';
import { Button } from '../../../shared/ui/Button.jsx';
import { Chip } from '../../../shared/ui/Chip.jsx';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { cx } from '../../../shared/ui/cx.js';
import { bindersApi } from '../bindersApi.js';

/**
 * Recharger un classeur (`kibotos-binder/1`) : la série visée, les réglages
 * et les cartes possédées. Une série privée absente est recréée depuis le
 * fichier, pour ce compte seulement.
 */
export function BinderImport() {
  const toast = useToast();
  const refresh = useRefreshCollection();
  const input = useRef(null);
  const [file, setFile] = useState(null);
  const [binder, setBinder] = useState(null);
  const [mode, setMode] = useState('merge');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const take = async (f) => {
    setError(null);
    setResult(null);
    setFile(f);
    try {
      const data = JSON.parse(await f.text());
      if (data.format !== 'kibotos-binder/1') throw new Error('Ce fichier n\'est pas un classeur Kibôtos');
      setBinder(data);
    } catch (err) {
      setBinder(null);
      setError(err instanceof SyntaxError ? 'JSON illisible' : err.message);
    }
  };

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await bindersApi.import(binder, mode);
      setResult(res);
      refresh();
      toast.success(`Classeur « ${res.seriesName} » chargé`);
    } catch (err) {
      setError(err.body?.details?.length ? `${err.message} : ${err.body.details.join(' ; ')}` : err.message);
    } finally {
      setBusy(false);
    }
  };

  const copies = binder?.cards?.reduce((n, c) => n + (c.quantity ?? 0), 0) ?? 0;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-5">
        <div className="rounded-3xl border-2 border-dashed border-[var(--line-strong)] bg-[var(--surface-1)]/60 p-6 text-center sm:p-10">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-[var(--surface-3)]">
            <BookOpen className="size-6 text-accent" />
          </div>
          <h2 className="mt-4 font-display text-lg font-semibold">Choisissez un classeur</h2>
          <p className="mx-auto mt-1 max-w-sm text-[0.84rem] text-muted">
            Un fichier <code className="rounded bg-[var(--surface-3)] px-1 py-0.5 text-[0.78rem]">classeur-….json</code>,
            exporté depuis la page d'une série.
          </p>
          <Button variant="primary" className="mt-5" onClick={() => input.current?.click()}>
            <FileJson className="size-4" /> Choisir le fichier
          </Button>
          <input
            ref={input} type="file" accept=".json,application/json" className="hidden"
            onChange={(e) => e.target.files?.[0] && take(e.target.files[0])}
          />
        </div>

        {binder && (
          <div className="surface space-y-3 rounded-2xl p-5 anim-rise">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-lg font-semibold">{binder.series.name}</h3>
              <span className="text-faint">({binder.series.setNumber})</span>
              {binder.series.private && <Badge tone="aqua">série privée</Badge>}
            </div>
            <p className="text-[0.84rem] text-muted">
              {count(binder.cards.length)} carte{plural(binder.cards.length)}, {count(copies)} exemplaire{plural(copies)}
              {binder.settings?.runs > 1 && ` · faite ${binder.settings.runs} fois`}
              {file && <span className="text-faint"> · {file.name}</span>}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[0.82rem] font-medium text-muted">Vos exemplaires :</span>
              <Chip active={mode === 'merge'} onClick={() => setMode('merge')}>
                Compléter jusqu'aux quantités du classeur
              </Chip>
              <Chip active={mode === 'add'} onClick={() => setMode('add')}>
                Ajouter tous ceux du classeur
              </Chip>
            </div>
            <p className={cx('text-[0.76rem] text-faint')}>
              {mode === 'merge'
                ? 'Recharger deux fois le même classeur ne double rien.'
                : 'Chaque exemplaire du classeur s\'ajoute à ceux que vous avez déjà.'}
            </p>

            <Button variant="primary" loading={busy} onClick={submit}>
              <Upload className="size-4" /> Charger le classeur
            </Button>
          </div>
        )}

        {error && (
          <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-[0.84rem] text-rose">{error}</p>
        )}

        {result && (
          <div className="surface space-y-3 rounded-2xl p-5 anim-rise">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="size-5 shrink-0 text-mint" />
              <h3 className="font-display text-lg font-semibold">{result.seriesName}</h3>
              {result.createdSeries && <Badge tone="mint">série recréée</Badge>}
            </div>
            <p className="text-[0.84rem] text-muted">
              {count(result.copies)} exemplaire{plural(result.copies)} ajouté{plural(result.copies)}
              {' '}sur {count(result.cards)} carte{plural(result.cards)}.
              {result.unknown?.length > 0 && ` Inconnues : ${result.unknown.slice(0, 8).join(', ')}.`}
            </p>
            <Button as={Link} to={`/series/${result.seriesId}`} variant="primary" size="sm">
              Ouvrir la série <ArrowRight className="size-4" />
            </Button>
          </div>
        )}
      </div>

      <aside className="surface h-fit rounded-2xl p-5">
        <h3 className="font-display text-[1.02rem] font-semibold">Qu'emporte un classeur ?</h3>
        <ul className="mt-3 space-y-2 text-[0.82rem] text-muted">
          <li>La série visée, désignée par sa catégorie, son code et sa langue.</li>
          <li>Vos réglages : surnom, nombre de fois, noms des niveaux, pochettes, couleur.</li>
          <li>Vos cartes, avec la date de chaque exemplaire, vos étiquettes et vos favoris.</li>
          <li>Pour une série privée, la série entière — et ses visuels si vous les avez inclus.</li>
        </ul>
      </aside>
    </div>
  );
}
