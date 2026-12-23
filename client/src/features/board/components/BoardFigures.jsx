import { Copy, Layers, Sparkles } from 'lucide-react';
import { count, money, moneyShort } from '../../../shared/format/numbers.js';
import { cx } from '../../../shared/ui/cx.js';
import { Figure } from './Figure.jsx';

/** Les quatre totaux : cartes différentes, exemplaires, doublons, valeur. */
export function BoardFigures({ counts, value, hasCatalog, hidden }) {
  return (
    <section className={cx('grid grid-cols-2 gap-3 xl:grid-cols-4', hidden && 'hidden')}>
      <Figure label="Cartes différentes" value={count(counts.owned)}
        hint={hasCatalog ? `sur ${count(counts.catalog)} au catalogue` : 'dans ce périmètre'} icon={Layers} />
      <Figure label="Exemplaires au total" value={count(counts.copies)}
        hint="doublons compris" icon={Copy} />
      <Figure label="Cartes en double" value={count(counts.duplicatedCards)}
        hint={`${count(counts.extraCopies)} exemplaires en trop`} icon={Copy} tone="amber" />
      <Figure label="Valeur possédée" value={moneyShort(value.ownedEur)}
        hint={value.catalogEur ? `catalogue ${moneyShort(value.catalogEur)}` : `moyenne ${money(value.averageEur)}`}
        icon={Sparkles} tone="volt" />
    </section>
  );
}
