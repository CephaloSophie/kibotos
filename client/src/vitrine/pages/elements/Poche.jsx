import { fantome, styleFantome } from '../../demonstration/fantome.js';
import { imageFloue } from '../../demonstration/imageFloue.js';

/** Une pochette du classeur de démonstration, dans le style de Kibôtos. */
export function Poche({ carte, transparent = true }) {
  if (!carte) return <span className="poche poche--hors" />;
  if (carte.qty > 0) return <span className="poche"><span className="poche__carte" style={{ backgroundImage: imageFloue(carte) }} /></span>;
  const f = transparent ? fantome(carte.index) : null;
  return (
    <span className="poche poche--vide">
      {f && (
        <span className={`poche__fantome poche__fantome--${f.face}`} style={{ ...styleFantome(f), ...(f.face === 'recto' ? { '--image': imageFloue(f.carte) } : {}) }}>
          <span className="poche__points">{Array.from({ length: Math.min(f.profondeur, 4) }, (_, j) => <i key={j} />)}</span>
        </span>
      )}
    </span>
  );
}
