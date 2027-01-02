import { Link, useLocation } from 'react-router-dom';
import { rubriqueDe, sous } from './navigation.js';

/** Lien de rubrique : allumé sur sa page et sur les pages qui lui sont rattachées (`also`). */
export function RubriqueLink({ to, also, className, children, ...rest }) {
  const pathname = rubriqueDe(useLocation().pathname);
  const actif = to === '/' ? pathname === '/' : [to, ...(also ?? [])].some((p) => sous(pathname, p));
  return (
    <Link
      to={to}
      aria-current={actif ? 'page' : undefined}
      className={typeof className === 'function' ? className({ isActive: actif }) : className}
      {...rest}
    >
      {children}
    </Link>
  );
}
