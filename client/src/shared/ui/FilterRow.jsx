import { cx } from './cx.js';

/**
 * Filtres et tris à côté d'une recherche : à la suite sur grand écran ; sur
 * téléphone, une seule ligne qui défile, pour que la page commence plus haut.
 */
export function FilterRow({ className, children }) {
  return (
    <div className={cx('hide-scrollbar flex items-center gap-2 max-sm:-mx-4 max-sm:basis-[calc(100%+2rem)] max-sm:overflow-x-auto max-sm:px-4 max-sm:[&>*]:shrink-0 sm:contents', className)}>
      {children}
    </div>
  );
}
