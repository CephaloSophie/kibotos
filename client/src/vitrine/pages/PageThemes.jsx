import { THEMES_SIM } from '../simulateur/themes.js';
import { typo } from '../textes/typo.js';
import { Feuille } from './elements/Feuille.jsx';

export function PageThemes({ t, langue, theme, choisirTheme }) {
  const p = t.p4;
  return (
    <Feuille section={2} rarete="etoile" kicker={p.kicker} numero={4} langue={langue}>
      <h2 className="feuille__titre">{typo(p.titre, langue)}</h2>
      <p className="feuille__texte">{typo(p.texte, langue)}</p>
      <ul className="themes">
        {THEMES_SIM.map((th) => (
          <li key={th.id}>
            <button
              type="button"
              className={`theme${theme === th.id ? ' est-choisi' : ''}`}
              aria-pressed={theme === th.id}
              onClick={() => choisirTheme(th.id, true)}
            >
              <span className="theme__nuancier" aria-hidden="true">
                {th.nuancier.map((c) => <i key={c} style={{ background: c }} />)}
              </span>
              <span className="theme__nom">{th.matiere}<small>{th.nom}</small></span>
              <span className="theme__desc">{typo(p.themes[th.id], langue)}</span>
            </button>
          </li>
        ))}
      </ul>
    </Feuille>
  );
}
