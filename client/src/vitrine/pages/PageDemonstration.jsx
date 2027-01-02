import { Smartphone } from 'lucide-react';
import { CAPTURES } from '../captures/index.js';
import { typo } from '../textes/typo.js';
import { Boucle } from './elements/Boucle.jsx';
import { Page } from './elements/Page.jsx';
import { Telephone } from './elements/Telephone.jsx';

const SERIES = ['delta', '30'];

/** Le classeur tel que l'application le montre, dans le thème choisi en face : on tourne les pages pour de vrai. */
export function PageDemonstration({ t, langue, theme, serie, choisirSerie, pleinEcran }) {
  return (
    <Page id="demonstration" section={2}>
      <div className="demo">
        <Telephone className="demo__telephone">
          <Boucle capture={CAPTURES[`theme-${theme}-${serie}`]} t={t} />
        </Telephone>
        <div className="demo__cote">
          <h2 className="demo__theme">{t.p4.noms[theme]}<small>{t.p4.themes[theme]}</small></h2>
          <div className="choix" role="group" aria-label={t.p5.serie}>
            {SERIES.map((s) => (
              <button key={s} type="button" className={serie === s ? 'est-choisi' : undefined} aria-pressed={serie === s} onClick={() => choisirSerie(s)}>
                {t.series[s]}
              </button>
            ))}
          </div>
          <button type="button" className="bouton bouton--encre demo__coucher" onClick={() => pleinEcran({ theme })}>
            <Smartphone aria-hidden="true" /> {t.p5.coucher}
          </button>
          <p className="demo__legende">{typo(t.p5.legende, langue)}</p>
        </div>
      </div>
    </Page>
  );
}
