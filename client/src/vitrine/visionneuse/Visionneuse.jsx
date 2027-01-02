import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { CARTES } from '../cartes/index.js';
import { CarteSortie } from './CarteSortie.jsx';
import { PleinEcran } from './PleinEcran.jsx';

/** Ce qu'on a sorti du classeur, au-dessus de tout le reste. Échap, la croix ou un clic à côté le remettent. */
export function Visionneuse({ objet, t, onChange, onFermer }) {
  const fenetre = useRef(null);

  useEffect(() => {
    const el = fenetre.current;
    if (objet && !el.open) el.showModal();
    if (!objet && el.open) el.close();
  }, [objet]);

  return (
    <dialog
      ref={fenetre}
      className={`visionneuse${objet?.carte ? ' visionneuse--carte' : ''}`}
      aria-label={objet?.carte ? CARTES[objet.carte].nom : t.capture.agrandir}
      onClose={onFermer}
      onClick={(e) => { if (e.target === e.currentTarget) onFermer(); }}
    >
      {objet?.carte && <CarteSortie cle={objet.carte} depuis={objet.depuis} t={t} onFermer={onFermer} />}
      {objet && !objet.carte && <PleinEcran objet={objet} t={t} onChange={onChange} />}
      {objet && (
        <button type="button" className="visionneuse__fermer" aria-label={t.capture.fermer} onClick={onFermer}>
          <X aria-hidden="true" />
        </button>
      )}
    </dialog>
  );
}
