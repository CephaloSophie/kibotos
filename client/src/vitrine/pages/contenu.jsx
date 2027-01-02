import { Couverture } from './Couverture.jsx';
import { Dos } from './Dos.jsx';
import { PageBibliotheque } from './PageBibliotheque.jsx';
import { PageBienvenue } from './PageBienvenue.jsx';
import { PageBourse } from './PageBourse.jsx';
import { PageCommencer } from './PageCommencer.jsx';
import { PageComplete } from './PageComplete.jsx';
import { PageDemonstration } from './PageDemonstration.jsx';
import { PageEntrer } from './PageEntrer.jsx';
import { PageLecteur } from './PageLecteur.jsx';
import { PageManquantes } from './PageManquantes.jsx';
import { PageOrdinateur } from './PageOrdinateur.jsx';
import { PagePleinEcran } from './PagePleinEcran.jsx';
import { PageSeries } from './PageSeries.jsx';
import { PageThemes } from './PageThemes.jsx';
import { PageVotreClasseur } from './PageVotreClasseur.jsx';

/** Ce qui est imprimé, ou rangé, sur chaque page du classeur. */
export function contenuDesPages({
  t, langue, session, config, demande, focusEntrer, version, demo, choisirTheme, suivant, allerA, sortir, pleinEcran, onSession,
}) {
  const commun = { t, langue };
  return {
    couverture: <Couverture t={t} version={version} />,
    p0: <PageEntrer t={t} session={session} config={config} {...demande} focus={focusEntrer} version={version} onSession={onSession} />,
    p1: <PageBienvenue {...commun} suivant={suivant} sortir={sortir} />,
    p2: <PageManquantes t={t} sortir={sortir} />,
    p3: <PageComplete t={t} sortir={sortir} />,
    p4: <PageThemes {...commun} theme={demo.theme} choisirTheme={choisirTheme} />,
    p5: <PageDemonstration {...commun} theme={demo.theme} serie={demo.serie} choisirSerie={demo.choisirSerie} pleinEcran={pleinEcran} />,
    p6: <PagePleinEcran {...commun} pleinEcran={pleinEcran} />,
    p7: <PageOrdinateur {...commun} pleinEcran={pleinEcran} />,
    p8: <PageLecteur {...commun} />,
    p9: <PageBourse {...commun} />,
    p10: <PageVotreClasseur {...commun} />,
    p11: <PageBibliotheque {...commun} />,
    p12: <PageSeries {...commun} />,
    p13: <PageCommencer {...commun} session={session} allerA={allerA} />,
    dos: <Dos {...commun} />,
  };
}
