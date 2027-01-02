import { Entrer } from '../entree/Entrer.jsx';

/** La page 0, l'intérieur noir mat de la couverture : se connecter, ou créer un compte. */
export function PageEntrer({ t, version, ...props }) {
  return (
    <div className="carton">
      <Entrer t={t.entrer} {...props} />
      <p className="carton__version">{t.entrer.version(version)}</p>
    </div>
  );
}
