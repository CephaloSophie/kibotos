/** Un côté d'un feuillet. Celui qu'on ne voit pas ne reçoit ni le clavier ni la lecture d'écran. */
export function Face({ cote, face, visible }) {
  return (
    <div
      className={`face face--${cote}${face?.sombre ? ' face--sombre' : ''}`}
      aria-hidden={!visible}
      {...(visible ? {} : { inert: '' })}
    >
      <div className="face__page">{face?.contenu}</div>
      <span className="face__ombre" aria-hidden="true" />
    </div>
  );
}
