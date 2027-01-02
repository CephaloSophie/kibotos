import { useState } from 'react';
import { ChevronLeft, ChevronRight, Columns2, Hand, Maximize2, NotebookTabs, RotateCwSquare, Search, SlidersHorizontal, Square } from 'lucide-react';
import { count } from '../../../shared/format/numbers.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { Input } from '../../../shared/ui/Input.jsx';
import { cx } from '../../../shared/ui/cx.js';
import { levelName } from '../../series/domain/levels.js';

/** Un bouton d'icône de la barre : son nom est lu, et s'affiche au survol. */
const Tool = ({ icon: Icon, label, title = label, ...props }) => (
  <Button variant="secondary" size="icon" title={title} aria-label={label} {...props}><Icon className="size-4" /></Button>
);

/** Une recherche ou un numéro : la page de la carte s'ouvre. */
function FindCard({ search, onSearch, onFind }) {
  const submit = (e) => {
    e.preventDefault();
    if (search.trim()) onFind(search.trim());
  };
  return (
    <form onSubmit={submit} className="relative w-full max-w-64">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-3)]" />
      <Input
        value={search} onChange={(e) => onSearch(e.target.value)} className="h-9 pl-9 text-sm"
        placeholder="Trouver une carte" aria-label="Aller à la page d'une carte, par son numéro ou son nom"
      />
    </form>
  );
}

/** Où l'on est, et la page d'à côté qui a encore un trou. */
function Landmarks({ name, pageLabel, pages, goal, level }) {
  return (
    <div className="min-w-0 flex-1">
      <p className="truncate font-display text-[1.02rem] font-semibold leading-tight">{name}</p>
      <p className="tabular truncate text-[0.78rem] text-muted">
        {pageLabel} sur {count(pages)}
        {goal && <span className="text-accent"> · {goal.name}</span>}
        {level > 1 && <span className="text-accent"> · {levelName(level)}</span>}
      </p>
    </div>
  );
}

/**
 * Une seule ligne au-dessus du classeur, pour que ses pages tiennent à l'écran :
 * où l'on est, et ce qui sert sans cesse. Les réglages s'ouvrent dans une feuille.
 */
export function BinderToolbar({
  wide, hidden, settings, name, pageLabel, goal, level, onSeek, onSettings, onBinder, onArrange, arranging, onFullscreen, onRotate,
}) {
  // Gardé ici : effacer la recherche ne doit pas effacer la carte trouvée.
  const [search, setSearch] = useState('');
  const { layout, onChange, canDouble } = settings;

  return (
    <div className={cx('flex flex-wrap items-center gap-2', hidden && 'hidden')}>
      <Landmarks name={name} pageLabel={pageLabel} pages={settings.pages} goal={wide ? goal : null} level={level} />
      {wide && (
        <>
          <FindCard search={search} onSearch={setSearch} onFind={settings.onFind} />
          <div className="flex items-center rounded-xl border border-[var(--line)] bg-[var(--surface-2)]" role="group" aria-label="Pages où il manque une carte">
            <Button variant="ghost" size="icon" onClick={() => onSeek('missing', 'prev')} aria-label="Page précédente où il manque une carte" title="Page précédente où il manque une carte"><ChevronLeft className="size-4" /></Button>
            <span className="text-[0.8rem] font-medium text-[var(--text-2)]">Manquante</span>
            <Button variant="ghost" size="icon" onClick={() => onSeek('missing', 'next')} aria-label="Page suivante où il manque une carte" title="Page suivante où il manque une carte"><ChevronRight className="size-4" /></Button>
          </div>
          {canDouble && (
            layout.spread === 2
              ? <Tool icon={Square} label="Une seule page" onClick={() => onChange({ spread: 1 })} />
              : <Tool icon={Columns2} label="Deux pages côte à côte" onClick={() => onChange({ spread: 2 })} />
          )}
          <Button variant="secondary" size="sm" onClick={onBinder} title="Feuilles, couleur des pages, tirages, place : comme le vrai">
            <NotebookTabs className="size-4" /> Mon classeur
          </Button>
          <Button variant={arranging ? 'primary' : 'secondary'} size="sm" onClick={onArrange} aria-pressed={arranging} title="Déplacer les cartes à la main">
            <Hand className="size-4" /> Ranger
          </Button>
        </>
      )}
      <Tool icon={SlidersHorizontal} label="Réglages du classeur" aria-haspopup="dialog" onClick={onSettings} />
      {onRotate && <Tool icon={RotateCwSquare} label="Deux pages, téléphone couché" title="Ouvrir le classeur sur deux pages" onClick={onRotate} />}
      <Tool icon={Maximize2} label="Plein écran" title="Afficher le classeur en plein écran" onClick={onFullscreen} />
    </div>
  );
}
