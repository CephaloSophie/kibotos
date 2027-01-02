import { ArrowRight } from 'lucide-react';
import { CartePoche } from './elements/CartePoche.jsx';
import { Fiche } from './elements/Fiche.jsx';
import { Page } from './elements/Page.jsx';

/* Page 17 du 30ᵉ Anniversaire : la fiche de titre en occupe la première rangée. */
const CARTES_VUES = ['anniv-148', 'anniv-149', 'anniv-150', 'anniv-151', 'anniv-152', 'anniv-153'];

export function PageBienvenue({ t, langue, suivant, sortir }) {
  return (
    <Page id="bienvenue" section={0}>
      <Fiche titre={t.p1.titre} texte={t.p1.texte} langue={langue}>
        <button type="button" className="fiche__suite" onClick={suivant}>
          {t.p1.suite} <ArrowRight aria-hidden="true" />
        </button>
      </Fiche>
      {CARTES_VUES.map((cle) => <CartePoche key={cle} cle={cle} t={t} sortir={sortir} />)}
    </Page>
  );
}
