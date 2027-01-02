import { CAPTURES } from '../captures/index.js';
import { Fiche } from './elements/Fiche.jsx';
import { Image } from './elements/Image.jsx';
import { Page } from './elements/Page.jsx';
import { Poche } from './elements/Poche.jsx';
import { Telephone } from './elements/Telephone.jsx';

const ETAPES = ['lecteur-vise', 'lecteur-rideau', 'lecteur-trouvee'];

/** Le lecteur de cartes en trois gestes. */
export function PageLecteur({ t, langue }) {
  return (
    <Page id="lecteur" section={4}>
      <Fiche titre={t.p8.titre} texte={t.p8.texte} langue={langue} />
      {ETAPES.map((cle, k) => (
        <Poche key={cle} className="poche--objet poche--etape">
          <p className="etape"><b>{k + 1}</b>{t.p8.etapes[k]}</p>
          <Telephone><Image src={CAPTURES[cle].image} alt={t.p8.etapes[k]} /></Telephone>
        </Poche>
      ))}
    </Page>
  );
}
