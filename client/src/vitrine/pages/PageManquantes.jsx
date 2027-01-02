import { useState } from 'react';
import { CartePoche } from './elements/CartePoche.jsx';
import { Etiquette } from './elements/Etiquette.jsx';
import { Page } from './elements/Page.jsx';
import { PocheVide } from './elements/PocheVide.jsx';

const CARTES_VUES = Array.from({ length: 9 }, (_, i) => `delta-${100 + i}`);
const MANQUANTES = ['delta-103', 'delta-105', 'delta-108'];

/** La page 12 de Règne Delta, à trois cartes près : le visiteur la finit. */
export function PageManquantes({ t, sortir }) {
  const [posees, setPosees] = useState([]);
  const poser = (cle) => setPosees((p) => (p.includes(cle) ? p : [...p, cle]));
  const reste = MANQUANTES.length - posees.length;
  return (
    <Page id="manquantes" section={1} className={reste ? '' : 'page--complete'}>
      <Etiquette
        serie={t.series.delta}
        page={t.p2.page}
        etat={reste ? t.p2.manque(reste) : t.p2.complete}
        complete={!reste}
        consigne={reste ? t.p2.consigne : t.p2.bravo}
      />
      {CARTES_VUES.map((cle) => (MANQUANTES.includes(cle) && !posees.includes(cle)
        ? <PocheVide key={cle} cle={cle} t={t} poser={poser} />
        : <CartePoche key={cle} cle={cle} t={t} sortir={sortir} arrive={posees.includes(cle)} />))}
    </Page>
  );
}
