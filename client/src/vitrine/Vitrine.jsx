import { useCallback, useRef, useState } from 'react';
import { VERSION } from '../app/version.js';
import { Accueil } from './accueil/Accueil.jsx';
import { Eventail } from './accueil/Eventail.jsx';
import { BarreHaut } from './barre/BarreHaut.jsx';
import { Pied } from './barre/Pied.jsx';
import { construireFeuillets, entreesDuMenu } from './classeur/feuillets.js';
import { dernierEtat, etatDe, pagesVues, sectionDe } from './classeur/ordre.js';
import { couleursDe } from './classeur/sections.js';
import { useClavier } from './hooks/useClavier.js';
import { useCouleurDuNavigateur } from './hooks/useCouleurDuNavigateur.js';
import { useDemonstration } from './hooks/useDemonstration.js';
import { useFenetre } from './hooks/useFenetre.js';
import { useLangue } from './hooks/useLangue.js';
import { useMolette } from './hooks/useMolette.js';
import { useNavigation } from './hooks/useNavigation.js';
import { useSession } from './hooks/useSession.js';
import { useVisionneuse } from './hooks/useVisionneuse.js';
import { Livre } from './livre/Livre.jsx';
import { contenuDesPages } from './pages/contenu.jsx';
import { Visionneuse } from './visionneuse/Visionneuse.jsx';

/** La vitrine : Kibôtos présenté comme un classeur qu'on feuillette. */
export function Vitrine() {
  const livre = useRef(null);
  const { langue, setLangue, t } = useLangue();
  const { dims, reduit } = useFenetre();
  const { session, setSession, config } = useSession();
  const { mode } = dims;
  const simple = mode === 'simple';
  const max = dernierEtat(mode);
  const { etat, vues, enTour, aTourne, annonce, focusEntrer, onDepart, onFin, allerA } = useNavigation({ livre, mode, langue });
  const demo = useDemonstration();
  const { objet, setObjet, fermer, sortirCarte, pleinEcran } = useVisionneuse();
  useMolette(livre, !objet);
  useClavier(livre, max, !objet);

  const [demande] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return { suite: params.get('suite'), expiree: params.get('expiree') === '1' };
  });

  const aller = useCallback((cible) => livre.current?.aller(cible), []);
  const suivant = useCallback(() => livre.current?.suivant(), []);
  const precedent = useCallback(() => livre.current?.precedent(), []);
  const entrer = useCallback(() => allerA('p0', { focus: true }), [allerA]);
  const choisirTheme = (id) => {
    demo.choisirTheme(id);
    if (simple) allerA('p5');
  };

  const contenu = contenuDesPages({
    t, langue, session, config, demande, focusEntrer, version: VERSION, demo, choisirTheme, suivant, allerA, sortir: sortirCarte, pleinEcran, onSession: setSession,
  });
  const section = sectionDe(pagesVues(etat, mode).find((id) => sectionDe(id) >= 0) ?? '');
  const table = couleursDe(section);
  useCouleurDuNavigateur(table.fond);
  const ferme = etat === 0 ? 'debut' : etat === max ? 'fin' : null;
  const connecte = !!session?.user;
  const accueil = (place) => (
    <Accueil t={t} langue={langue} place={place} connecte={connecte} ouvrir={suivant} entrer={entrer} relire={() => aller(0)} />
  );

  return (
    <div
      className={`vitrine vitrine--${mode}${ferme ? ` vitrine--${ferme}` : ''}`}
      style={{ '--table': table.fond, '--table-encre': table.texte }}
    >
      <BarreHaut
        t={t}
        langue={langue}
        simple={simple}
        connecte={connecte}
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
          enTour={enTour}
          cible={etat}
          onDepart={onDepart}
          onFin={onFin}
          etiquette={{ role: langue === 'fr' ? 'classeur' : 'binder', nom: 'Kibôtos' }}
          enTete={(
            <>
              {ferme && (!simple || ferme === 'debut') && accueil(ferme)}
              <Eventail range={etat > 0} />
            </>
          )}
        />
      </main>

      <Pied
        t={t}
        simple={simple}
        section={section}
        etat={etat}
        max={max}
        aTourne={aTourne}
        onPrecedent={precedent}
        onSuivant={suivant}
        onAller={allerA}
      />
      <Visionneuse objet={objet} t={t} onChange={setObjet} onFermer={fermer} />
      <p className="sr" aria-live="polite">{annonce}</p>
    </div>
  );
}
