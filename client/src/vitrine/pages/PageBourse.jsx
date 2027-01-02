import { CAPTURES } from '../captures/index.js';
import { Fiche } from './elements/Fiche.jsx';
import { Image } from './elements/Image.jsx';
import { Page } from './elements/Page.jsx';
import { Poche } from './elements/Poche.jsx';
import { Telephone } from './elements/Telephone.jsx';

/** En bourse : vérifier une carte sans l'ajouter, et le carnet d'échange. */
export function PageBourse({ t, langue }) {
  return (
    <Page id="bourse" section={4}>
      <Fiche titre={t.p9.titre} texte={t.p9.texte} langue={langue} />
      {[['verifier', t.p9.verifier], ['carnet', t.p9.carnet]].map(([cle, nom]) => (
        <Poche key={cle} className="poche--objet poche--etape">
          <p className="etape">{nom}</p>
          <Telephone><Image src={CAPTURES[cle].image} alt={nom} /></Telephone>
        </Poche>
      ))}
    </Page>
  );
}
