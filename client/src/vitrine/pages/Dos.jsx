import { ExternalLink } from 'lucide-react';
import { typo } from '../textes/typo.js';
import { Coffre } from './elements/Coffre.jsx';

export function Dos({ t, langue }) {
  return (
    <div className="dos-livre">
      <span className="couverture__cadre" aria-hidden="true" />
      <Coffre className="dos-livre__coffre" />
      <p className="dos-livre__maison">Cephalo Sophie</p>
      <p className="dos-livre__sous">{typo(t.dos.maison, langue)}</p>
      <a className="bouton bouton--or dos-livre__lien" href="https://cephalosophie.com" target="_blank" rel="noopener" aria-label={t.dos.lienAide}>
        {t.dos.lien} <ExternalLink aria-hidden="true" />
      </a>
      <p className="dos-livre__droits">
        © 2026 Cephalo Sophie · <a href={langue === 'en' ? '/supprimer-mon-compte#en' : '/supprimer-mon-compte'}>{t.dos.suppression}</a> · <a href="/licences">{t.dos.licences}</a>
      </p>
    </div>
  );
}
