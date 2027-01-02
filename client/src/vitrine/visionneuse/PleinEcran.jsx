import { CAPTURES } from '../captures/index.js';
import { THEMES } from '../classeur/themes.js';
import { Boucle } from '../pages/elements/Boucle.jsx';
import { Telephone } from '../pages/elements/Telephone.jsx';

const couche = (theme) => CAPTURES[`livre-${theme}-${THEMES.find((x) => x.id === theme).couche}`];

/**
 * Le classeur en plein écran, deux pages côte à côte. Sur un téléphone tenu
 * debout, l'image est couchée : on le tourne pour la voir, comme dans
 * l'application.
 */
export function PleinEcran({ objet, t, onChange }) {
  if (objet.capture) {
    return <div className="plein-ecran"><Boucle capture={CAPTURES[objet.capture]} t={t} toujours className="plein-ecran__web" /></div>;
  }
  return (
    <div className="plein-ecran plein-ecran--telephone">
      <Telephone couche><Boucle capture={couche(objet.theme)} t={t} toujours /></Telephone>
      <div className="choix plein-ecran__themes" role="group" aria-label={t.pages.p4}>
        {THEMES.map(({ id }) => (
          <button key={id} type="button" className={objet.theme === id ? 'est-choisi' : undefined} aria-pressed={objet.theme === id} onClick={() => onChange({ theme: id })}>
            {t.p4.noms[id]}
          </button>
        ))}
      </div>
    </div>
  );
}
