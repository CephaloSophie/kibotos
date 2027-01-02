import { CAPTURES } from '../captures/index.js';
import { THEMES } from '../classeur/themes.js';
import { Fiche } from './elements/Fiche.jsx';
import { Image } from './elements/Image.jsx';
import { Page } from './elements/Page.jsx';
import { Poche } from './elements/Poche.jsx';

/** Les sept thèmes, un par pochette : chacun est une page du même classeur, photographiée dans l'application. */
export function PageThemes({ t, langue, theme, choisirTheme }) {
  return (
    <Page id="themes" section={2}>
      <Fiche titre={t.p4.titre} langue={langue} l={2} />
      {THEMES.map(({ id }) => (
        <Poche key={id} className="poche--theme">
          <button
            type="button"
            className={`theme${theme === id ? ' est-choisi' : ''}`}
            data-geste
            aria-pressed={theme === id}
            aria-label={t.p4.choisir(t.p4.noms[id])}
            onClick={() => choisirTheme(id, true)}
          >
            <Image src={CAPTURES[`page-${id}`].image} />
            <span className="theme__nom"><b>{t.p4.noms[id]}</b>{t.p4.themes[id]}</span>
          </button>
        </Poche>
      ))}
    </Page>
  );
}
