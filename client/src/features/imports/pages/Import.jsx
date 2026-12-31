import { useState } from 'react';
import { BookOpen, Boxes, ListPlus } from 'lucide-react';
import { cx } from '../../../shared/ui/cx.js';
import { BinderImport } from '../../binders/components/BinderImport.jsx';
import { BulkCollection } from '../../collection/components/BulkCollection.jsx';
import { ImportHelp } from '../components/ImportHelp.jsx';
import { SeriesImport } from '../components/SeriesImport.jsx';

const TABS = [
  {
    key: 'series', label: 'Ma propre série', icon: Boxes,
    intro: 'Importez votre propre série : elle reste privée, vous seul la voyez. Un fichier JSON décrit la série et ses cartes ; les visuels arrivent dans une archive ZIP ou en base64 dans le JSON.',
  },
  {
    key: 'binders', label: 'Un classeur', icon: BookOpen,
    intro: 'Rechargez un classeur exporté : la série, vos réglages et les cartes que vous y aviez rangées.',
  },
  {
    key: 'collection', label: 'Mes cartes possédées', icon: ListPlus,
    intro: 'Chargez d\u2019un coup les cartes que vous possédez déjà, et gardez une sauvegarde de votre collection.',
  },
];

/** Importer une série privée, un classeur ou des cartes possédées, et sauvegarder sa collection. */
export function Import() {
  const [tab, setTab] = useState('series');

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">Importer et sauvegarder</h1>
        <p className="mt-1 text-[0.86rem] text-muted">{TABS.find((t) => t.key === tab).intro}</p>
      </header>

      <div className="flex flex-wrap gap-1.5">
        {TABS.map(({ key, label, icon: Icon }) => (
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

      {/* Gardé monté : passer d'un onglet à l'autre ne perd ni fichier choisi ni JSON collé. */}
      <div className={cx('grid gap-5 lg:grid-cols-[1fr_22rem]', tab !== 'series' && 'hidden')}>
        <SeriesImport />
        <ImportHelp />
      </div>
    </div>
  );
}
