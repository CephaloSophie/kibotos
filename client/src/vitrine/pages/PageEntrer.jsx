import { Entrer } from '../entree/Entrer.jsx';

export function PageEntrer({ t, ...props }) {
  return (
    <div className="carton">
      <Entrer t={t.entrer} {...props} />
      <p className="carton__version">{t.entrer.version(props.version)}</p>
    </div>
  );
}
