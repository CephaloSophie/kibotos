import { useMemo } from 'react';
import { Visibilite } from './visibilite.js';

/** Un côté d'un feuillet. Celui qu'on ne voit pas ne reçoit ni le clavier ni la lecture d'écran. */
export function Face({ cote, face, visible, proche }) {
  const presence = useMemo(() => ({ visible, proche }), [visible, proche]);
  return (
    <div
      className={`face face--${cote}${face?.carton ? ' face--carton' : ''}`}
      aria-hidden={!visible}
      {...(visible ? {} : { inert: '' })}
    >
      <Visibilite.Provider value={presence}>
        <div className="face__page">{face?.contenu}</div>
      </Visibilite.Provider>
      {/* Le film plastique : son reflet glisse quand la feuille se lève. */}
      <span className="face__film" aria-hidden="true" />
      <span className="face__ombre" aria-hidden="true" />
    </div>
  );
}
