/** Le téléphone qui porte une capture, debout ou couché. */
export function Telephone({ couche = false, children, className = '' }) {
  return (
    <span className={`appareil ${className}`}>
      <span className={`telephone telephone--${couche ? 'couche' : 'debout'}`}>
        <span className="telephone__ecran">{children}</span>
        <i className="telephone__reflet" aria-hidden="true" />
      </span>
    </span>
  );
}
