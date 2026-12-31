import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PAGES } from '../demonstration/cartes.js';
import { EffetDePage } from './EffetDePage.jsx';
import { Planche } from './Planche.jsx';
import { THEMES_SIM } from './themes.js';
import { useTourDePage } from './useTourDePage.js';

/**
 * Le classeur des sept thèmes mobiles, en miniature : même fond, même cadre,
 * mêmes pochettes et même façon de tourner la page que dans l'application
 * (mobile/app/www/themes/<id>/), sans un mot ni une image de carte — les cartes
 * sont des flous de couleurs, les pochettes vides laissent voir au travers.
 */
export function Simulateur({ theme, actif, reduit, pause, textes, onTour }) {
  const { page, tour, tourner } = useTourDePage({ theme, actif, reduit, pause, onTour });
  const geste = useRef(null);

  function appui(e) { geste.current = { x: e.clientX, y: e.clientY }; }
  function relache(e) {
    const g = geste.current;
    geste.current = null;
    if (!g) return;
    const dx = e.clientX - g.x;
    if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(e.clientY - g.y)) tourner(dx < 0 ? 1 : -1);
  }

  const info = THEMES_SIM.find((t) => t.id === theme) ?? THEMES_SIM[0];

  return (
    <figure className={`sim sim--${theme}${actif ? '' : ' sim--arret'}`} data-sans-geste="">
      <div className="sim__appareil">
        <div className="sim__ecran" onPointerDown={appui} onPointerUp={relache} onPointerCancel={() => { geste.current = null; }}>
          <span className="sim__decor" aria-hidden="true" />
          <span className="sim__haut" aria-hidden="true">
            {Array.from({ length: PAGES }, (_, k) => <i key={k} className={k + 1 === page ? 'est-courante' : undefined} />)}
          </span>
          <div className={`sim__classeur${tour ? ' est-en-tour' : ''}`} data-sens={tour?.sens > 0 ? 'avant' : 'arriere'} aria-hidden="true">
            {tour && <Planche key={`a${tour.cle}`} page={tour.ancienne} classe="sim__planche--ancienne" />}
            <Planche key={`n${page}`} page={page} classe="sim__planche--nouvelle" />
            {tour && (
              <span key={`e${tour.cle}`} className="sim__effet">
                <EffetDePage theme={theme} />
              </span>
            )}
          </div>
          <div className="sim__bas">
            <button type="button" className="sim__fleche" onClick={() => tourner(-1)} aria-label={textes.precedente}>
              <ChevronLeft aria-hidden="true" />
            </button>
            <span className="sim__repere" aria-hidden="true">
              {Array.from({ length: PAGES }, (_, k) => <i key={k} className={k + 1 === page ? 'est-courante' : undefined} />)}
            </span>
            <button type="button" className="sim__fleche" onClick={() => tourner(1)} aria-label={textes.suivante}>
              <ChevronRight aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
      <figcaption className="sr">
        {`${textes.simulation} ${info.matiere} — ${page} / ${PAGES}`}
      </figcaption>
    </figure>
  );
}
