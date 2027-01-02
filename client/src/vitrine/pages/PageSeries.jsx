import { CAPTURES } from '../captures/index.js';
import { typo } from '../textes/typo.js';
import { Ecran } from './elements/Ecran.jsx';
import { Fiche } from './elements/Fiche.jsx';
import { Image } from './elements/Image.jsx';
import { Page } from './elements/Page.jsx';
import { Poche } from './elements/Poche.jsx';

/* Les objectifs des deux séries, tels que le back-office les définit. */
const OBJECTIFS = { delta: [103, 228, 234], 30: [128, 158, 191] };

/** Finir une série : son objectif, et le tableau de bord qui dit ce qu'il reste. */
export function PageSeries({ t, langue }) {
  const p = t.p12;
  return (
    <Page id="series" section={6}>
      <Fiche titre={p.titre} texte={p.texte} langue={langue} />
      <Poche l={3} className="poche--papier">
        <div className="objectifs">
          {['delta', '30'].map((serie) => (
            <table key={serie}>
              <caption>{t.series[serie]}</caption>
              <tbody>
                {p.objectifs.map((nom, k) => (
                  <tr key={nom}>
                    <th scope="row">{nom}</th>
                    <td>{OBJECTIFS[serie][k]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
      </Poche>
      <Poche l={3} className="poche--objet poche--web">
        <Ecran><Image src={CAPTURES.tableau.image} alt={p.tableau} /></Ecran>
      </Poche>
      <p className="page__mention">{typo(p.mention, langue)}</p>
    </Page>
  );
}
