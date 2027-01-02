import { CAPTURES } from '../captures/index.js';
import { Fiche } from './elements/Fiche.jsx';
import { Image } from './elements/Image.jsx';
import { Page } from './elements/Page.jsx';
import { Poche } from './elements/Poche.jsx';
import { Telephone } from './elements/Telephone.jsx';

/** De deux à cinq cents classeurs : le rayon et le mur. */
export function PageBibliotheque({ t, langue }) {
  const rayon = Object.keys(CAPTURES).find((cle) => cle.startsWith('rayon-'));
  return (
    <Page id="bibliotheque" section={5}>
      {[[rayon, t.p11.rayon], ['mur', t.p11.mur]].map(([cle, nom]) => (
        <Poche key={cle} className="poche--objet poche--etape">
          <p className="etape">{nom}</p>
          <Telephone><Image src={CAPTURES[cle].image} alt={nom} /></Telephone>
        </Poche>
      ))}
      <Fiche titre={t.p11.titre} texte={t.p11.texte} langue={langue} />
    </Page>
  );
}
