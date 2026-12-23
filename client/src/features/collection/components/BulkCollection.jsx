import { useState } from 'react';
import { BulkEntry } from './BulkEntry.jsx';
import { CollectionBackup } from './CollectionBackup.jsx';

/**
 * Saisie en masse de cartes déjà possédées, et sauvegarde / rechargement de la
 * collection. Pensé pour remplir vite après une remise à zéro.
 */
export function BulkCollection() {
  const [report, setReport] = useState(null);
  return (
    <div className="space-y-5">
      <BulkEntry report={report} onReport={setReport} />
      <CollectionBackup report={report} onReport={setReport} />
    </div>
  );
}
