import { ChevronLeft, ChevronRight } from 'lucide-react';
import { count } from '../../../shared/format/numbers.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { cx } from '../../../shared/ui/cx.js';
import { levelName } from '../../series/domain/levels.js';

/** Où l'on est dans le classeur, et les sauts vers une page qui a encore un trou. */
export function BinderLandmarks({ pageLabel, pages, pageSize, goal, level, onSeek, hidden }) {
  return (
    <div className={cx('flex flex-wrap items-center justify-between gap-2', hidden && 'hidden')}>
      <p className="tabular text-[0.84rem]">
        <span className="font-semibold">{pageLabel}</span>
        <span className="text-muted"> sur {count(pages)} · {pageSize} pochettes</span>
        {goal && <span className="text-accent"> · {goal.name}</span>}
        {level > 1 && <span className="text-accent"> · {levelName(level)}</span>}
      </p>

      <div className="flex items-center gap-1.5">
        <Button variant="ghost" size="sm" onClick={() => onSeek('missing', 'prev')}
          title="Page précédente qui contient une carte manquante">
          <ChevronLeft className="size-3.5" /> Manquante
        </Button>
        <Button variant="ghost" size="sm" onClick={() => onSeek('missing', 'next')}
          title="Page suivante qui contient une carte manquante">
          Manquante <ChevronRight className="size-3.5" />
        </Button>
        <span className="hidden sm:block">
          <Button variant="ghost" size="sm" onClick={() => onSeek('owned', 'next')}
            title="Page suivante qui contient une carte possédée">
            Possédée <ChevronRight className="size-3.5" />
          </Button>
        </span>
      </div>
    </div>
  );
}
