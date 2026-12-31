import { ChevronLeft, ChevronRight } from 'lucide-react';
import { count } from '../../../shared/format/numbers.js';
import { Button } from '../../../shared/ui/Button.jsx';

/** Sur petit écran il n'y a pas de reliure : on feuillette avec cette barre, aux cibles larges. */
export function PagerBar({ pageLabel, pages, nav, onPrevious, onNext }) {
  return (
    <div className="flex shrink-0 items-center justify-center gap-2 lg:hidden">
      <Button variant="secondary" onClick={onPrevious} disabled={!nav?.prev} aria-label="Page précédente" className="min-w-14">
        <ChevronLeft className="size-5" />
      </Button>
      <span className="tabular min-w-28 text-center text-[0.84rem] font-semibold">
        {pageLabel}
        <span className="block text-[0.72rem] font-normal text-muted">sur {count(pages)}</span>
      </span>
      <Button variant="secondary" onClick={onNext} disabled={!nav?.next} aria-label="Page suivante" className="min-w-14">
        <ChevronRight className="size-5" />
      </Button>
    </div>
  );
}
