import { CAPTURES } from '../captures/index.js';
import { Boucle } from './elements/Boucle.jsx';
import { Fiche } from './elements/Fiche.jsx';
import { Page } from './elements/Page.jsx';
import { Poche } from './elements/Poche.jsx';
import { Telephone } from './elements/Telephone.jsx';

const MONTRES = [['mer', 'delta'], ['feu', '30']];

/** Le téléphone couché : deux pages, en plein écran. */
export function PagePleinEcran({ t, langue, pleinEcran }) {
  return (
    <Page id="plein-ecran" section={3}>
      <Fiche titre={t.p6.titre} texte={t.p6.texte} langue={langue} />
      {MONTRES.map(([theme, serie]) => (
        <Poche key={theme} l={3} className="poche--objet">
          <Telephone couche>
            <Boucle capture={CAPTURES[`livre-${theme}-${serie}`]} t={t} agrandir={() => pleinEcran({ theme })} />
          </Telephone>
        </Poche>
      ))}
    </Page>
  );
}
