import { cx } from '../../../shared/ui/cx.js';
import { shelfBinders } from '../domain/shelf.js';
import { ShelfBinder } from './ShelfBinder.jsx';

/** L'étagère de « Mes séries » : un classeur par série, ou un par fois quand elle est dépliée. */
export function SeriesShelf({ list, expand, starred, loading }) {
  return (
    <div className={cx('grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6', loading && 'opacity-60')}>
      {shelfBinders(list, { expand, starred }).map(({ series, level }) => (
        <ShelfBinder key={`${series._id}-${level ?? 'serie'}`} series={series} level={level} />
      ))}
    </div>
  );
}
