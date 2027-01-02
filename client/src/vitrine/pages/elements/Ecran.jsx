/** L'écran d'ordinateur qui porte une capture. */
export function Ecran({ children }) {
  return <span className="appareil"><span className="ecran"><span className="ecran__vue">{children}</span></span></span>;
}
