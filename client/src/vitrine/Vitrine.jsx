import { useCallback, useRef, useState } from 'react';
import { VERSION } from '../app/version.js';
import { BarreHaut } from './barre/BarreHaut.jsx';
import { OngletsSimples } from './barre/OngletsSimples.jsx';
import { Pied } from './barre/Pied.jsx';
import { construireFeuillets, entreesDuMenu } from './classeur/feuillets.js';
import { dernierEtat, etatDe, pagesVues, sectionDe } from './classeur/ordre.js';
import { useClavier } from './hooks/useClavier.js';
import { useFenetre } from './hooks/useFenetre.js';
import { useLangue } from './hooks/useLangue.js';
import { useMolette } from './hooks/useMolette.js';
import { useNavigation } from './hooks/useNavigation.js';
import { useSession } from './hooks/useSession.js';
import { useThemeDemonstration } from './hooks/useThemeDemonstration.js';
import { Livre } from './livre/Livre.jsx';
import { Couverture } from './pages/Couverture.jsx';
import { Dos } from './pages/Dos.jsx';
import { PageBienvenue } from './pages/PageBienvenue.jsx';
import { PageClasseurs } from './pages/PageClasseurs.jsx';
import { PageCollections } from './pages/PageCollections.jsx';
import { PageCommencer } from './pages/PageCommencer.jsx';
import { PageDemonstration } from './pages/PageDemonstration.jsx';
import { PageEchanges } from './pages/PageEchanges.jsx';
import { PageEntrer } from './pages/PageEntrer.jsx';
import { PageLecteur } from './pages/PageLecteur.jsx';
import { PagePartout } from './pages/PagePartout.jsx';
import { PagePlusieursFois } from './pages/PagePlusieursFois.jsx';
import { PageTableaux } from './pages/PageTableaux.jsx';
import { PageThemes } from './pages/PageThemes.jsx';

/** La vitrine : Kibôtos présenté comme un classeur qu'on feuillette. */
export function Vitrine() {
  const livre = useRef(null);
  const { langue, setLangue, t } = useLangue();
  const { dims, reduit } = useFenetre();
  const { session, setSession, config } = useSession();
  const { mode, telephone } = dims;
  const max = dernierEtat(mode);
  const { etat, vues, enTour, aTourne, annonce, focusEntrer, onDepart, onFin, allerA } = useNavigation({ livre, mode, langue });
  const demo = useThemeDemonstration();
  useMolette(livre);
  useClavier(livre, max);

  const [demande] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return { suite: params.get('suite'), expiree: params.get('expiree') === '1' };
  });

  const aller = useCallback((cible) => livre.current?.aller(cible), []);
  const suivant = useCallback(() => livre.current?.suivant(), []);
  const precedent = useCallback(() => livre.current?.precedent(), []);
  const entrer = useCallback(() => allerA('p0', { focus: true }), [allerA]);
  const choisirTheme = (id, depuisListe) => {
    demo.choisir(id);
    if (depuisListe && mode === 'simple') allerA('p5');
  };

  // Une démonstration ne tourne que sur une page posée et vue.
  const vue = (id) => !enTour && vues.includes(id);
  const commun = { t, langue };
  const contenu = {
    couverture: <Couverture t={t} version={VERSION} />,
    p0: <PageEntrer t={t} session={session} config={config} {...demande} focus={focusEntrer} version={VERSION} onSession={setSession} />,
    p1: <PageBienvenue {...commun} suivant={suivant} />,
    p2: <PageClasseurs {...commun} />,
    p3: <PagePlusieursFois {...commun} />,
    p4: <PageThemes {...commun} theme={demo.theme} choisirTheme={choisirTheme} />,
    p5: (
      <PageDemonstration
        {...commun}
        theme={demo.theme}
        choisirTheme={choisirTheme}
        pause={demo.pause}
        basculerPause={demo.basculerPause}
        onTour={demo.onTour}
        reduit={reduit}
        actif={vue('p5')}
      />
    ),
    p6: <PageLecteur {...commun} actif={vue('p6')} />,
    p7: <PageTableaux {...commun} />,
    p8: <PageCollections {...commun} />,
    p9: <PageEchanges {...commun} />,
    p10: <PagePartout {...commun} allerA={allerA} />,
    p11: <PageCommencer {...commun} session={session} allerA={allerA} />,
    dos: <Dos {...commun} />,
  };
  const sectionCourante = sectionDe(pagesVues(etat, mode).find((id) => sectionDe(id) >= 0) ?? '');

  return (
    <div className={`vitrine vitrine--${mode}${telephone ? ' vitrine--telephone' : ''}`}>
      <span className="vitrine__lumiere" aria-hidden="true" />
      <BarreHaut
        t={t}
        langue={langue}
        telephone={telephone}
        connecte={!!session?.user}
        etat={etat}
        max={max}
        entrees={entreesDuMenu(mode, t)}
        onAller={aller}
        onPrecedent={precedent}
        onSuivant={suivant}
        onLangue={setLangue}
        onEntrer={entrer}
      />

      <main className="scene">
        <Livre
          key={mode}
          ref={livre}
          feuillets={construireFeuillets(mode, contenu, t)}
          mode={mode}
          etatInitial={etatDe(vues[0], mode)}
          largeurPage={dims.pw}
          hauteurPage={dims.ph}
          reduit={reduit}
          onDepart={onDepart}
          onFin={onFin}
          etiquette={{ role: langue === 'fr' ? 'classeur' : 'binder', nom: 'Kibôtos' }}
          enTete={mode === 'simple' ? <OngletsSimples t={t} sectionCourante={sectionCourante} onAller={allerA} /> : null}
        />
      </main>

      <Pied
        t={t}
        telephone={telephone}
        pageSimple={telephone || mode === 'simple'}
        etat={etat}
        max={max}
        aTourne={aTourne}
        onPrecedent={precedent}
        onSuivant={suivant}
      />
      <p className="sr" aria-live="polite">{annonce}</p>
    </div>
  );
}
