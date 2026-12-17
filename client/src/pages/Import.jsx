import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BulkCollection } from '../components/BulkCollection.jsx';
import {
  ArrowRight, BookOpen, Boxes, CheckCircle2, FileJson, FileArchive, Info, ListPlus, Lock, Upload, X,
} from 'lucide-react';
import { api, count } from '../api.js';
import { useActiveCategory } from '../auth.jsx';
import { useRefreshCollection } from '../hooks.js';
import { BinderImport } from '../components/BinderImport.jsx';
import {
  Badge, Button, Chip, Field, Select, Spinner, Textarea, cx, useToast,
} from '../components/ui.jsx';

/** Modèle minimal, téléchargeable, qui documente chaque champ accepté. */
const TEMPLATE = {
  formatVersion: 1,
  series: {
    setNumber: '103',
    code: 'DLR',
    name: 'Nom de la série',
    language: 'FR',
    printedTotal: 103,
    releaseDate: '2026-01-31',
    priceSource: 'Cardmarket',
    pricesUpdatedAt: '2026-01-31T00:00:00.000Z',
    source: 'https://exemple.test',
    logo: { base64: 'data:image/png;base64,…  (facultatif)' },
  },
  cards: [
    {
      index: 1,
      number: '001/103',
      name: 'Nom de la carte',
      rarity: 'Commune',
      illustrator: 'Illustrateur',
      priceEur: 0.03,
      currency: 'EUR',
      versions: ['Standard', 'Reverse'],
      imageFile: '001.webp',
      imageBase64: 'data:image/webp;base64,…  (alternative au ZIP)',
      remoteImage: 'https://exemple.test/001.webp',
      sourceUrl: 'https://exemple.test/carte/1',
      sourceId: 1,
    },
    {
      index: 2,
      number: '002/103',
      name: 'Carte minimale (seuls name et index/number sont requis)',
      priceEur: 0.5,
      imageFile: '002.webp',
    },
  ],
};

export default function Import() {
  const toast = useToast();
  const refresh = useRefreshCollection();

  const [jsonFile, setJsonFile] = useState(null);
  const [zipFile, setZipFile] = useState(null);
  const [pasted, setPasted] = useState('');
  const [mode, setMode] = useState('merge');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [tab, setTab] = useState('series');
  const { id: activeCategoryId, followed } = useActiveCategory();
  const [categoryId, setCategoryId] = useState(null);
  const targetCategory = categoryId ?? activeCategoryId ?? (followed[0] ? String(followed[0]._id) : '');

  const jsonInput = useRef(null);
  const zipInput = useRef(null);

  const takeFiles = (files) => {
    for (const file of files) {
      if (file.name.toLowerCase().endsWith('.json')) setJsonFile(file);
      else if (/\.(zip)$/i.test(file.name)) setZipFile(file);
      else toast.error(`Format non géré : ${file.name}`);
    }
  };

  const submit = async () => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      let res;
      if (jsonFile || zipFile) {
        const fd = new FormData();
        if (jsonFile) fd.append('json', jsonFile);
        else if (pasted.trim()) fd.append('json', pasted);
        if (zipFile) fd.append('images', zipFile);
        fd.append('mode', mode);
        if (targetCategory) fd.append('categoryId', targetCategory);
        res = await api.series.importFiles(fd);
      } else if (pasted.trim()) {
        res = await api.series.importJson(JSON.parse(pasted), mode, targetCategory);
      } else {
        throw new Error('Choisissez un fichier JSON ou collez son contenu');
      }
      setResult(res);
      refresh();
      toast.success(`${res.series.name} : ${res.cardsImported} cartes importées`);
    } catch (err) {
      setError(err instanceof SyntaxError ? `JSON invalide : ${err.message}` : err.message);
    } finally {
      setBusy(false);
    }
  };

  const downloadTemplate = () => {
    const blob = new Blob([JSON.stringify(TEMPLATE, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'modele-serie.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">Importer et sauvegarder</h1>
        <p className="mt-1 text-[0.86rem] text-muted">
          {tab === 'series'
            ? 'Importez votre propre série : elle reste privée, vous seul la voyez. Un fichier JSON décrit la série et ses cartes ; les visuels arrivent dans une archive ZIP ou en base64 dans le JSON.'
            : tab === 'binders'
              ? 'Rechargez un classeur exporté : la série, vos réglages et les cartes que vous y aviez rangées.'
              : 'Chargez d\u2019un coup les cartes que vous possédez déjà, et gardez une sauvegarde de votre collection.'}
        </p>
      </header>

      <div className="flex flex-wrap gap-1.5">
        {[
          { key: 'series', label: 'Ma propre série', icon: Boxes },
          { key: 'binders', label: 'Un classeur', icon: BookOpen },
          { key: 'collection', label: 'Mes cartes possédées', icon: ListPlus },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cx(
              'inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-[0.86rem] font-medium transition-colors',
              tab === key
                ? 'border-volt-400/50 bg-volt-400/15 text-accent'
                : 'border-[var(--line)] bg-[var(--surface-1)] text-muted hover:text-[var(--text-1)]',
            )}
          >
            <Icon className="size-4" /> {label}
          </button>
        ))}
      </div>

      {tab === 'collection' && <BulkCollection />}
      {tab === 'binders' && <BinderImport />}

      <div className={cx('grid gap-5 lg:grid-cols-[1fr_22rem]', tab !== 'series' && 'hidden')}>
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

          {/* ------------------------------------------------- dépôt */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); takeFiles(e.dataTransfer.files); }}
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
              onChange={(e) => e.target.files?.[0] && setJsonFile(e.target.files[0])}
            />
            <input
              ref={zipInput} type="file" accept=".zip,application/zip" className="hidden"
              onChange={(e) => e.target.files?.[0] && setZipFile(e.target.files[0])}
            />

            {(jsonFile || zipFile) && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                {jsonFile && <FileChip file={jsonFile} icon={FileJson} onRemove={() => setJsonFile(null)} />}
                {zipFile && <FileChip file={zipFile} icon={FileArchive} onRemove={() => setZipFile(null)} />}
              </div>
            )}
          </div>

          {/* ------------------------------------------ JSON collé */}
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

          {/* ------------------------------------------------- options */}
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
            disabled={!jsonFile && !pasted.trim()}
            onClick={submit}
            className="w-full sm:w-auto"
          >
            <Upload className="size-5" /> Lancer l'import
          </Button>

          {/* -------------------------------------------- résultat */}
          {busy && (
            <div className="flex items-center gap-3 text-[0.85rem] text-muted">
              <Spinner /> Import en cours — les visuels sont écrits sur le disque…
            </div>
          )}

          {result && (
            <div className="surface space-y-3 rounded-2xl border-mint-500/35 p-5 anim-rise">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="size-5 shrink-0 text-mint" />
                <h3 className="font-display text-lg font-semibold">
                  {result.series.name} <span className="text-faint">({result.series.setNumber})</span>
                </h3>
                <Badge tone={result.created ? 'mint' : 'volt'}>
                  {result.created ? 'série créée' : 'série mise à jour'}
                </Badge>
                <Badge tone="aqua"><Lock className="size-3" /> privée</Badge>
              </div>

              <dl className="grid grid-cols-2 gap-2 text-[0.82rem] sm:grid-cols-4">
                <Metric label="Cartes" value={count(result.cardsImported)} />
                <Metric label="Visuels écrits" value={count(result.imagesWritten)} />
                <Metric label="Depuis le ZIP" value={count(result.imagesFromZip)} />
                <Metric label="Depuis base64" value={count(result.imagesFromBase64)} />
              </dl>

              {result.imagesMissing?.length > 0 && (
                <p className="text-[0.78rem] text-muted">
                  Sans visuel : {result.imagesMissing.slice(0, 10).join(', ')}
                  {result.imagesMissing.length > 10 && ` … (+${result.imagesMissing.length - 10})`}
                </p>
              )}

              <Button as={Link} to={`/series/${result.seriesId}`} variant="primary" size="sm">
                Ouvrir la série <ArrowRight className="size-4" />
              </Button>
            </div>
          )}
        </div>

        {/* ----------------------------------------------- documentation */}
        <aside className="space-y-4">
          <div className="surface rounded-2xl p-5">
            <h3 className="flex items-center gap-2 font-display text-[1.02rem] font-semibold">
              <Info className="size-4 text-aqua" /> Format attendu
            </h3>

            <p className="mt-2 text-[0.82rem] text-muted">
              Deux clés : <code className="text-accent">series</code> et{' '}
              <code className="text-accent">cards</code>.
            </p>

            <ul className="mt-3 space-y-2 text-[0.8rem]">
              <Doc label="series.setNumber" required>
                Identifiant court de la série, repris dans les références (« 51/<b>103</b> ») et
                comme nom du dossier d'images.
              </Doc>
              <Doc label="series.name" required>Nom affiché.</Doc>
              <Doc label="series.language">FR par défaut. Deux séries peuvent partager un numéro si la langue diffère.</Doc>
              <Doc label="cards[].name" required>Nom de la carte.</Doc>
              <Doc label="cards[].index / number">
                Position dans la série. Déduite de <code>number</code> si absente.
              </Doc>
              <Doc label="cards[].priceEur">Valeur unitaire en euros.</Doc>
              <Doc label="cards[].imageBase64">Visuel embarqué (<code>data:image/…;base64,…</code>).</Doc>
              <Doc label="cards[].imageFile">Nom du fichier à prendre dans le ZIP.</Doc>
            </ul>

            <p className="mt-3 text-[0.78rem] text-faint">
              Sans <code>imageFile</code>, les visuels du ZIP sont aussi reconnus par leur
              numéro : <code>001.webp</code>, <code>1.jpg</code>…
            </p>

            <div className="mt-4 flex flex-col gap-2">
              <Button variant="secondary" size="sm" onClick={downloadTemplate}>
                <FileJson className="size-4" /> Télécharger le modèle
              </Button>
              <Button as={Link} to="/series" variant="ghost" size="sm">
                Voir mes séries <ArrowRight className="size-3.5" />
              </Button>
            </div>
          </div>

          <div className="surface rounded-2xl p-5">
            <h3 className="font-display text-[1.02rem] font-semibold">Exporter comme modèle</h3>
            <p className="mt-2 text-[0.82rem] text-muted">
              Depuis une série, le bouton d'export produit un JSON au même format — avec ou sans
              visuels en base64. C'est le gabarit le plus sûr pour en créer une nouvelle. Pour
              emporter aussi vos cartes et vos réglages, exportez plutôt le classeur.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function FileChip({ file, icon: Icon, onRemove }) {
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

function Metric({ label, value }) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)]/60 px-3 py-2">
      <dt className="text-[0.68rem] uppercase tracking-wide text-faint">{label}</dt>
      <dd className="tabular mt-0.5 font-semibold">{value}</dd>
    </div>
  );
}

function Doc({ label, required, children }) {
  return (
    <li className="border-l-2 border-[var(--line)] pl-2.5">
      <code className="text-[0.76rem] font-semibold text-accent">{label}</code>
      {required && <span className="ml-1.5 text-[0.68rem] uppercase text-rose">requis</span>}
      <p className="mt-0.5 text-[0.78rem] text-muted">{children}</p>
    </li>
  );
}
