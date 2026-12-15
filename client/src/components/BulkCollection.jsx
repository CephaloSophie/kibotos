import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle, CheckCircle2, Download, FileJson, ListPlus, Upload,
} from 'lucide-react';
import { api, count } from '../api.js';
import { useCollectionMutations, useSeriesList } from '../hooks.js';
import { Badge, Button, Field, Select, Textarea, cx, useToast } from './ui.jsx';

const FORMAT_DOC = `{
  "format": "pokedex-collection/1",
  "favorites": [{ "name": "Pépites", "emoji": "✨", "color": "#f5b301" }],
  "series":   [{ "setNumber": "103", "tracked": true }],
  "cards": [
    { "ref": "001/103", "quantity": 2,
      "acquiredAt": ["2026-01-15", "2026-03-02"],
      "tags": ["échange"], "favorites": ["Pépites"] },
    { "ref": "051/103", "quantity": 1 }
  ]
}`;

const EXAMPLE = `1 x5
005 x8
7 x3
011 x9
20
21
25`;

/**
 * Saisie en masse de cartes déjà possédées, et sauvegarde / rechargement de la
 * collection. Pensé pour remplir vite après une remise à zéro : une référence
 * par ligne, la quantité en option.
 */
export function BulkCollection() {
  const toast = useToast();
  const m = useCollectionMutations();
  const { data: seriesData } = useSeriesList({ limit: 200, sort: 'name', dir: 'asc' });
  const series = seriesData?.data ?? [];

  const [text, setText] = useState('');
  const [setNumber, setSetNumber] = useState('');
  const [mode, setMode] = useState('merge');
  const [report, setReport] = useState(null);
  const [problems, setProblems] = useState(null);
  const fileRef = useRef(null);

  const lines = useMemo(
    () => text.split(/[\n,;]+/).map((l) => l.trim()).filter(Boolean),
    [text],
  );
  const copies = useMemo(() => lines.reduce((sum, l) => {
    const m2 = l.match(/[x×*]\s*(\d{1,3})\s*$|\s(\d{1,3})\s*$/i);
    return sum + Math.max(1, Number(m2?.[1] ?? m2?.[2] ?? 1) || 1);
  }, 0), [lines]);

  const submit = async () => {
    if (!lines.length) return;
    try {
      const res = await m.bulkAdd.mutateAsync({ text, setNumber: setNumber || undefined, mode });
      setReport(res);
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

  const loadFile = async (file) => {
    if (!file) return;
    setProblems(null);
    try {
      let payload;
      try {
        payload = JSON.parse(await file.text());
      } catch {
        throw new Error('Ce fichier n\u2019est pas du JSON valide.');
      }
      const replace = window.confirm(
        'Remplacer la collection actuelle par le contenu du fichier ?\n\n'
        + 'OK = remplacer (la collection actuelle est effacée)\n'
        + 'Annuler = fusionner (les quantités s\'ajoutent)',
      );
      const res = await m.importCollection.mutateAsync({ payload, mode: replace ? 'replace' : 'merge' });
      setReport(res);
      toast.success(`${res.added} carte(s), ${res.copies} exemplaire(s) rechargés`);
    } catch (err) {
      // Le serveur refuse le fichier en entier : on montre chaque problème.
      setProblems(err.body?.details ?? [err.message]);
      toast.error('Fichier refusé — voir le détail');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-5">
      {/* ------------------------------------------------- saisie rapide */}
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
                <span className="text-muted"> référence{lines.length > 1 ? 's' : ''} · </span>
                <span className="font-semibold">{count(copies)}</span>
                <span className="text-muted"> exemplaire{copies > 1 ? 's' : ''}</span>
              </p>
            </div>

            <Button
              variant="primary" className="w-full" size="lg"
              disabled={!lines.length}
              loading={m.bulkAdd.isPending}
              onClick={submit}
            >
              <ListPlus className="size-4" /> Ajouter à ma collection
            </Button>
          </div>
        </div>

        {report && (
          <div className={cx(
            'mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border px-4 py-3 text-[0.84rem]',
            report.unknown?.length
              ? 'border-volt-400/40 bg-volt-400/[0.07]'
              : 'border-mint-500/40 bg-mint-500/[0.07]',
          )}>
            {report.unknown?.length
              ? <AlertTriangle className="size-4 shrink-0 text-accent" />
              : <CheckCircle2 className="size-4 shrink-0 text-mint" />}
            <span className="tabular">
              <strong>{count(report.added)}</strong> carte(s), <strong>{count(report.copies)}</strong> exemplaire(s)
              {report.mode === 'replace' ? ' rechargés' : ' enregistrés'}
            </span>
            {report.unknown?.length > 0 && (
              <span className="text-muted">
                Introuvables : {report.unknown.slice(0, 12).join(', ')}
                {report.unknown.length > 12 && ` … (+${report.unknown.length - 12})`}
              </span>
            )}
            <Badge tone="neutral">annulable depuis l'historique</Badge>
          </div>
        )}
      </section>

      {/* -------------------------------------- sauvegarde / restauration */}
      <section className="surface rounded-3xl p-5 sm:p-6">
        <header className="mb-4 flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-aqua-400/15 text-aqua">
            <FileJson className="size-5" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold">Sauvegarder ou recharger ma collection</h2>
            <p className="text-[0.84rem] text-muted">
              Un fichier JSON qui contient vos exemplaires, leurs dates, vos
              étiquettes, vos listes de favoris et les séries suivies.
            </p>
          </div>
        </header>

        <div className="flex flex-wrap gap-2">
          <Button as="a" href={api.collection.exportUrl()} download variant="secondary">
            <Download className="size-4" /> Télécharger ma collection
          </Button>

          <Button
            variant="outline"
            loading={m.importCollection.isPending}
            onClick={() => fileRef.current?.click()}
          >
            <Upload className="size-4" /> Recharger depuis un fichier
          </Button>
          <Button as="a" href={api.collection.templateUrl()} download variant="ghost">
            <FileJson className="size-4" /> Modèle de fichier
          </Button>

          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => loadFile(e.target.files?.[0])}
          />
        </div>

        {problems && (
          <div className="mt-4 rounded-2xl border border-rose-500/40 bg-rose-500/[0.07] px-4 py-3">
            <p className="flex items-center gap-2 text-[0.86rem] font-semibold text-rose">
              <AlertTriangle className="size-4" /> Fichier refusé — la collection n'a pas été touchée
            </p>
            <ul className="mt-2 space-y-1 text-[0.8rem] text-muted">
              {problems.slice(0, 12).map((d, i) => <li key={i}>• {d}</li>)}
              {problems.length > 12 && <li className="text-faint">… et {problems.length - 12} autre(s).</li>}
            </ul>
            <Button
              as="a" href={api.collection.templateUrl()} download
              variant="ghost" size="sm" className="mt-2"
            >
              <FileJson className="size-4" /> Télécharger le modèle attendu
            </Button>
          </div>
        )}

        {report?.warnings?.length > 0 && (
          <ul className="mt-3 space-y-1 text-[0.78rem] text-muted">
            {report.warnings.slice(0, 6).map((w, i) => <li key={i}>⚠ {w}</li>)}
          </ul>
        )}

        <details className="mt-4 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)]/50 p-3.5">
          <summary className="cursor-pointer text-[0.84rem] font-medium">
            Format exigé pour un fichier de cartes possédées
          </summary>
          <p className="mt-2 text-[0.8rem] text-muted">
            Le fichier doit se déclarer avec <code className="tabular">"format"</code> :
            sans cette ligne il est refusé, pour qu'un export de série ne puisse pas
            écraser votre collection par erreur. Tout le reste est facultatif.
          </p>
          <pre className="tabular mt-2 overflow-x-auto rounded-xl bg-[var(--surface-3)] p-3 text-[0.72rem] leading-relaxed">
{FORMAT_DOC}
          </pre>
          <ul className="mt-2 space-y-1 text-[0.78rem] text-muted">
            <li>• <strong>ref</strong> — « 001/103 », ou <strong>number</strong> + <strong>setNumber</strong>.</li>
            <li>• <strong>quantity</strong> — entier de 1 à 999 ; absent vaut 1.</li>
            <li>• <strong>acquiredAt</strong> — une date par exemplaire, « 2026-12-13 » ou ISO complet.</li>
            <li>• <strong>tags</strong>, <strong>favorites</strong>, <strong>note</strong> — facultatifs ; les listes de favoris citées sont créées si elles manquent.</li>
            <li>• Une référence répétée voit ses quantités additionnées, et un fichier non conforme est refusé en entier.</li>
          </ul>
        </details>

        <p className="mt-3 text-[0.78rem] text-faint">
          Une sauvegarde est également écrite toute seule dans le dossier
          <code className="tabular mx-1 rounded bg-[var(--surface-3)] px-1.5 py-0.5">backups/</code>
          à chaque démarrage de l'application (les 40 dernières sont conservées).
          En ligne de commande : <code className="tabular">npm run backup</code>,
          {' '}<code className="tabular">npm run backups</code>,
          {' '}<code className="tabular">npm run restore -- backups/&lt;fichier&gt;.json</code>.
        </p>
      </section>
    </div>
  );
}
