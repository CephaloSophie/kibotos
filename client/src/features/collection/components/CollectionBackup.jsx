import { useRef, useState } from 'react';
import { Download, FileJson, Upload } from 'lucide-react';
import { Button } from '../../../shared/ui/Button.jsx';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { collectionApi } from '../collectionApi.js';
import { useCopyMutations } from '../copyMutations.js';
import { CollectionFormatHelp } from './CollectionFormatHelp.jsx';
import { RefusedFile } from './RefusedFile.jsx';

/** Télécharger sa collection, ou la recharger depuis un fichier. */
export function CollectionBackup({ report, onReport }) {
  const toast = useToast();
  const { importCollection } = useCopyMutations();
  const [problems, setProblems] = useState(null);
  const fileRef = useRef(null);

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
      const res = await importCollection.mutateAsync({ payload, mode: replace ? 'replace' : 'merge' });
      onReport(res);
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
        <Button as="a" href={collectionApi.exportUrl()} download variant="secondary">
          <Download className="size-4" /> Télécharger ma collection
        </Button>

        <Button
          variant="outline"
          loading={importCollection.isPending}
          onClick={() => fileRef.current?.click()}
        >
          <Upload className="size-4" /> Recharger depuis un fichier
        </Button>
        <Button as="a" href={collectionApi.templateUrl()} download variant="ghost">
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

      {problems && <RefusedFile problems={problems} />}

      {report?.warnings?.length > 0 && (
        <ul className="mt-3 space-y-1 text-[0.78rem] text-muted">
          {report.warnings.slice(0, 6).map((w, i) => <li key={i}>⚠ {w}</li>)}
        </ul>
      )}

      <CollectionFormatHelp />

      <p className="mt-3 text-[0.78rem] text-faint">
        Une sauvegarde est également écrite toute seule dans le dossier
        <code className="tabular mx-1 rounded bg-[var(--surface-3)] px-1.5 py-0.5">backups/</code>
        à chaque démarrage de l'application (les 40 dernières sont conservées).
        En ligne de commande : <code className="tabular">npm run backup</code>,
        {' '}<code className="tabular">npm run backups</code>,
        {' '}<code className="tabular">npm run restore -- backups/&lt;fichier&gt;.json</code>.
      </p>
    </section>
  );
}
