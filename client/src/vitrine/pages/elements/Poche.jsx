/** Une pochette, d'une case ou de plusieurs : `l` colonnes, `h` rangées. */
export function Poche({ l = 1, h = 1, className = '', children, ...props }) {
  return (
    <div className={`poche ${className}`} style={{ '--l': l, '--h': h }} {...props}>
      {children}
    </div>
  );
}
