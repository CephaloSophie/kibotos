import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';

/*
 * Le classeur de la vitrine : des feuillets qui pivotent sur la reliure.
 *
 * Chaque feuillet a un recto (à droite tant qu'il n'est pas tourné) et un
 * verso (à gauche une fois tourné). `etat` = le nombre de feuillets tournés :
 * en double page, on voit le verso du feuillet etat − 1 à gauche et le recto du
 * feuillet etat à droite. En page simple, chaque feuillet est une page, et l'on
 * ne voit que son recto.
 *
 * Les angles ne passent pas par React : une boucle d'animation les pose
 * directement, au doigt comme au bouton, et React ne reprend la main qu'une
 * fois la page posée.
 */

const DUREE = 860;
const DUREE_PLANCHE = 1080;
const DUREE_RAFALE = 680;
const DECALAGE_RAFALE = 105;

const borne = (v, a, b) => Math.min(b, Math.max(a, v));
const adoucir = (t) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2);
const INTERACTIF = 'input, textarea, select, button, a, label, summary, [data-sans-geste]';

export const Livre = forwardRef(function Livre({
  feuillets,
  mode,
  etatInitial,
  largeurPage,
  hauteurPage,
  reduit,
  onDepart,
  onFin,
  etiquette,
  enTete,
}, ref) {
  const n = feuillets.length;
  const double = mode === 'double';
  const max = double ? n : n - 1;
  const [etat, setEtat] = useState(() => borne(etatInitial, 0, max));
  const etatRef = useRef(etat);
  const feuilles = useRef([]);
  const livreRef = useRef(null);
  const ombreRef = useRef(null);
  const anneauxRef = useRef(null);
  const anim = useRef(null);
  const suite = useRef(null);
  const geste = useRef(null);
  const clicBloque = useRef(false);
  const dims = useRef({ pw: largeurPage });
  dims.current.pw = largeurPage;

  const perspective = () => Math.round(dims.current.pw * 4.2);

  const poserAngle = useCallback((i, angle) => {
    const el = feuilles.current[i];
    if (!el) return;
    el.style.transform = `perspective(${perspective()}px) rotateY(${angle}deg)`;
    const levee = Math.sin((-angle * Math.PI) / 180);
    el.style.setProperty('--levee', levee.toFixed(3));
    if (!double) {
      // En page simple, la feuille tournée s'en va : on ne la voit pas passer à gauche de la reliure.
      el.style.opacity = angle < -92 ? String(Math.max(0, 1 - (-angle - 92) / 48)) : '1';
    }
  }, [double]);

  // Ce que l'on voit au repos : chaque feuillet à plat, d'un côté ou de l'autre, dans le bon ordre.
  const poser = useCallback((e) => {
    feuilles.current.forEach((el, i) => {
      if (!el) return;
      const tourne = i < e;
      poserAngle(i, tourne ? -180 : 0);
      el.style.zIndex = String(tourne ? 10 + i : 10 + 2 * n - i);
      el.style.visibility = !double && tourne ? 'hidden' : '';
    });
    if (ombreRef.current) ombreRef.current.style.opacity = '0';
    majDecalage(null, e);
  }, [n, double, poserAngle]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fermé, le classeur se centre sur sa couverture ; ouvert, sur sa reliure.
  function majDecalage(tweens, e = etatRef.current) {
    const fraction = (i) => {
      const tw = tweens?.find((t) => t.i === i);
      if (tw) return -tw.angle / 180;
      return i < e ? 1 : 0;
    };
    const anneaux = anneauxRef.current;
    if (!double) {
      if (anneaux) anneaux.style.opacity = '1';
      return;
    }
    const f0 = fraction(0);
    const fn = fraction(n - 1);
    const pw = dims.current.pw;
    const decalage = (-0.5 * (1 - f0) + 0.5 * fn) * pw;
    if (livreRef.current) livreRef.current.style.transform = `translateX(${decalage.toFixed(1)}px)`;
    if (anneaux) anneaux.style.opacity = String(borne(Math.min(f0, 1 - fn) * 1.6 - 0.3, 0, 1).toFixed(3));
  }

  // L'ombre que la feuille levée jette sur la page d'en dessous.
  function majOmbre(tweens) {
    const ombre = ombreRef.current;
    if (!ombre) return;
    let tw = null;
    for (const t of tweens) if (!tw || Math.abs(Math.sin(t.angle * Math.PI / 180)) > Math.abs(Math.sin(tw.angle * Math.PI / 180))) tw = t;
    if (!tw) { ombre.style.opacity = '0'; return; }
    const rad = (-tw.angle * Math.PI) / 180;
    const levee = Math.sin(rad);
    const pw = dims.current.pw;
    const droite = tw.angle > -90;
    const portee = Math.abs(Math.cos(rad)) * pw + levee * pw * 0.16;
    ombre.dataset.cote = droite ? 'droite' : 'gauche';
    ombre.style.width = `${Math.min(portee, pw).toFixed(1)}px`;
    ombre.style.opacity = (levee * 0.9).toFixed(3);
  }

  function majProfondeurs(tweens) {
    tweens.forEach((tw, k) => {
      const el = feuilles.current[tw.i];
      if (!el) return;
      const depart = tw.avant ? tw.angle > -90 : tw.angle < -90;
      el.style.zIndex = String(depart ? 100 - k : 150 + k);
      el.style.visibility = '';
    });
  }

  const valider = useCallback((cible) => {
    if (anim.current?.raf) cancelAnimationFrame(anim.current.raf);
    anim.current = null;
    etatRef.current = cible;
    poser(cible);
    setEtat(cible);
    onFin?.(cible);
    if (suite.current !== null) {
      const s = suite.current;
      suite.current = null;
      if (s !== cible) requestAnimationFrame(() => lancerRef.current(s));
    }
  }, [poser, onFin]);

  function jouer(tweens, fin) {
    const pas = (now) => {
      let encore = false;
      for (const tw of tweens) {
        const p = borne((now - tw.debut) / tw.duree, 0, 1);
        tw.angle = tw.de + (tw.a - tw.de) * adoucir(p);
        poserAngle(tw.i, tw.angle);
        if (p < 1) encore = true;
      }
      majProfondeurs(tweens);
      majOmbre(tweens);
      majDecalage(tweens);
      if (encore) anim.current.raf = requestAnimationFrame(pas);
      else fin();
    };
    anim.current = { tweens, raf: requestAnimationFrame(pas) };
  }

  const lancer = useCallback((demande) => {
    const de = etatRef.current;
    const cible = borne(demande, 0, max);
    if (anim.current) { suite.current = cible; return; }
    if (cible === de) return;
    onDepart?.(cible);
    if (reduit) {
      const livre = livreRef.current;
      livre?.classList.remove('livre--fondu');
      void livre?.offsetWidth;
      livre?.classList.add('livre--fondu');
      valider(cible);
      return;
    }
    const avant = cible > de;
    const indices = [];
    if (avant) for (let i = de; i < cible; i += 1) indices.push(i);
    else for (let i = de - 1; i >= cible; i -= 1) indices.push(i);
    const rafale = indices.length > 1;
    const t0 = performance.now();
    const tweens = indices.map((i, k) => ({
      i,
      avant,
      de: avant ? 0 : -180,
      a: avant ? -180 : 0,
      angle: avant ? 0 : -180,
      debut: t0 + (rafale ? k * DECALAGE_RAFALE : 0),
      duree: rafale ? DUREE_RAFALE : (feuillets[i]?.planche ? DUREE_PLANCHE : DUREE),
    }));
    jouer(tweens, () => valider(cible));
  }, [max, reduit, feuillets, onDepart, valider]); // eslint-disable-line react-hooks/exhaustive-deps

  const lancerRef = useRef(lancer);
  lancerRef.current = lancer;

  useImperativeHandle(ref, () => ({
    aller: (cible) => lancerRef.current(cible),
    suivant: () => lancerRef.current((suite.current ?? etatRef.current) + 1),
    precedent: () => lancerRef.current((suite.current ?? etatRef.current) - 1),
    etat: () => etatRef.current,
    enMouvement: () => !!anim.current,
  }), []);

  useLayoutEffect(() => { poser(etatRef.current); }, [poser, largeurPage, hauteurPage]);
  useEffect(() => () => { if (anim.current?.raf) cancelAnimationFrame(anim.current.raf); }, []);

  /* ───── Tourner au doigt (ou à la souris) : la feuille suit le geste ───── */

  function surAppui(e) {
    if (anim.current || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (e.target.closest(INTERACTIF)) return;
    geste.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, traces: [[e.timeStamp, e.clientX]], decide: null };
  }

  function surMouvement(e) {
    const g = geste.current;
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x0;
    const dy = e.clientY - g.y0;
    if (!g.decide) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.2) { geste.current = null; return; }
      const avant = dx < 0;
      const e0 = etatRef.current;
      if (avant ? e0 >= max : e0 <= 0) { geste.current = null; return; }
      if (double) {
        // On saisit la page qu'on tourne : celle de droite pour avancer, celle de gauche pour revenir.
        const r = livreRef.current.getBoundingClientRect();
        const reliure = r.left + r.width / 2;
        if (avant ? g.x0 < reliure : g.x0 > reliure) { geste.current = null; return; }
      }
      g.decide = { avant, i: avant ? e0 : e0 - 1, e0 };
      anim.current = { manuel: true };
      try { livreRef.current.setPointerCapture(e.pointerId); } catch { /* le pointeur est déjà parti */ }
    }
    const portee = (double ? 1.25 : 0.85) * dims.current.pw;
    const f = borne((g.decide.avant ? -dx : dx) / portee, 0, 1);
    const angle = g.decide.avant ? -180 * f : -180 + 180 * f;
    g.angle = angle;
    g.traces.push([e.timeStamp, e.clientX]);
    while (g.traces.length > 2 && e.timeStamp - g.traces[0][0] > 110) g.traces.shift();
    const tw = [{ i: g.decide.i, avant: g.decide.avant, angle }];
    poserAngle(g.decide.i, angle);
    majProfondeurs(tw);
    majOmbre(tw);
    majDecalage(tw);
  }

  function surRelache(e, annule = false) {
    const g = geste.current;
    geste.current = null;
    if (!g?.decide) return;
    clicBloque.current = true;
    setTimeout(() => { clicBloque.current = false; }, 60);
    const { avant, i, e0 } = g.decide;
    const angle = g.angle ?? (avant ? 0 : -180);
    const [t1, x1] = g.traces[0];
    const [t2, x2] = g.traces[g.traces.length - 1];
    const vitesse = t2 > t1 ? (x2 - x1) / (t2 - t1) : 0;
    const fait = avant ? -angle / 180 : (angle + 180) / 180;
    const lance = avant ? vitesse < -0.45 : vitesse > 0.45;
    const tourne = !annule && (fait > 0.42 || (lance && fait > 0.04));
    const cibleAngle = tourne === avant ? -180 : 0;
    const cible = tourne ? (avant ? e0 + 1 : e0 - 1) : e0;
    if (tourne) onDepart?.(cible);
    anim.current = null;
    const tw = [{ i, avant, de: angle, a: cibleAngle, angle, debut: performance.now(), duree: 180 + (520 * Math.abs(cibleAngle - angle)) / 180 }];
    jouer(tw, () => valider(cible));
  }

  function surClicCapture(e) {
    if (clicBloque.current) { e.preventDefault(); e.stopPropagation(); }
  }

  /* ───── Le rendu ───── */

  const visibles = new Set();
  if (double) {
    if (etat >= 1) visibles.add(`${etat - 1}:verso`);
    if (etat < n) visibles.add(`${etat}:recto`);
  } else {
    visibles.add(`${etat}:recto`);
  }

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
        ref={livreRef}
        className={`livre livre--${mode}${etat === 0 ? ' livre--ferme' : ''}${etat === max && double ? ' livre--dos' : ''}`}
        onPointerDown={surAppui}
        onPointerMove={surMouvement}
        onPointerUp={(e) => surRelache(e)}
        onPointerCancel={(e) => surRelache(e, true)}
        onClickCapture={surClicCapture}
      >
        {feuillets.map((f, i) => {
          const rectoVu = visibles.has(`${i}:recto`);
          const versoVu = visibles.has(`${i}:verso`);
          return (
            <div
              key={f.cle}
              ref={(el) => { feuilles.current[i] = el; }}
              className={`feuillet${f.planche ? ' feuillet--planche' : ''}`}
            >
              <div className={`face face--recto${f.recto.sombre ? ' face--sombre' : ''}`} aria-hidden={!rectoVu} {...(rectoVu ? {} : { inert: '' })}>
                <div className="face__page">{f.recto.contenu}</div>
                <span className="face__ombre" aria-hidden="true" />
              </div>
              <div className={`face face--verso${f.verso?.sombre ? ' face--sombre' : ''}`} aria-hidden={!versoVu} {...(versoVu ? {} : { inert: '' })}>
                <div className="face__page">{f.verso?.contenu}</div>
                <span className="face__ombre" aria-hidden="true" />
              </div>
              {/* Les intercalaires dépassent du feuillet et le suivent : à droite avant d'être tourné, à gauche après. */}
              {double && f.onglet && (
                <>
                  <Onglet onglet={f.onglet} cote="droite" cache={i < etat} actif={etat === i} onClick={() => lancer(i)} />
                  <Onglet onglet={f.onglet} cote="gauche" cache={i >= etat} actif={etat === i} onClick={() => lancer(i)} />
                </>
              )}
            </div>
          );
        })}
        <div ref={ombreRef} className="livre__ombre" aria-hidden="true" />
        <div ref={anneauxRef} className="livre__anneaux" aria-hidden="true">
          <i /><i /><i />
        </div>
      </div>
    </div>
  );
});

function Onglet({ onglet, cote, onClick, actif, cache }) {
  return (
    <button
      type="button"
      className={`onglet onglet--${cote}${actif ? ' onglet--actif' : ''}`}
      style={{ '--onglet': onglet.couleur, '--onglet-encre': onglet.encre, '--rang': onglet.rang }}
      onClick={onClick}
      aria-label={onglet.aide}
      aria-hidden={cache || undefined}
      tabIndex={cache ? -1 : undefined}
    >
      <span>{onglet.label}</span>
    </button>
  );
}
