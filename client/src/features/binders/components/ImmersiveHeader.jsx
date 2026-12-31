import { ChevronRight, Minimize2 } from 'lucide-react';
import { Button } from '../../../shared/ui/Button.jsx';
import { levelName } from '../../series/domain/levels.js';

/**
 * En plein écran, le reste de l'application disparaît : on redit ici de quelle
 * série, de quel objectif et de quelle fois il s'agit.
 */
export function ImmersiveHeader({ name, pageLabel, goal, level, onSeek, onLeave }) {
  return (
    <div className="flex shrink-0 items-center gap-2 px-1">
      <div className="min-w-0 flex-1">
        <h2 className="truncate font-display text-[0.98rem] font-semibold sm:text-lg">{name}</h2>
        <p className="tabular truncate text-[0.74rem] text-muted">
          {[pageLabel, goal?.name, level > 1 ? levelName(level) : null].filter(Boolean).join(' · ')}
        </p>
      </div>

      {/* Sauter au prochain trou reste utile même sans les réglages. */}
      <Button variant="ghost" size="sm" onClick={() => onSeek('missing', 'next')}
        title="Page suivante qui contient une carte manquante">
        <span className="hidden sm:inline">Manquante</span>
        <ChevronRight className="size-3.5" />
      </Button>
      <Button variant="secondary" size="sm" onClick={onLeave} title="Quitter le plein écran">
        <Minimize2 className="size-4" />
        <span className="hidden sm:inline">Quitter</span>
      </Button>
    </div>
  );
}
