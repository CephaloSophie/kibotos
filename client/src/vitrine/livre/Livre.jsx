import { forwardRef, useImperativeHandle } from 'react';
import { Face } from './Face.jsx';
import { Onglet } from './Onglet.jsx';
import { useFeuillets } from './useFeuillets.js';
import { useGeste } from './useGeste.js';

/**
 * Le classeur de la vitrine : des feuillets qui pivotent sur la reliure.
 *
 * Chaque feuillet a un recto (à droite tant qu'il n'est pas tourné) et un
 * verso (à gauche une fois tourné). `etat` = le nombre de feuillets tournés :
 * en double page, on voit le verso du feuillet etat − 1 à gauche et le recto du
 * feuillet etat à droite. En page simple, chaque feuillet est une page, et l'on
 * ne voit que son recto.
 *
 * `cible` = l'état où l'on va : ses images se chargent pendant que la page tourne.
 */
export const Livre = forwardRef(function Livre({
  feuillets, mode, etatInitial, largeurPage, hauteurPage, reduit, enTour, cible, onDepart, onFin, etiquette, enTete,
}, ref) {
  const double = mode === 'double';
  const moteur = useFeuillets({ feuillets, double, etatInitial, largeurPage, hauteurPage, reduit, onDepart, onFin });
  const { etat, etatRef, max, aller, demande, relancer } = moteur;
  const geste = useGeste({ moteur, double, largeurPage, onDepart });
  const n = feuillets.length;

  useImperativeHandle(ref, () => ({
    aller: (cible) => relancer.current(cible),
    suivant: () => relancer.current((demande.current ?? etatRef.current) + 1),
    precedent: () => relancer.current((demande.current ?? etatRef.current) - 1),
    etat: () => etatRef.current,
  }), [relancer, demande, etatRef]);

  const visibles = new Set();
  if (double) {
    if (etat >= 1) visibles.add(`${etat - 1}:verso`);
    if (etat < n) visibles.add(`${etat}:recto`);
  } else {
    visibles.add(`${etat}:recto`);
  }

  /* Les faces à un tour de page de l'endroit où l'on est, et de celui où l'on va. */
  const proche = (i) => [etat, cible].some((e) => i >= e - 2 && i <= e + 1);

  return (
    <div
      className={`livre-scene livre-scene--${mode}`}
      style={{ '--pw': `${largeurPage}px`, '--ph': `${hauteurPage}px` }}
      role="region"
      aria-roledescription={etiquette.role}
      aria-label={etiquette.nom}
    >
      {enTete}
      <div
        ref={moteur.livre}
        className={`livre livre--${mode}${etat === 0 ? ' livre--ferme' : ''}${etat === max && double ? ' livre--dos' : ''}`}
        {...geste}
      >
        {feuillets.map((f, i) => {
          return (
            <div
              key={f.cle}
              ref={(el) => { moteur.feuilles.current[i] = el; }}
              className={`feuillet${f.planche ? ' feuillet--planche' : ''}`}
            >
              <Face cote="recto" face={f.recto} visible={!enTour && visibles.has(`${i}:recto`)} proche={proche(i)} />
              <Face cote="verso" face={f.verso} visible={!enTour && visibles.has(`${i}:verso`)} proche={proche(i)} />
              {/* Les intercalaires dépassent du feuillet et le suivent : à droite avant d'être tourné, à gauche après. */}
              {double && f.onglet && (
                <>
                  <Onglet onglet={f.onglet} cote="droite" cache={i < etat} actif={etat === i} onClick={() => aller(i)} />
                  <Onglet onglet={f.onglet} cote="gauche" cache={i >= etat} actif={etat === i} onClick={() => aller(i)} />
                </>
              )}
            </div>
          );
        })}
        <div ref={moteur.ombre} className="livre__ombre" aria-hidden="true" />
        <div ref={moteur.anneaux} className="livre__anneaux" aria-hidden="true">
          <i /><i /><i />
        </div>
      </div>
    </div>
  );
});
