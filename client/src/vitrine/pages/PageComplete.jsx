import { CartePoche } from './elements/CartePoche.jsx';
import { Etiquette } from './elements/Etiquette.jsx';
import { Page } from './elements/Page.jsx';

const CARTES_VUES = Array.from({ length: 9 }, (_, i) => `delta-${109 + i}`);

/** La page 13 de Règne Delta, entière : neuf illustrations rares. */
export function PageComplete({ t, sortir }) {
  return (
    <Page id="complete" section={1}>
      <Etiquette serie={t.series.delta} page={t.p3.page} etat={t.p3.complete} complete consigne={t.p3.consigne} />
      {CARTES_VUES.map((cle) => <CartePoche key={cle} cle={cle} t={t} sortir={sortir} />)}
    </Page>
  );
}
