import { Pause, Play } from 'lucide-react';
import { Simulateur } from '../simulateur/Simulateur.jsx';
import { THEMES_SIM } from '../simulateur/themes.js';
import { typo } from '../textes/typo.js';
import { Feuille } from './elements/Feuille.jsx';

export function PageDemonstration({ t, langue, theme, choisirTheme, actif, reduit, pause, basculerPause, onTour }) {
  const p = t.p5;
  const info = THEMES_SIM.find((th) => th.id === theme);
  return (
    <Feuille section={2} rarete="etoile" kicker={p.kicker} numero={5} langue={langue} className="feuille--demo">
      <h2 className="feuille__titre feuille__titre--petit">{typo(p.titre, langue)}</h2>
      <Simulateur theme={theme} actif={actif} reduit={reduit} pause={pause} textes={{ ...p, simulation: t.simulation }} onTour={onTour} />
      <div className="demo__commandes">
        <div className="demo__themes" role="group" aria-label={p.theme}>
          {THEMES_SIM.map((th) => (
            <button
              key={th.id}
              type="button"
              className={`demo__pastille${theme === th.id ? ' est-choisi' : ''}`}
              style={{ '--c1': th.nuancier[0], '--c2': th.nuancier[1] }}
              aria-pressed={theme === th.id}
              aria-label={`${p.theme} ${th.matiere}`}
              title={th.matiere}
              onClick={() => choisirTheme(th.id, false)}
            />
          ))}
        </div>
        <span className="demo__nom">{info.matiere}</span>
        <button type="button" className="demo__pause" onClick={basculerPause} aria-pressed={pause} aria-label={pause ? p.lecture : p.pause}>
          {pause ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
        </button>
      </div>
      <p className="feuille__note">{typo(p.texte, langue)}</p>
    </Feuille>
  );
}
