import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

/** Le menu déroulant des pages, avec la couleur de l'intercalaire de chacune. */
export function MenuPages({ entrees, courant, onChoix, t }) {
  const [ouvert, setOuvert] = useState(false);
  const bouton = useRef(null);
  const liste = useRef(null);
  const actuelle = entrees.find((e) => e.etat === courant) ?? entrees[0];

  useEffect(() => {
    if (!ouvert) return undefined;
    const dehors = (e) => {
      if (!liste.current?.contains(e.target) && !bouton.current?.contains(e.target)) setOuvert(false);
    };
    document.addEventListener('pointerdown', dehors);
    return () => document.removeEventListener('pointerdown', dehors);
  }, [ouvert]);

  useLayoutEffect(() => {
    if (!ouvert) return;
    const el = liste.current?.querySelector('[aria-current="page"]') ?? liste.current?.querySelector('button');
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: 'nearest' });
  }, [ouvert]);

  function clavier(e) {
    const boutons = [...(liste.current?.querySelectorAll('button') ?? [])];
    const i = boutons.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); setOuvert(false); bouton.current?.focus(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); boutons[Math.min(boutons.length - 1, i + 1)]?.focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); boutons[Math.max(0, i - 1)]?.focus(); }
    else if (e.key === 'Home') { e.preventDefault(); boutons[0]?.focus(); }
    else if (e.key === 'End') { e.preventDefault(); boutons[boutons.length - 1]?.focus(); }
    else if (e.key === 'Tab') setOuvert(false);
  }

  return (
    <div className="menu-pages">
      <button
        ref={bouton}
        type="button"
        className="menu-pages__bouton"
        aria-haspopup="true"
        aria-expanded={ouvert}
        aria-label={`${t.nav.menu} — ${actuelle.label}`}
        onClick={() => setOuvert((o) => !o)}
      >
        <span className="menu-pages__pastille" style={{ background: actuelle.couleur ?? 'var(--or)' }} aria-hidden="true" />
        <span className="menu-pages__texte">{actuelle.label}</span>
        <ChevronDown aria-hidden="true" />
      </button>
      {ouvert && (
        <ul ref={liste} className="menu-pages__liste" onKeyDown={clavier}>
          {entrees.map((e) => (
            <li key={e.etat}>
              <button
                type="button"
                aria-current={e.etat === courant ? 'page' : undefined}
                onClick={() => { setOuvert(false); onChoix(e.etat); bouton.current?.focus({ preventScroll: true }); }}
              >
                <span className="menu-pages__pastille" style={{ background: e.couleur ?? 'var(--or)' }} aria-hidden="true" />
                <span className="menu-pages__label">{e.label}</span>
                {e.folio && <span className="menu-pages__folio">{e.folio}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
