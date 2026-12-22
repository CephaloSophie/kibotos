import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, Library, LogIn, Mouse, Hand } from 'lucide-react';
import { Livre } from './Livre.jsx';
import { LANGUES, TEXTES, langueInitiale } from './textes.js';
import { auth } from './Entrer.jsx';
import { THEMES_SIM } from './Simulateur.jsx';
import {
  SECTIONS, Couverture, Dos, PageEntrer, PageCommencer,
  Page1, Page2, Page3, Page4, Page5, Page6, Page7, Page8, Page9, Page10,
} from './pages.jsx';
import { VERSION } from '../version.js';

/* L'ordre des pages, de la couverture au dos, et leur ancre dans l'adresse. */
const ORDRE = ['couverture', 'p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'p10', 'p11', 'dos'];
const ANCRES = {
  couverture: '', p0: 'entrer', p1: 'bienvenue', p2: 'classeurs', p3: 'plusieurs-fois', p4: 'themes',
  p5: 'demonstration', p6: 'lecteur', p7: 'tableaux-de-bord', p8: 'collections', p9: 'echanges',
  p10: 'partout', p11: 'commencer', dos: 'cephalo-sophie',
};
const SOMBRES = new Set(['couverture', 'p0', 'p11', 'dos']);
const DEBUT_SECTION = ['p0', 'p2', 'p4', 'p6', 'p8', 'p10'];

/* En double page : la couverture (et au dos, l'intérieur du carton) sont des planches, plus grandes que les pages. */
const FEUILLETS_DOUBLE = [
  { cle: 'f0', planche: true, recto: 'couverture', verso: 'p0' },
  { cle: 'f1', recto: 'p1', verso: 'p2', section: 0 },
  { cle: 'f2', recto: 'p3', verso: 'p4', section: 1 },
  { cle: 'f3', recto: 'p5', verso: 'p6', section: 2 },
  { cle: 'f4', recto: 'p7', verso: 'p8', section: 3 },
  { cle: 'f5', recto: 'p9', verso: 'p10', section: 4 },
  { cle: 'f6', planche: true, recto: 'p11', verso: 'dos', section: 5 },
];
const MAX_DOUBLE = FEUILLETS_DOUBLE.length;

function pagesVues(etat, mode) {
  if (mode === 'simple') return [ORDRE[etat]];
  if (etat <= 0) return ['couverture'];
  if (etat >= MAX_DOUBLE) return ['dos'];
  return [ORDRE[2 * etat - 1], ORDRE[2 * etat]];
}

function etatDe(id, mode) {
  const i = Math.max(0, ORDRE.indexOf(id));
  if (mode === 'simple') return i;
  if (id === 'couverture') return 0;
  if (id === 'dos') return MAX_DOUBLE;
  return Math.floor((i - 1) / 2) + 1;
}

function sectionDe(id) {
  const m = /^p(\d+)$/.exec(id);
  return m ? Math.floor(Number(m[1]) / 2) : -1;
}

function mesurer() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const telephone = vw < 640;
  const haut = telephone ? 56 : 72;
  const bas = telephone ? 68 : 60;
  // Double page : deux pages, les intercalaires qui dépassent des deux côtés, le carton qui déborde.
  const pwDouble = Math.min((vw - 56) / 2.26, (vh - haut - bas - 20) / (1.4 * 1.05));
  if (vw >= 900 && pwDouble >= 340) return { mode: 'double', pw: Math.floor(pwDouble), ph: Math.floor(pwDouble * 1.4), telephone };
  const onglets = telephone ? 30 : 40;
  const largeur = vw - (telephone ? 12 : 56) - onglets;
  const hauteur = vh - haut - bas - (telephone ? 10 : 28);
  let pw = Math.min(largeur, 600);
  const ph = Math.min(hauteur, pw * 1.85);
  if (ph < pw * 1.2) pw = Math.max(280, Math.floor(ph / 1.2));
  return { mode: 'simple', pw: Math.floor(pw), ph: Math.floor(ph), telephone };
}

function pageDepuisAdresse() {
  const ancre = decodeURIComponent(window.location.hash.replace(/^#/, ''));
  const trouve = Object.entries(ANCRES).find(([, a]) => a && a === ancre);
  if (trouve) return trouve[0];
  const p = new URLSearchParams(window.location.search);
  if (p.get('suite') || p.get('expiree')) return 'p0';
  return 'couverture';
}

const reduitMedia = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

export default function Vitrine() {
  const [langue, setLangue] = useState(langueInitiale);
  const t = TEXTES[langue];
  const [dims, setDims] = useState(mesurer);
  const [reduit, setReduit] = useState(reduitMedia);
  const premierePage = useRef(pageDepuisAdresse());
  const [etat, setEtat] = useState(() => etatDe(premierePage.current, dims.mode));
  const [vues, setVues] = useState(() => pagesVues(etatDe(premierePage.current, dims.mode), dims.mode));
  const [enTour, setEnTour] = useState(false);
  const [aTourne, setATourne] = useState(premierePage.current !== 'couverture');
  const [session, setSession] = useState(undefined);
  const [config, setConfig] = useState(null);
  const [theme, setTheme] = useState('mer');
  const [themeChoisi, setThemeChoisi] = useState(false);
  const [pause, setPause] = useState(reduitMedia);
  const [focusEntrer, setFocusEntrer] = useState(0);
  const [annonce, setAnnonce] = useState('');
  const focusEnAttente = useRef(premierePage.current === 'p0' && window.location.hash === '#entrer');
  const livre = useRef(null);
  const tours = useRef(0);
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const suite = params.get('suite');
  const expiree = params.get('expiree') === '1';
  const mode = dims.mode;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const max = mode === 'double' ? MAX_DOUBLE : ORDRE.length - 1;

  /* La session et l'inscription : la page 0 s'y adapte. */
  useEffect(() => {
    auth.moi().then((d) => setSession({ user: d.user })).catch(() => setSession(null));
    auth.config().then(setConfig).catch(() => setConfig({ signupOpen: false }));
  }, []);

  /* La langue : celle du document, son titre, sa description. */
  useEffect(() => {
    document.documentElement.lang = langue;
    document.title = t.titreDoc;
    document.querySelector('meta[name="description"]')?.setAttribute('content', t.description);
    try { window.localStorage.setItem('kb.vitrine.langue', langue); } catch { /* stockage refusé */ }
  }, [langue, t]);

  /* La taille de la fenêtre décide d'une ou de deux pages ; la page lue reste la même. */
  const vuesRef = useRef(vues);
  vuesRef.current = vues;
  useEffect(() => {
    let attente = null;
    const surTaille = () => {
      cancelAnimationFrame(attente);
      attente = requestAnimationFrame(() => {
        setDims(mesurer());
      });
    };
    window.addEventListener('resize', surTaille);
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const surMouvement = () => setReduit(media.matches);
    media?.addEventListener?.('change', surMouvement);
    return () => {
      window.removeEventListener('resize', surTaille);
      media?.removeEventListener?.('change', surMouvement);
    };
  }, []);

  // Passer d'une à deux pages (ou l'inverse) garde la page lue : le classeur se rouvre là.
  const modePrecedent = useRef(mode);
  useLayoutEffect(() => {
    if (modePrecedent.current === mode) return;
    modePrecedent.current = mode;
    const e = etatDe(vuesRef.current[0], mode);
    setEtat(e);
    setVues(pagesVues(e, mode));
  }, [mode]);

  const onDepart = useCallback((cible) => {
    setEtat(cible);
    setEnTour(true);
    setATourne(true);
  }, []);

  const onFin = useCallback((e) => {
    const v = pagesVues(e, mode);
    setEtat(e);
    setVues(v);
    setEnTour(false);
    const titres = v.map((id) => TEXTES[langue].pages[id]).join(' · ');
    setAnnonce(TEXTES[langue].nav.annonce(titres));
    const ancre = ANCRES[v[0]];
    const adresse = `${window.location.pathname}${window.location.search}${ancre ? `#${ancre}` : ''}`;
    window.history.replaceState(null, '', adresse);
    if (focusEnAttente.current && v.includes('p0')) {
      focusEnAttente.current = false;
      setFocusEntrer((x) => x + 1);
    }
  }, [mode, langue]);

  const allerA = useCallback((id, { focus = false } = {}) => {
    if (focus) focusEnAttente.current = true;
    const cible = etatDe(id, mode);
    if (livre.current?.etat() === cible) {
      if (focus) { focusEnAttente.current = false; setFocusEntrer((x) => x + 1); }
      return;
    }
    livre.current?.aller(cible);
  }, [mode]);

  const suivant = useCallback(() => livre.current?.suivant(), []);
  const precedent = useCallback(() => livre.current?.precedent(), []);

  /* Une ancre tapée dans la barre d'adresse ouvre sa page. */
  useEffect(() => {
    const surAncre = () => {
      const id = pageDepuisAdresse();
      livre.current?.aller(etatDe(id, modeRef.current));
    };
    window.addEventListener('hashchange', surAncre);
    return () => window.removeEventListener('hashchange', surAncre);
  }, []);

  /* La molette tourne la page : un geste, une page, même quand le pavé tactile prolonge son élan. */
  useEffect(() => {
    let cumul = 0;
    let bloque = false;
    let relache = null;
    let fin = 0;
    const surMolette = (e) => {
      if (e.ctrlKey) return;
      const defile = e.target.closest?.('.face__page');
      if (defile && defile.scrollHeight > defile.clientHeight + 2) {
        const bas = defile.scrollTop + defile.clientHeight >= defile.scrollHeight - 2;
        const haut = defile.scrollTop <= 0;
        if ((e.deltaY > 0 && !bas) || (e.deltaY < 0 && !haut)) return;
      }
      if (e.target.closest?.('.menu-pages__liste')) return;
      e.preventDefault();
      const maintenant = performance.now();
      clearTimeout(relache);
      relache = setTimeout(() => { if (performance.now() >= fin) { bloque = false; cumul = 0; } }, 240);
      if (bloque) return;
      const unite = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      cumul += (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * unite;
      if (Math.abs(cumul) < 40) return;
      if (cumul > 0) livre.current?.suivant(); else livre.current?.precedent();
      cumul = 0;
      bloque = true;
      fin = maintenant + 650;
      relache = setTimeout(() => { bloque = false; }, 650);
    };
    window.addEventListener('wheel', surMolette, { passive: false });
    return () => { window.removeEventListener('wheel', surMolette); clearTimeout(relache); };
  }, []);

  /* Le clavier : flèches, Page suivante / précédente, Début, Fin. */
  useEffect(() => {
    const surTouche = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const cible = e.target;
      if (cible.closest?.('input, textarea, select, [contenteditable="true"], .menu-pages')) return;
      const bouton = cible.closest?.('button, a');
      if ((e.key === ' ' || e.key === 'Enter') && bouton) return;
      const avant = ['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(e.key);
      const arriere = ['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key);
      if (avant) { e.preventDefault(); livre.current?.suivant(); }
      else if (arriere) { e.preventDefault(); livre.current?.precedent(); }
      else if (e.key === 'Home') { e.preventDefault(); livre.current?.aller(0); }
      else if (e.key === 'End') { e.preventDefault(); livre.current?.aller(max); }
    };
    window.addEventListener('keydown', surTouche);
    return () => window.removeEventListener('keydown', surTouche);
  }, [max]);

  /* Le thème de la démonstration change seul, tant qu'on n'en a pas choisi un. */
  const onTour = useCallback(() => {
    tours.current += 1;
    if (!themeChoisi && tours.current % 4 === 0) {
      setTheme((th) => THEMES_SIM[(THEMES_SIM.findIndex((x) => x.id === th) + 1) % THEMES_SIM.length].id);
    }
  }, [themeChoisi]);

  const choisirTheme = useCallback((id, depuisListe) => {
    setTheme(id);
    setThemeChoisi(true);
    tours.current = 0;
    if (depuisListe && mode === 'simple') allerA('p5');
  }, [mode, allerA]);

  const actives = enTour ? new Set() : new Set(vues);
  const proprietes = {
    t, langue, session, allerA, suivant, theme, choisirTheme, reduit, pause,
    basculerPause: () => setPause((p) => !p),
    onTour,
  };

  const contenu = {
    couverture: <Couverture t={t} version={VERSION} />,
    p0: (
      <PageEntrer
        t={t}
        session={session}
        config={config}
        suite={suite}
        expiree={expiree}
        focus={focusEntrer}
        version={VERSION}
        onSession={setSession}
      />
    ),
    p1: <Page1 {...proprietes} />,
    p2: <Page2 {...proprietes} />,
    p3: <Page3 {...proprietes} />,
    p4: <Page4 {...proprietes} />,
    p5: <Page5 {...proprietes} actif={actives.has('p5')} />,
    p6: <Page6 {...proprietes} actif={actives.has('p6')} />,
    p7: <Page7 {...proprietes} />,
    p8: <Page8 {...proprietes} />,
    p9: <Page9 {...proprietes} />,
    p10: <Page10 {...proprietes} />,
    p11: <PageCommencer {...proprietes} />,
    dos: <Dos t={t} langue={langue} />,
  };

  const onglet = (section) => {
    const s = SECTIONS[section];
    const debut = DEBUT_SECTION[section];
    return {
      label: t.onglets[section],
      couleur: s.fond,
      encre: s.texte,
      rang: section,
      aide: `${t.onglets[section]} — ${t.pages[debut]}`,
      debut,
    };
  };

  const feuillets = mode === 'double'
    ? FEUILLETS_DOUBLE.map((f) => ({
      cle: f.cle,
      planche: !!f.planche,
      recto: { contenu: contenu[f.recto], sombre: SOMBRES.has(f.recto) },
      verso: { contenu: contenu[f.verso], sombre: SOMBRES.has(f.verso) },
      onglet: f.section !== undefined ? onglet(f.section) : null,
    }))
    : ORDRE.map((id) => ({
      cle: id,
      recto: { contenu: contenu[id], sombre: SOMBRES.has(id) },
      verso: null,
    }));

  /* Le menu déroulant : une entrée par double page, ou par page sur téléphone. */
  const entrees = mode === 'double'
    ? Array.from({ length: MAX_DOUBLE + 1 }, (_, e) => {
      const v = pagesVues(e, 'double');
      const section = e >= 1 && e < MAX_DOUBLE ? e - 1 : -1;
      return {
        etat: e,
        label: v.map((id) => t.pages[id]).join(' · '),
        folio: v.length === 2 ? `${v[0].slice(1)}–${v[1].slice(1)}` : '',
        couleur: section >= 0 ? SECTIONS[section].fond : null,
      };
    })
    : ORDRE.map((id, e) => ({
      etat: e,
      label: t.pages[id],
      folio: id.startsWith('p') ? id.slice(1) : '',
      couleur: sectionDe(id) >= 0 ? SECTIONS[sectionDe(id)].fond : null,
    }));

  const sectionCourante = sectionDe(pagesVues(etat, mode).find((id) => sectionDe(id) >= 0) ?? '');
  const connecte = !!session?.user;

  const ongletsSimples = mode === 'simple' ? (
    <nav className="onglets-simples" aria-label={t.nav.onglets}>
      {SECTIONS.map((s, k) => {
        const o = onglet(k);
        return (
          <button
            key={s.cle}
            type="button"
            className={`onglet onglet--simple${sectionCourante === k ? ' onglet--actif' : ''}`}
            style={{ '--onglet': s.fond, '--onglet-encre': s.texte, '--rang': k, '--n': o.label.length }}
            aria-label={o.aide}
            aria-current={sectionCourante === k ? 'true' : undefined}
            onClick={() => allerA(o.debut)}
          >
            <span>{o.label}</span>
          </button>
        );
      })}
    </nav>
  ) : null;

  return (
    <div className={`vitrine vitrine--${mode}${dims.telephone ? ' vitrine--telephone' : ''}`}>
      <span className="vitrine__lumiere" aria-hidden="true" />
      <header className="barre">
        <a className="marque" href={`${window.location.pathname}${window.location.search}`} onClick={(e) => { e.preventDefault(); livre.current?.aller(0); }}>
          <span className="marque__grec" aria-hidden="true">ΚΙΒΩΤΟΣ</span>
          <span className="marque__nom">Kibôtos</span>
        </a>
        <nav className="barre__nav" aria-label={t.nav.menu}>
          {!dims.telephone && (
            <button type="button" className="bouton-nav" onClick={precedent} disabled={etat <= 0}>
              <ArrowLeft aria-hidden="true" /><span>{t.nav.precedent}</span>
            </button>
          )}
          <MenuPages entrees={entrees} courant={etat} onChoix={(e) => livre.current?.aller(e)} t={t} />
          {!dims.telephone && (
            <button type="button" className="bouton-nav" onClick={suivant} disabled={etat >= max}>
              <span>{t.nav.suivant}</span><ArrowRight aria-hidden="true" />
            </button>
          )}
        </nav>
        <div className="barre__outils">
          <div className="langues" role="group" aria-label={t.nav.langue}>
            {LANGUES.map((l) => (
              <button key={l} type="button" lang={l} className={l === langue ? 'est-choisi' : undefined} aria-pressed={l === langue} onClick={() => setLangue(l)}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
          {connecte ? (
            <a className="bouton-nav bouton-nav--or" href="/"><Library aria-hidden="true" /><span>{t.nav.ouvrir}</span></a>
          ) : (
            <button type="button" className="bouton-nav bouton-nav--or" onClick={() => allerA('p0', { focus: true })}>
              <LogIn aria-hidden="true" /><span>{t.nav.entrer}</span>
            </button>
          )}
        </div>
      </header>

      <main className="scene">
        <Livre
          key={mode}
          ref={livre}
          feuillets={feuillets}
          mode={mode}
          etatInitial={etatDe(vues[0], mode)}
          largeurPage={dims.pw}
          hauteurPage={dims.ph}
          reduit={reduit}
          onDepart={onDepart}
          onFin={onFin}
          etiquette={{ role: langue === 'fr' ? 'classeur' : 'binder', nom: 'Kibôtos' }}
          enTete={ongletsSimples}
        />
      </main>

      <footer className="pied">
        {dims.telephone ? (
          <div className="pied__nav">
            <button type="button" className="bouton-rond" onClick={precedent} disabled={etat <= 0} aria-label={t.nav.precedent}>
              <ArrowLeft aria-hidden="true" />
            </button>
            <span className="pied__page">{t.nav.pageSur(etat + 1, max + 1)}</span>
            <button type="button" className="bouton-rond" onClick={suivant} disabled={etat >= max} aria-label={t.nav.suivant}>
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
        ) : null}
        <p className={`indice${aTourne ? ' indice--parti' : ''}`} aria-hidden={aTourne || undefined}>
          {dims.telephone || mode === 'simple' ? <Hand aria-hidden="true" /> : <Mouse aria-hidden="true" />}
          {dims.telephone || mode === 'simple' ? t.indice.balayer : t.indice.molette}
        </p>
      </footer>
      <p className="sr" aria-live="polite">{annonce}</p>
    </div>
  );
}

/* Le menu déroulant des pages, avec la couleur de l'intercalaire de chacune. */
function MenuPages({ entrees, courant, onChoix, t }) {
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
