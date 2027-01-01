import { BookmarkPlus, Check, SquareDashed, Undo2 } from 'lucide-react';
import { Button } from '../../../../shared/ui/Button.jsx';

/** Ce qu'on peut faire de la carte qu'on tient ; sans carte en main, comment commencer. */
export function ArrangeBar({ arrange, arrangement, onDone }) {
  const { held, apply, release } = arrange;
  const startsPage = held && arrangement?.breaks?.includes(held.card.pocketKey);
  return (
    <div className="surface sticky top-2 z-20 flex flex-wrap items-center gap-2 rounded-2xl px-3.5 py-2.5" role="status">
      <p className="min-w-0 flex-1 basis-48 truncate text-[0.84rem]">
        {held
          ? <><span className="tabular font-semibold">{held.card.number}</span> {held.card.name} <span className="text-muted">— touchez sa place</span></>
          : <span className="text-muted">Touchez une carte, puis sa place. Vous pouvez tourner les pages entre les deux.</span>}
      </p>
      {held && (
        <>
          <Button variant="secondary" size="sm" onClick={() => apply({ action: 'blank', pocket: held.pocket })} title="Laisser cette pochette vide : les cartes suivantes se décalent">
            <SquareDashed className="size-4" /> Laisser vide
          </Button>
          <Button variant="secondary" size="sm" onClick={() => apply({ action: 'page', pocket: held.pocket, on: !startsPage })}>
            <BookmarkPlus className="size-4" /> {startsPage ? 'À la suite' : 'Page neuve'}
          </Button>
          <Button variant="ghost" size="sm" onClick={release}><Undo2 className="size-4" /> Reposer</Button>
        </>
      )}
      <Button variant="primary" size="sm" onClick={onDone}><Check className="size-4" /> Terminé</Button>
    </div>
  );
}
