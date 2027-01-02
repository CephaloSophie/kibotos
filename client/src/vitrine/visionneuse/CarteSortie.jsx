import { useLayoutEffect, useRef } from 'react';
import { CARTES } from '../cartes/index.js';
import { moinsDeMouvement } from '../hooks/useFenetre.js';
import { useInclinaison } from '../pages/elements/useInclinaison.js';

/** La carte sortie de sa pochette : elle part d'où elle était, et prend la lumière quand on l'incline. */
export function CarteSortie({ cle, depuis, t, onFermer }) {
  const carte = CARTES[cle];
  const objet = useRef(null);
  const inclinaison = useInclinaison();

  useLayoutEffect(() => {
    if (moinsDeMouvement() || !depuis) return;
    const r = objet.current.getBoundingClientRect();
    const dx = depuis.left + depuis.width / 2 - (r.left + r.width / 2);
    const dy = depuis.top + depuis.height / 2 - (r.top + r.height / 2);
    objet.current.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${depuis.width / r.width})` },
        { transform: `translate(${dx * 0.7}px, ${dy * 0.7 - 60}px) scale(${(depuis.width / r.width + 0.25).toFixed(3)}) rotate(-3deg)`, offset: 0.35 },
        { transform: 'none' },
      ],
      { duration: 520, easing: 'cubic-bezier(.2, .8, .2, 1)' },
    );
  }, [depuis]);

  return (
    <figure ref={objet} className="carte-sortie">
      <button type="button" className="carte carte--grande" aria-label={t.carte.ranger} onClick={onFermer} {...inclinaison}>
        <img src={carte.image} alt={`${carte.nom}, ${carte.numero}`} draggable={false} />
        <span className="carte__brillance" aria-hidden="true" />
      </button>
      <figcaption><b>{carte.nom}</b> {carte.numero}</figcaption>
    </figure>
  );
}
