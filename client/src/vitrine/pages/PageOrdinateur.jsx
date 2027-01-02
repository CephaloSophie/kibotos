import { CAPTURES } from '../captures/index.js';
import { typo } from '../textes/typo.js';
import { Boucle } from './elements/Boucle.jsx';
import { Ecran } from './elements/Ecran.jsx';
import { Fiche } from './elements/Fiche.jsx';
import { Image } from './elements/Image.jsx';
import { Page } from './elements/Page.jsx';
import { Poche } from './elements/Poche.jsx';

/** Le classeur du web en plein écran, et l'étagère où l'on range les autres. */
export function PageOrdinateur({ t, langue, pleinEcran }) {
  return (
    <Page id="ordinateur" section={3}>
      <Poche l={3} className="poche--objet poche--web">
        <Ecran>
          <Boucle capture={CAPTURES['web-30']} t={t} agrandir={() => pleinEcran({ capture: 'web-30' })} />
        </Ecran>
      </Poche>
      <Fiche titre={t.p7.titre} texte={t.p7.texte} langue={langue} />
      <Poche l={3} className="poche--objet poche--etagere">
        <figure className="photo">
          <Image src={CAPTURES.etagere.image} alt={t.p7.etagere} />
          <figcaption>{typo(t.p7.etagere, langue)}</figcaption>
        </figure>
      </Poche>
    </Page>
  );
}
