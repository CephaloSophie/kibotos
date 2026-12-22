import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PAGES, cartesDeLaPage, fantome, imageFloue, styleFantome } from './cartes.js';

/*
 * Le classeur des sept thèmes mobiles, en miniature : même fond, même cadre,
 * mêmes pochettes et même façon de tourner la page que dans l'application
 * (mobile/app/www/themes/<id>/), sans un mot ni une image de carte — les cartes
 * sont des flous de couleurs, les pochettes vides laissent voir au travers.
 */
export const THEMES_SIM = [
  { id: 'electrique', nom: 'Haute tension', matiere: 'Électrique', nuancier: ['#0A0C0F', '#FFD60A', '#A6E1FF'] },
  { id: 'plante', nom: 'L’herbier', matiere: 'Plante', nuancier: ['#F4EDDB', '#3E6837', '#A54C26'] },
  { id: 'mer', nom: 'Le grand large', matiere: 'Mer', nuancier: ['#0B5A7E', '#DCC9A0', '#FF7A62'] },
  { id: 'sable', nom: 'Les dunes', matiere: 'Sable', nuancier: ['#F4ECDF', '#CB9871', '#A8441D'] },
  { id: 'feu', nom: 'La forge', matiere: 'Feu', nuancier: ['#120C0A', '#FF7A1F', '#FFC24A'] },
  { id: 'craft', nom: 'L’atelier papier', matiere: 'Craft', nuancier: ['#B48A5A', '#DDE7EC', '#B0362B'] },
  { id: 'arcade', nom: 'La borne', matiere: 'Arcade', nuancier: ['#0C0A15', '#FFD23F', '#FF5CCF'] },
];

// Durée du tour de page de chaque thème, reprise de son app.js.
const DUREES = { electrique: 480, plante: 620, mer: 800, sable: 760, feu: 640, craft: 700, arcade: 620 };
const CADENCE = 2600;
const PAGE_DEPART = 11;

function Planche({ page, classe }) {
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

const BLOCS = Array.from({ length: 6 * 9 }, (_, k) => ({ c: k % 6, r: Math.floor(k / 6) }));
const GRAINS = Array.from({ length: 12 }, (_, k) => k);

export function Simulateur({ theme, actif, reduit, pause, textes, onTour, onPause }) {
  const [page, setPage] = useState(PAGE_DEPART);
  const [tour, setTour] = useState(null);
  const minuteur = useRef(null);
  const geste = useRef(null);
  const pageRef = useRef(page);
  pageRef.current = page;

  const tourner = useCallback((sens) => {
    const de = pageRef.current;
    const vers = ((de - 1 + sens + PAGES) % PAGES) + 1;
    clearTimeout(minuteur.current);
    if (reduit) { setTour(null); setPage(vers); onTour?.(); return; }
    setTour({ ancienne: de, sens, cle: Date.now() });
    setPage(vers);
    minuteur.current = setTimeout(() => setTour(null), DUREES[theme] + 60);
    onTour?.();
  }, [reduit, theme, onTour]);

  useEffect(() => () => clearTimeout(minuteur.current), []);
  useEffect(() => { setTour(null); }, [theme]);

  useEffect(() => {
    if (!actif || pause) return undefined;
    const id = setInterval(() => tourner(1), CADENCE);
    return () => clearInterval(id);
  }, [actif, pause, tourner]);

  function appui(e) { geste.current = { x: e.clientX, y: e.clientY }; }
  function relache(e) {
    const g = geste.current;
    geste.current = null;
    if (!g) return;
    const dx = e.clientX - g.x;
    if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(e.clientY - g.y)) tourner(dx < 0 ? 1 : -1);
  }

  const info = THEMES_SIM.find((t) => t.id === theme) ?? THEMES_SIM[0];

  return (
    <figure className={`sim sim--${theme}${actif ? '' : ' sim--arret'}`} data-sans-geste="">
      <div className="sim__appareil">
        <div className="sim__ecran" onPointerDown={appui} onPointerUp={relache} onPointerCancel={() => { geste.current = null; }}>
          <span className="sim__decor" aria-hidden="true" />
          <span className="sim__haut" aria-hidden="true">
            {Array.from({ length: PAGES }, (_, k) => <i key={k} className={k + 1 === page ? 'est-courante' : undefined} />)}
          </span>
          <div className={`sim__classeur${tour ? ' est-en-tour' : ''}`} data-sens={tour?.sens > 0 ? 'avant' : 'arriere'} aria-hidden="true">
            {tour && <Planche key={`a${tour.cle}`} page={tour.ancienne} classe="sim__planche--ancienne" />}
            <Planche key={`n${page}`} page={page} classe="sim__planche--nouvelle" />
            {tour && (
              <span key={`e${tour.cle}`} className="sim__effet">
                {theme === 'arcade' && BLOCS.map((b) => <i key={`${b.c}-${b.r}`} style={{ '--c': b.c, '--r': b.r }} />)}
                {theme === 'sable' && GRAINS.map((k) => <i key={k} style={{ '--k': k }} />)}
                {theme === 'feu' && GRAINS.slice(0, 7).map((k) => <i key={k} style={{ '--k': k }} />)}
                {theme === 'mer' && (
                  <svg viewBox="0 0 40 100" preserveAspectRatio="none">
                    <path className="sim__eau" d="M14 0 C 4 12, 24 22, 12 34 S 22 58, 10 70 S 24 90, 14 100 L 40 100 L 40 0 Z" />
                    <path className="sim__ecume" d="M14 0 C 4 12, 24 22, 12 34 S 22 58, 10 70 S 24 90, 14 100" />
                  </svg>
                )}
              </span>
            )}
          </div>
          <div className="sim__bas">
            <button type="button" className="sim__fleche" onClick={() => tourner(-1)} aria-label={textes.precedente}>
              <ChevronLeft aria-hidden="true" />
            </button>
            <span className="sim__repere" aria-hidden="true">
              {Array.from({ length: PAGES }, (_, k) => <i key={k} className={k + 1 === page ? 'est-courante' : undefined} />)}
            </span>
            <button type="button" className="sim__fleche" onClick={() => tourner(1)} aria-label={textes.suivante}>
              <ChevronRight aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
      <figcaption className="sr">
        {`${textes.simulation} ${info.matiere} — ${page} / ${PAGES}`}
      </figcaption>
      {onPause && (
        <button type="button" className="sim__pause" onClick={onPause} aria-pressed={pause}>
          {pause ? textes.lecture : textes.pause}
        </button>
      )}
    </figure>
  );
}
