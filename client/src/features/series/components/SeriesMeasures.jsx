import { BadgeEuro, CircleSlash, Copy, Layers, Sparkles, SquareStack } from 'lucide-react';
import { count, money, moneyShort, plural } from '../../../shared/format/numbers.js';
import { cx } from '../../../shared/ui/cx.js';
import { Measure } from './Measure.jsx';

/** Mesures de possession, avec le détail de ce que compte chacune, puis la valeur. */
export function SeriesMeasures({ measures, level, hidden }) {
  const { total, owned, missing, copies, singles, duplicatedCopies, duplicatedCards, completion, goal } = measures;
  const again = level > 1;
  const withPrintings = goal && goal.total !== total;

  return (
    <>
      <div className={cx(
        'gap-px overflow-x-auto border-t border-[var(--line)] bg-[var(--line)] hide-scrollbar lg:grid-cols-5 lg:overflow-visible',
        hidden ? 'hidden' : 'flex lg:grid',
      )}>
        <Measure
          icon={SquareStack}
          label={again ? 'Exemplaires à ce niveau' : 'Exemplaires au total'}
          value={count(copies)}
          detail={`${count(singles)} uniques + ${count(duplicatedCopies)} en double`}
          tone="accent"
        />
        <Measure
          icon={Sparkles}
          label={again ? `Garnies pour la ${level}ᵉ fois` : 'Cartes différentes'}
          value={`${count(owned)} / ${count(total)}`}
          detail={withPrintings
            ? `${count(goal.owned)} / ${count(goal.total)} avec les tirages`
            : goal?.name ?? `${Math.round(completion)} % de la série`}
          tone="mint"
        />
        <Measure icon={Layers} label="En un seul exemplaire" value={count(singles)} detail="cartes sans doublon" />
        <Measure
          icon={Copy}
          label="En double ou plus"
          value={count(duplicatedCopies)}
          detail={`exemplaires, sur ${count(duplicatedCards)} carte${plural(duplicatedCards)}`}
          tone="accent"
        />
        <Measure
          icon={CircleSlash}
          label="Manquantes"
          value={count(missing)}
          detail={again ? `pour la ${level}ᵉ fois` : `à trouver sur ${count(goal?.total ?? total)}`}
          tone="rose"
        />
      </div>

      <div className={cx(
        'flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] bg-[var(--surface-2)]/50 px-4 py-2.5 sm:px-6',
        hidden ? 'hidden' : 'flex',
      )}>
        <p className="hidden text-[0.74rem] text-faint sm:block">
          {again
            ? `Niveau ${level} : les cartes que vous détenez au moins ${level} fois.`
            : 'Une carte détenue en 2 exemplaires compte 2 dans « en double ou plus ».'}
        </p>
        <p className="tabular text-[0.78rem]">
          <BadgeEuro className="mr-1 inline size-3.5 text-[var(--text-3)]" />
          <span className="text-muted">Valeur {again ? 'de ce niveau ' : 'possédée '}</span>
          <span className="font-semibold text-aqua">{money(measures.valueEur)}</span>
          <span className="text-faint"> sur {moneyShort(measures.catalogValueEur)} au catalogue</span>
        </p>
      </div>
    </>
  );
}
