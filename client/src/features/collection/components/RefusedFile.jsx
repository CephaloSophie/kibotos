import { AlertTriangle, FileJson } from 'lucide-react';
import { Button } from '../../../shared/ui/Button.jsx';
import { collectionApi } from '../collectionApi.js';

/** Un fichier non conforme est refusé en entier : chaque problème, et le modèle attendu. */
export function RefusedFile({ problems }) {
  return (
    <div className="mt-4 rounded-2xl border border-rose-500/40 bg-rose-500/[0.07] px-4 py-3">
      <p className="flex items-center gap-2 text-[0.86rem] font-semibold text-rose">
        <AlertTriangle className="size-4" /> Fichier refusé — la collection n'a pas été touchée
      </p>
      <ul className="mt-2 space-y-1 text-[0.8rem] text-muted">
        {problems.slice(0, 12).map((d, i) => <li key={i}>• {d}</li>)}
        {problems.length > 12 && <li className="text-faint">… et {problems.length - 12} autre(s).</li>}
      </ul>
      <Button
        as="a" href={collectionApi.templateUrl()} download
        variant="ghost" size="sm" className="mt-2"
      >
        <FileJson className="size-4" /> Télécharger le modèle attendu
      </Button>
    </div>
  );
}
