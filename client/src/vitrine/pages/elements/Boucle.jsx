import { useEffect, useRef, useState } from 'react';
import { Maximize2, Pause, Play } from 'lucide-react';
import { moinsDeMouvement } from '../../hooks/useFenetre.js';
import { usePresence } from '../../livre/visibilite.js';

/**
 * Une animation filmée dans l'application, en boucle et sans son. Elle ne
 * tourne que sous les yeux du visiteur ; s'il demande moins de mouvement, elle
 * montre sa première image et attend qu'on la lance.
 *
 * La toucher l'agrandit quand `agrandir` est donné, sinon la met en pause.
 */
export function Boucle({ capture, t, toujours = false, agrandir, className = '' }) {
  const video = useRef(null);
  const presence = usePresence();
  const visible = toujours || presence.visible;
  const charger = toujours || presence.charger;
  const [pause, setPause] = useState(moinsDeMouvement);
  const basculer = () => setPause((p) => !p);
  const action = pause ? t.capture.lecture : t.capture.pause;

  useEffect(() => {
    const v = video.current;
    // Un navigateur peut refuser la lecture (économie d'énergie) : l'affiche reste.
    if (visible && !pause) v.play().catch(() => {});
    else v.pause();
  }, [visible, pause, capture, charger]);

  return (
    <span className={`boucle${pause ? ' boucle--pause' : ''} ${className}`}>
      <video
        key={capture.mp4}
        ref={video}
        width={capture.largeur}
        height={capture.hauteur}
        poster={charger ? capture.affiche : undefined}
        preload={visible ? 'auto' : 'none'}
        src={charger ? capture.mp4 : undefined}
        muted
        loop
        playsInline
        disablePictureInPicture
      />
      <button type="button" className="boucle__zone" data-geste aria-label={agrandir ? t.capture.agrandir : action} onClick={agrandir ?? basculer}>
        {!agrandir && <span className="boucle__icone">{pause ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}</span>}
      </button>
      {agrandir && (
        <span className="boucle__boutons">
          <span className="boucle__icone boucle__icone--agrandir"><Maximize2 aria-hidden="true" /></span>
          <button type="button" className="boucle__icone" aria-label={action} onClick={basculer}>
            {pause ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
          </button>
        </span>
      )}
    </span>
  );
}
