import { BINDER_THEMES } from '../../features/binders/domain/binderThemes.js';
import { typo } from '../textes/typo.js';
import { Fiche } from './elements/Fiche.jsx';
import { Page } from './elements/Page.jsx';
import { Poche } from './elements/Poche.jsx';

/* Colonnes × rangées : les formats qu'on trouve en magasin, du carnet au grand classeur. */
const FORMATS = [[2, 2], [3, 3], [4, 3], [4, 4], [6, 6]];

/** Le format des pochettes et la couverture : les réglages qui le rendent identique au vrai. */
export function PageVotreClasseur({ t, langue }) {
  const p = t.p10;
  return (
    <Page id="votre-classeur" section={5}>
      <Fiche titre={p.titre} langue={langue} />
      <Poche l={3} className="poche--papier">
        <h3>{p.formats}</h3>
        <ul className="formats">
          {FORMATS.map(([c, r]) => (
            <li key={`${c}${r}`}>
              <span className="format" style={{ '--c': c, '--r': r }} aria-hidden="true">
                {Array.from({ length: c * r }, (_, i) => <i key={i} />)}
              </span>
              {typo(`${c} × ${r}`, 'fr')}
            </li>
          ))}
        </ul>
        <p>{typo(p.formatsTexte, langue)}</p>
      </Poche>
      <Poche l={3} className="poche--papier">
        <h3>{p.couleurs}</h3>
        <div className="dos-rang" aria-hidden="true">
          {BINDER_THEMES.map((th) => (
            <span key={th.key} style={{ '--de': th.from, '--a': th.to, '--accent': th.accent, '--matiere': th.texture ?? 'none' }} />
          ))}
        </div>
        <p>{typo(p.couleursTexte, langue)}</p>
      </Poche>
    </Page>
  );
}
