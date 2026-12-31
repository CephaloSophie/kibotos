import { BINDER_THEMES } from '../../features/binders/domain/binderThemes.js';
import { CARTES, detenuesAuMoins } from '../demonstration/cartes.js';
import { typo } from '../textes/typo.js';
import { Feuille } from './elements/Feuille.jsx';

const COUVERTURES_NIVEAUX = ['ocean', 'or', 'amethyste'];

export function PagePlusieursFois({ t, langue }) {
  const p = t.p3;
  const total = CARTES.length;
  return (
    <Feuille section={1} rarete="losange" kicker={p.kicker} numero={3} langue={langue}>
      <h2 className="feuille__titre">{typo(p.titre, langue)}</h2>
      <p className="feuille__texte">{typo(p.texte, langue)}</p>
      <ul className="niveaux">
        {COUVERTURES_NIVEAUX.map((cle, k) => {
          const th = BINDER_THEMES.find((b) => b.key === cle);
          const n = detenuesAuMoins(k + 1);
          return (
            <li key={cle} className="niveau" style={{ '--de': th.from, '--a': th.to, '--encre': th.ink, '--accent': th.accent, '--matiere': th.texture ?? 'none', '--rempli': n / total }}>
              <span className="niveau__fois">{k + 1}</span>
              <span className="niveau__jauge" aria-hidden="true"><i /></span>
              <span className="niveau__chiffre">{n}<small>/{total}</small></span>
            </li>
          );
        })}
      </ul>
      <div className="encart encart--etagere">
        <h3>{p.couverturesT}</h3>
        <p>{typo(p.couverturesD, langue)}</p>
        <div className="etagere" aria-hidden="true">
          {BINDER_THEMES.map((th, k) => (
            <span
              key={th.key}
              className="etagere__dos"
              style={{ '--de': th.from, '--a': th.to, '--accent': th.accent, '--matiere': th.texture ?? 'none', '--h': `${78 + ((k * 7) % 5) * 5}%` }}
            />
          ))}
        </div>
      </div>
    </Feuille>
  );
}
