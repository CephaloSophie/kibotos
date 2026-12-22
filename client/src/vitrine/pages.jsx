import { ArrowRight, ArrowLeftRight, ClipboardCheck, ExternalLink, History, Monitor, Smartphone, Pause, Play } from 'lucide-react';
import { BINDER_THEMES } from '../binderThemes.js';
import { CARTES, PAGES, cartesDeLaPage, detenuesAuMoins, fantome, imageFloue, repartition, styleFantome } from './cartes.js';
import { Simulateur, THEMES_SIM } from './Simulateur.jsx';
import { Entrer } from './Entrer.jsx';
import { typo } from './textes.js';

/* Les intercalaires : une couleur par section, son encre sur le papier, son encre sur l'onglet. */
export const SECTIONS = [
  { cle: 'entrer', fond: '#a8412f', encre: '#9a3a2a', texte: '#fff8ef' },
  { cle: 'classeurs', fond: '#d39b35', encre: '#83571a', texte: '#2a1a05' },
  { cle: 'themes', fond: '#3f7d62', encre: '#2f6a51', texte: '#f6fff9' },
  { cle: 'lecteur', fond: '#2f6496', encre: '#2a5a88', texte: '#f3f8ff' },
  { cle: 'collections', fond: '#6c4f9c', encre: '#5e4390', texte: '#faf6ff' },
  { cle: 'partout', fond: '#a8496d', encre: '#94395d', texte: '#fff6fa' },
];

const TOTAL_REF = 10;

function Rarete({ forme = 'cercle' }) {
  const formes = {
    cercle: <circle cx="6" cy="6" r="4.2" />,
    losange: <path d="M6 1.2 10.8 6 6 10.8 1.2 6Z" />,
    etoile: <path d="M6 .9 7.5 4.3 11.2 4.6 8.4 7 9.3 10.7 6 8.8 2.7 10.7 3.6 7 .8 4.6 4.5 4.3Z" />,
    eclat: <path d="M6 .6C6.6 4.4 7.6 5.4 11.4 6 7.6 6.6 6.6 7.6 6 11.4 5.4 7.6 4.4 6.6.6 6 4.4 5.4 5.4 4.4 6 .6Z" />,
  };
  return <svg className="rarete" viewBox="0 0 12 12" aria-hidden="true">{formes[forme]}</svg>;
}

function Feuille({ section, rarete, kicker, numero, langue, children, className = '' }) {
  const s = SECTIONS[section];
  return (
    <article className={`feuille ${className}`} style={{ '--section': s.fond, '--section-encre': s.encre }}>
      <header className="feuille__tete">
        <span className="feuille__kicker"><Rarete forme={rarete} />{kicker}</span>
        <span className="feuille__ref">{`KBT-${langue}-${String(numero).padStart(3, '0')}/${String(TOTAL_REF).padStart(3, '0')}`}</span>
      </header>
      <div className="feuille__corps">{children}</div>
      <footer className="feuille__folio" aria-hidden="true">{numero}</footer>
    </article>
  );
}

/* Une pochette du classeur de démonstration, dans le style de Kibôtos. */
function Poche({ carte, transparent = true }) {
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

function MiniPage({ page }) {
  return (
    <span className="mini-page">
      {cartesDeLaPage(page).map((c, k) => <Poche key={k} carte={c} />)}
    </span>
  );
}

/* ───────────────────────── Couverture et dos ───────────────────────── */

export function Couverture({ t, version }) {
  // Le reflet de la fenêtre holographique suit le pointeur, comme une carte brillante qu'on incline.
  const reflet = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
    e.currentTarget.style.setProperty('--my', `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
  };
  return (
    <div className="couverture" onPointerMove={reflet}>
      <span className="couverture__cadre" aria-hidden="true" />
      <div className="couverture__haut">
        <p className="couverture__grec" aria-hidden="true">ΚΙΒΩΤΟΣ</p>
        <h1 className="couverture__nom">Kibôtos</h1>
        <p className="couverture__sous">{t.couverture.sous}</p>
      </div>
      <div className="couverture__fenetre" aria-hidden="true">
        <span className="couverture__holo" />
        <Coffre className="couverture__coffre" />
      </div>
      <div className="couverture__bas">
        <p className="couverture__maison">Cephalo Sophie</p>
        <p className="couverture__edition">{t.couverture.edition} {version}</p>
      </div>
    </div>
  );
}

export function Coffre({ className }) {
  // Le coffre de κιβωτός, au trait : un couvercle bombé, une serrure, deux pentures.
  return (
    <svg className={className} viewBox="0 0 64 56" aria-hidden="true">
      <path d="M8 22c0-9 10.5-15 24-15s24 6 24 15" />
      <path d="M6 22h52v28H6z" />
      <path d="M6 30h52" />
      <path d="M18 7.8V22M46 7.8V22" opacity=".55" />
      <path d="M28.5 30v7.5h7V30" />
      <circle cx="32" cy="41.5" r="2.2" />
      <path d="M32 43.7v3.3" />
    </svg>
  );
}

export function Dos({ t, langue }) {
  return (
    <div className="dos-livre">
      <span className="couverture__cadre" aria-hidden="true" />
      <Coffre className="dos-livre__coffre" />
      <p className="dos-livre__maison">Cephalo Sophie</p>
      <p className="dos-livre__sous">{typo(t.dos.maison, langue)}</p>
      <a className="bouton bouton--or dos-livre__lien" href="https://cephalosophie.com" target="_blank" rel="noopener" aria-label={t.dos.lienAide}>
        {t.dos.lien} <ExternalLink aria-hidden="true" />
      </a>
      <p className="dos-livre__droits">© 2026 Cephalo Sophie</p>
    </div>
  );
}

/* ───────────────────────── Les cartons noir mat ───────────────────────── */

export function PageEntrer({ t, ...props }) {
  return (
    <div className="carton">
      <Entrer t={t.entrer} {...props} />
      <p className="carton__version">{t.entrer.version(props.version)}</p>
    </div>
  );
}

export function PageCommencer({ t, langue, session, allerA }) {
  const connecte = !!session?.user;
  return (
    <div className="carton carton--fin">
      <Coffre className="carton__coffre" />
      <h2 className="carton__titre">{typo(t.p11.titre, langue)}</h2>
      <p className="carton__texte">{typo(t.p11.texte, langue)}</p>
      {connecte ? (
        <a className="bouton bouton--or" href="/">{t.p11.boutonConnecte} <ArrowRight aria-hidden="true" /></a>
      ) : (
        <button type="button" className="bouton bouton--or" onClick={() => allerA('p0', { focus: true })}>
          {t.p11.bouton} <ArrowRight aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/* ───────────────────────── Les pages ───────────────────────── */

export function Page1({ t, langue, suivant }) {
  const p = t.p1;
  const formes = ['cercle', 'losange', 'etoile', 'eclat'];
  const teintes = [SECTIONS[1].fond, SECTIONS[2].fond, SECTIONS[4].fond, SECTIONS[3].fond];
  return (
    <Feuille section={0} rarete="eclat" kicker={p.kicker} numero={1} langue={langue}>
      <h2 className="feuille__titre">{typo(p.titre, langue)}</h2>
      <p className="feuille__lede">{typo(p.lede, langue)}</p>
      <ul className="atouts">
        {p.atouts.map((a, k) => (
          <li key={a.t} className="atout" style={{ '--teinte': teintes[k] }}>
            <Rarete forme={formes[k]} />
            <strong>{typo(a.t, langue)}</strong>
            <span>{typo(a.d, langue)}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="feuille__suite" onClick={suivant}>
        {p.suite} <ArrowRight aria-hidden="true" />
      </button>
    </Feuille>
  );
}

export function Page2({ t, langue }) {
  const p = t.p2;
  return (
    <Feuille section={1} rarete="cercle" kicker={p.kicker} numero={2} langue={langue}>
      <h2 className="feuille__titre">{typo(p.titre, langue)}</h2>
      <p className="feuille__texte">{typo(p.texte, langue)}</p>
      <div className="mini-classeur" aria-hidden="true">
        <MiniPage page={12} />
        <span className="mini-classeur__reliure" />
        <MiniPage page={13} />
      </div>
      <div className="encart">
        <h3>{p.transparentT}</h3>
        <p>{typo(p.transparentD, langue)}</p>
        <ul className="legende">
          <li><span className="legende__pastille legende__pastille--carte" style={{ backgroundImage: imageFloue(CARTES[0]) }} />{p.legende[0]}</li>
          <li><span className="legende__pastille legende__pastille--fantome" style={{ '--image': imageFloue(CARTES[2]) }} />{p.legende[1]}</li>
          <li><span className="legende__pastille legende__pastille--vide" />{p.legende[2]}</li>
        </ul>
      </div>
    </Feuille>
  );
}

const COUVERTURES_NIVEAUX = ['ocean', 'or', 'amethyste'];

export function Page3({ t, langue }) {
  const p = t.p3;
  const total = CARTES.length;
  return (
    <Feuille section={1} rarete="losange" kicker={p.kicker} numero={3} langue={langue}>
      <h2 className="feuille__titre">{typo(p.titre, langue)}</h2>
      <p className="feuille__texte">{typo(p.texte, langue)}</p>
      <ul className="niveaux">
        {COUVERTURES_NIVEAUX.map((cle, k) => {
          const th = BINDER_THEMES.find((b) => b.key === cle);
          const n = detenuesAuMoins(k + 1);
          return (
            <li key={cle} className="niveau" style={{ '--de': th.from, '--a': th.to, '--encre': th.ink, '--accent': th.accent, '--matiere': th.texture ?? 'none', '--rempli': n / total }}>
              <span className="niveau__fois">{k + 1}</span>
              <span className="niveau__jauge" aria-hidden="true"><i /></span>
              <span className="niveau__chiffre">{n}<small>/{total}</small></span>
            </li>
          );
        })}
      </ul>
      <div className="encart encart--etagere">
        <h3>{p.couverturesT}</h3>
        <p>{typo(p.couverturesD, langue)}</p>
        <div className="etagere" aria-hidden="true">
          {BINDER_THEMES.map((th, k) => (
            <span
              key={th.key}
              className="etagere__dos"
              style={{ '--de': th.from, '--a': th.to, '--accent': th.accent, '--matiere': th.texture ?? 'none', '--h': `${78 + ((k * 7) % 5) * 5}%` }}
            />
          ))}
        </div>
      </div>
    </Feuille>
  );
}

export function Page4({ t, langue, theme, choisirTheme }) {
  const p = t.p4;
  return (
    <Feuille section={2} rarete="etoile" kicker={p.kicker} numero={4} langue={langue}>
      <h2 className="feuille__titre">{typo(p.titre, langue)}</h2>
      <p className="feuille__texte">{typo(p.texte, langue)}</p>
      <ul className="themes">
        {THEMES_SIM.map((th) => (
          <li key={th.id}>
            <button
              type="button"
              className={`theme${theme === th.id ? ' est-choisi' : ''}`}
              aria-pressed={theme === th.id}
              onClick={() => choisirTheme(th.id, true)}
            >
              <span className="theme__nuancier" aria-hidden="true">
                {th.nuancier.map((c) => <i key={c} style={{ background: c }} />)}
              </span>
              <span className="theme__nom">{th.matiere}<small>{th.nom}</small></span>
              <span className="theme__desc">{typo(p.themes[th.id], langue)}</span>
            </button>
          </li>
        ))}
      </ul>
    </Feuille>
  );
}

export function Page5({ t, langue, theme, choisirTheme, actif, reduit, pause, basculerPause, onTour }) {
  const p = t.p5;
  const info = THEMES_SIM.find((th) => th.id === theme);
  return (
    <Feuille section={2} rarete="etoile" kicker={p.kicker} numero={5} langue={langue} className="feuille--demo">
      <h2 className="feuille__titre feuille__titre--petit">{typo(p.titre, langue)}</h2>
      <Simulateur theme={theme} actif={actif} reduit={reduit} pause={pause} textes={{ ...p, simulation: t.simulation }} onTour={onTour} />
      <div className="demo__commandes">
        <div className="demo__themes" role="group" aria-label={p.theme}>
          {THEMES_SIM.map((th) => (
            <button
              key={th.id}
              type="button"
              className={`demo__pastille${theme === th.id ? ' est-choisi' : ''}`}
              style={{ '--c1': th.nuancier[0], '--c2': th.nuancier[1] }}
              aria-pressed={theme === th.id}
              aria-label={`${p.theme} ${th.matiere}`}
              title={th.matiere}
              onClick={() => choisirTheme(th.id, false)}
            />
          ))}
        </div>
        <span className="demo__nom">{info.matiere}</span>
        <button type="button" className="demo__pause" onClick={basculerPause} aria-pressed={pause} aria-label={pause ? p.lecture : p.pause}>
          {pause ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
        </button>
      </div>
      <p className="feuille__note">{typo(p.texte, langue)}</p>
    </Feuille>
  );
}

export function Page6({ t, langue, actif }) {
  const p = t.p6;
  const carte = CARTES[39];
  return (
    <Feuille section={3} rarete="eclat" kicker={p.kicker} numero={6} langue={langue}>
      <h2 className="feuille__titre">{typo(p.titre, langue)}</h2>
      <div className="lecteur-bloc">
        <div className={`lecteur${actif ? '' : ' lecteur--arret'}`} aria-hidden="true">
          <span className="lecteur__ecran">
            <span className="lecteur__carte" style={{ backgroundImage: imageFloue(carte) }} />
            <span className="lecteur__cadre"><i /><i /><i /><i /></span>
            <span className="lecteur__balai" />
            <span className="lecteur__bulle">+1</span>
            <span className="lecteur__fiche">
              <span className="lecteur__fiche-carte" style={{ backgroundImage: imageFloue(carte) }} />
              <span className="lecteur__boutons"><i className="oui" /><i className="non" /></span>
            </span>
          </span>
        </div>
        <div>
          <p className="feuille__texte">{typo(p.texte, langue)}</p>
          <ul className="etats">
            {p.etats.map((e, k) => <li key={e} className={`etats__${['vert', 'orange', 'bleu'][k]}`}>{e}</li>)}
          </ul>
          <p className="feuille__note">{typo(p.clavier, langue)}</p>
        </div>
      </div>
    </Feuille>
  );
}

export function Page7({ t, langue }) {
  const p = t.p7;
  const n = detenuesAuMoins(1);
  const total = CARTES.length;
  const pct = Math.round((n / total) * 100);
  const groupes = repartition();
  const plus = Math.max(...groupes.map((g) => g.n));
  const r = 42;
  const c = 2 * Math.PI * r;
  return (
    <Feuille section={3} rarete="cercle" kicker={p.kicker} numero={7} langue={langue}>
      <h2 className="feuille__titre">{typo(p.titre, langue)}</h2>
      <p className="feuille__texte">{typo(p.texte, langue)}</p>
      <div className="tableau">
        <div className="anneau">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r={r} className="anneau__fond" />
            <circle cx="50" cy="50" r={r} className="anneau__plein" strokeDasharray={`${(c * n) / total} ${c}`} />
          </svg>
          <span className="anneau__chiffre"><strong>{n}</strong>/{total}<small>{pct} %</small></span>
          <span className="anneau__legende">{p.progression}</span>
        </div>
        <div className="barres">
          <p className="barres__titre">{p.repartition}</p>
          <ul>
            {groupes.map((g) => (
              <li key={g.cle}>
                <span className="barres__cle">{p.fois(g.cle)}</span>
                <span className="barres__piste"><i style={{ width: `${(g.n / plus) * 100}%` }} /></span>
                <span className="barres__valeur">{g.n}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Feuille>
  );
}

const JEUX = ['Pokémon', 'One Piece', 'Dragon Ball', 'Magic: The Gathering', 'Disney Lorcana', 'Yu-Gi-Oh!', 'Panini', 'Topps'];

export function Page8({ t, langue }) {
  const p = t.p8;
  return (
    <Feuille section={4} rarete="losange" kicker={p.kicker} numero={8} langue={langue}>
      <h2 className="feuille__titre">{typo(p.titre, langue)}</h2>
      <p className="feuille__texte">{typo(p.texte, langue)}</p>
      <div className="eventail" aria-hidden="true">
        {[12, 47, 88, 101, 130].map((i, k) => <span key={i} style={{ '--k': k, backgroundImage: imageFloue(CARTES[i]) }} />)}
      </div>
      <ul className="jeux">
        {JEUX.map((j, k) => <li key={j} style={{ '--k': k }}>{j}</li>)}
      </ul>
      <div className="encart encart--privee">
        <span className="encart__poche" aria-hidden="true"><span style={{ backgroundImage: imageFloue(CARTES[88]) }} /></span>
        <div>
          <h3>{p.priveeT}</h3>
          <p>{typo(p.priveeD, langue)}</p>
        </div>
      </div>
      <p className="feuille__mention">{typo(p.mention, langue)}</p>
    </Feuille>
  );
}

export function Page9({ t, langue }) {
  const p = t.p9;
  const icones = [ArrowLeftRight, ClipboardCheck, History];
  return (
    <Feuille section={4} rarete="etoile" kicker={p.kicker} numero={9} langue={langue}>
      <h2 className="feuille__titre">{typo(p.titre, langue)}</h2>
      <div className="echange" aria-hidden="true">
        <span className="echange__carte" style={{ backgroundImage: imageFloue(CARTES[24]) }} />
        <ArrowLeftRight className="echange__fleche" />
        <span className="echange__carte echange__carte--b" style={{ backgroundImage: imageFloue(CARTES[60]) }} />
      </div>
      <ul className="services">
        {p.items.map((it, k) => {
          const Icone = icones[k];
          return (
            <li key={it.t}>
              <Icone aria-hidden="true" />
              <strong>{typo(it.t, langue)}</strong>
              <span>{typo(it.d, langue)}</span>
            </li>
          );
        })}
      </ul>
    </Feuille>
  );
}

export function Page10({ t, langue, allerA }) {
  const p = t.p10;
  return (
    <Feuille section={5} rarete="eclat" kicker={p.kicker} numero={10} langue={langue}>
      <h2 className="feuille__titre">{typo(p.titre, langue)}</h2>
      <p className="feuille__texte">{typo(p.texte, langue)}</p>
      <div className="appareils" aria-hidden="true">
        <span className="appareils__portable">
          <span className="appareils__ecran"><MiniPage page={2} /><MiniPage page={3} /></span>
        </span>
        <span className="appareils__telephone">
          <span className="appareils__ecran"><MiniPage page={1} /></span>
        </span>
      </div>
      <div className="feuille__actions">
        <button type="button" className="bouton bouton--encre" onClick={() => allerA('p0', { focus: true })}>
          <Monitor aria-hidden="true" /> {p.web}
        </button>
        <a className="bouton bouton--trait" href="/mobile/">
          <Smartphone aria-hidden="true" /> {p.mobile}
        </a>
      </div>
    </Feuille>
  );
}

export const NB_PAGES_DEMO = PAGES;
