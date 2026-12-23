import { ArrowLeft, ArrowRight, Hand, Mouse } from 'lucide-react';

/** Sur téléphone, de quoi tourner la page ; partout, l'indice du premier geste. */
export function Pied({ t, telephone, pageSimple, etat, max, aTourne, onPrecedent, onSuivant }) {
  return (
    <footer className="pied">
      {telephone ? (
        <div className="pied__nav">
          <button type="button" className="bouton-rond" onClick={onPrecedent} disabled={etat <= 0} aria-label={t.nav.precedent}>
            <ArrowLeft aria-hidden="true" />
          </button>
          <span className="pied__page">{t.nav.pageSur(etat + 1, max + 1)}</span>
          <button type="button" className="bouton-rond" onClick={onSuivant} disabled={etat >= max} aria-label={t.nav.suivant}>
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      ) : null}
      <p className={`indice${aTourne ? ' indice--parti' : ''}`} aria-hidden={aTourne || undefined}>
        {pageSimple ? <Hand aria-hidden="true" /> : <Mouse aria-hidden="true" />}
        {pageSimple ? t.indice.balayer : t.indice.molette}
      </p>
    </footer>
  );
}
