import { plural } from '../../../shared/format/numbers.js';
import { cx } from '../../../shared/ui/cx.js';
import { useBinderLimits } from '../../binders/binderQueries.js';

/** Classeurs occupés face à la limite du compte : une série faite trois fois en prend trois. */
export function BinderCount() {
  const { data } = useBinderLimits();
  if (!data) return null;
  const full = data.used >= data.max;
  return (
    <p className={cx('mt-1 text-[0.8rem] tabular', full ? 'text-[var(--text-1)] font-medium' : 'text-faint')}>
      {data.used} classeur{plural(data.used)} sur {data.max}
      {full ? ' : limite atteinte, une série de plus demande d\'en libérer un ou d\'en obtenir un autre dans la Boutique.' : ` · encore ${data.remaining} libre${plural(data.remaining)}`}
    </p>
  );
}
