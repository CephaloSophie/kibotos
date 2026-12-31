import { cartesDeLaPage } from '../demonstration/cartes.js';
import { fantome, styleFantome } from '../demonstration/fantome.js';
import { imageFloue } from '../demonstration/imageFloue.js';

/** Une page de 3 × 3 pochettes, garnies ou laissant voir au travers. */
export function Planche({ page, classe }) {
  return (
    <div className={`sim__planche ${classe}`}>
      {cartesDeLaPage(page).map((c, k) => {
        const style = { '--col': k % 3, '--rang': Math.floor(k / 3) };
        if (!c) return <span key={k} className="sim__poche sim__poche--vide sim__poche--hors" style={style}><span className="sim__vide" /></span>;
        if (c.qty > 0) {
          return (
            <span key={k} className="sim__poche" style={style}>
              <span className="sim__carte" style={{ backgroundImage: imageFloue(c) }} />
            </span>
          );
        }
        const f = fantome(c.index);
        return (
          <span key={k} className="sim__poche sim__poche--vide" style={style}>
            <span className="sim__vide" />
            {f && (
              <span
                className={`sim__fantome sim__fantome--${f.face}`}
                style={{ ...styleFantome(f), ...(f.face === 'recto' ? { '--image': imageFloue(f.carte) } : {}) }}
              >
                <span className="sim__fantome-image" />
                <span className="sim__points">{Array.from({ length: Math.min(f.profondeur, 4) }, (_, j) => <i key={j} />)}</span>
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}
