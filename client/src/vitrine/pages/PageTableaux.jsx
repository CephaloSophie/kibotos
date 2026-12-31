import { CARTES, detenuesAuMoins, repartition } from '../demonstration/cartes.js';
import { typo } from '../textes/typo.js';
import { Feuille } from './elements/Feuille.jsx';

export function PageTableaux({ t, langue }) {
  const p = t.p7;
  const n = detenuesAuMoins(1);
  const total = CARTES.length;
  const pct = Math.round((n / total) * 100);
  const groupes = repartition();
  const plus = Math.max(...groupes.map((g) => g.n));
  const r = 42;
  const c = 2 * Math.PI * r;
  return (
    <Feuille section={3} rarete="cercle" kicker={p.kicker} numero={7} langue={langue}>
      <h2 className="feuille__titre">{typo(p.titre, langue)}</h2>
      <p className="feuille__texte">{typo(p.texte, langue)}</p>
      <div className="tableau">
        <div className="anneau">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r={r} className="anneau__fond" />
            <circle cx="50" cy="50" r={r} className="anneau__plein" strokeDasharray={`${(c * n) / total} ${c}`} />
          </svg>
          <span className="anneau__chiffre"><strong>{n}</strong>/{total}<small>{pct} %</small></span>
          <span className="anneau__legende">{p.progression}</span>
        </div>
        <div className="barres">
          <p className="barres__titre">{p.repartition}</p>
          <ul>
            {groupes.map((g) => (
              <li key={g.cle}>
                <span className="barres__cle">{p.fois(g.cle)}</span>
                <span className="barres__piste"><i style={{ width: `${(g.n / plus) * 100}%` }} /></span>
                <span className="barres__valeur">{g.n}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Feuille>
  );
}
