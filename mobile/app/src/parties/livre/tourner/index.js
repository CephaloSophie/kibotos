/* Kibôtos mobile — le moteur du grand classeur : la feuille suit le doigt, la vue s'agrandit.
   KBLivreTourner(scene, album, { avance(sens) → { recto, verso } | null, fini(sens), toucher(el), vide(),
   appui(el, point), porter(point, e), deposer(e, bouge), point(x, y), deux(), duree(), pas(), presse() }) ;
   il ne sait rien des cartes. */
import { loupe } from './loupe.js';

const SEUIL = 9, APPUI = 480, ARRET = 80;

window.KBLivreTourner = function (scene, album, o) {
  let attente = 0;
  const doigts = new Map();
  let depart = null, tour = null, pince = null, dernier = null, minuteurAppui = 0;
  const calme = window.matchMedia('(prefers-reduced-motion: reduce)');

  /** Le classeur peut s'être tourné d'un quart de tour : le doigt, lui, reste dans le repère de l'écran. */
  function point(e) { return o.point(e.clientX, e.clientY); }
  const vue = loupe(scene, album, point);

  function poserAngle(t) {
    tour.t = t;
    // Un thème peut faire passer la page en quelques images, comme un vieux jeu (--pas).
    if (o.pas()) t = Math.round(t * o.pas()) / o.pas();
    // Vers l'avant la feuille part de la droite ; en arrière, elle revient de la gauche.
    const a = tour.sens > 0 ? t : 1 - t;
    // Une page seule n'a rien à montrer de l'autre côté : elle s'efface dès qu'elle a passé la reliure.
    tour.el.style.transform = 'rotateY(' + (-a * (o.deux() ? 180 : 112)).toFixed(2) + 'deg)';
    tour.el.style.setProperty('--tour', a.toFixed(3));
    album.style.setProperty('--ombre', Math.sin(Math.PI * a).toFixed(3));
  }
  function commencer(sens) {
    const faces = o.avance(sens);
    if (!faces) return false;
    const el = document.createElement('div');
    el.className = 'feuille';
    el.innerHTML = '<div class="feuille__face feuille__face--recto"></div><div class="feuille__face feuille__face--verso"></div>';
    el.firstChild.appendChild(faces.recto);
    el.lastChild.appendChild(faces.verso);
    album.appendChild(el);
    album.classList.add('album--tourne');
    tour = { sens: sens, el: el, t: 0, faces: faces };
    poserAngle(0);
    return true;
  }
  function finir(oui) {
    const t = tour;
    cancelAnimationFrame(t.image);
    tour = null;
    t.el.remove();
    album.classList.remove('album--tourne');
    album.style.removeProperty('--ombre');
    o.fini(oui ? t.sens : 0, t.sens);
  }
  /** De l'angle où elle est jusqu'au bout, ou jusqu'à sa place. */
  function lacher(oui, vite) {
    const t = tour, de = t.t, vers = oui ? 1 : 0, duree = (vite || o.duree()) * Math.max(0.35, Math.abs(vers - de));
    let debut = null;
    if (calme.matches) { finir(oui); return; }
    t.vers = oui;
    function pas(temps) {
      if (tour !== t) return;
      if (debut === null) debut = temps;
      const p = Math.min(1, (temps - debut) / duree), doux = 1 - Math.pow(1 - p, 3);
      poserAngle(de + (vers - de) * doux);
      if (p < 1) t.image = requestAnimationFrame(pas);
      else finir(oui);
    }
    t.image = requestAnimationFrame(pas);
  }
  /** Un geste pendant qu'une feuille retombe : elle se pose aussitôt, la suivante part. */
  function conclure() { if (tour) finir(tour.vers !== undefined ? tour.vers : tour.t > 0.5); }
  function tourner(sens, vite) {
    conclure();
    if (!commencer(sens)) { buter(sens); return false; }
    lacher(true, vite);
    return true;
  }
  function buter(sens) {
    if (calme.matches) return;
    album.animate([{ transform: 'none' }, { transform: 'translateX(' + (-14 * sens) + 'px)' }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
  }

  function pocheSous(e) { return e.target.closest ? e.target.closest('[data-poche]') : null; }
  scene.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button) return;
    const p = point(e);
    doigts.set(e.pointerId, p);
    clearTimeout(minuteurAppui);
    if (doigts.size === 2) {
      if (tour) finir(false);
      const d = Array.from(doigts.values());
      pince = { ecart: Math.hypot(d[0].x - d[1].x, d[0].y - d[1].y), k: vue.echelle() };
      depart = null;
      return;
    }
    const poche = pocheSous(e);
    depart = { x: p.x, y: p.y, px: p.x, py: p.y, t: e.timeStamp, poche: poche, vx: 0, der: p.x, dert: e.timeStamp };
    if (poche) minuteurAppui = setTimeout(function () { if (depart && !depart.geste) { depart.geste = 'porte'; scene.setPointerCapture(e.pointerId); o.appui(poche, p); } }, APPUI);
  });
  scene.addEventListener('pointermove', function (e) {
    if (!doigts.has(e.pointerId)) return;
    const p = point(e);
    doigts.set(e.pointerId, p);
    if (pince && doigts.size === 2) {
      const d = Array.from(doigts.values());
      vue.agrandir(pince.k * Math.hypot(d[0].x - d[1].x, d[0].y - d[1].y) / pince.ecart, { x: (d[0].x + d[1].x) / 2, y: (d[0].y + d[1].y) / 2 });
      return;
    }
    if (!depart) return;
    const dx = p.x - depart.x, dy = p.y - depart.y;
    if (!depart.geste) {
      if (Math.hypot(dx, dy) < SEUIL) return;
      clearTimeout(minuteurAppui);
      scene.setPointerCapture(e.pointerId);
      depart.geste = vue.agrandie() ? 'glisse' : Math.abs(dx) > Math.abs(dy) ? 'tourne' : 'rien';
      if (depart.geste === 'tourne') { conclure(); if (!commencer(dx < 0 ? 1 : -1)) depart.geste = 'bute'; }
    }
    if (e.timeStamp > depart.dert) depart.vx = (p.x - depart.der) / (e.timeStamp - depart.dert);
    depart.der = p.x;
    depart.dert = e.timeStamp;
    if (depart.geste === 'porte') { depart.bouge = depart.bouge || Math.hypot(dx, dy) > SEUIL; if (depart.bouge) o.porter(p, e); return; }
    if (depart.geste === 'glisse') { vue.glisser(p.x - depart.px, p.y - depart.py); depart.px = p.x; depart.py = p.y; }
    if (depart.geste === 'tourne' && tour) poserAngle(Math.max(0, Math.min(1, -dx * tour.sens / (album.offsetWidth * (o.deux() ? 0.72 : 1)))));
    if (depart.geste === 'bute') album.style.transform = 'translateX(' + (dx * 0.14).toFixed(1) + 'px)';
  });
  function lever(e) {
    if (!doigts.delete(e.pointerId)) return;
    clearTimeout(minuteurAppui);
    if (pince) { if (!doigts.size) { pince = null; depart = null; } return; }
    const g = depart;
    depart = null;
    if (!g) return;
    if (g.geste === 'tourne' && tour) {
      // Un doigt resté immobile n'a plus d'élan : sa dernière vitesse ne compte plus.
      const elan = e.timeStamp - g.dert < ARRET ? g.vx * -tour.sens : 0;
      lacher(e.type !== 'pointercancel' && (tour.t > 0.32 || elan > 0.35));
      return;
    }
    if (g.geste === 'porte') { o.deposer(e, !!g.bouge && e.type !== 'pointercancel'); return; }
    if (g.geste === 'bute') { album.style.transform = ''; return; }
    if (g.geste || e.type === 'pointercancel') return;
    const p = point(e);
    // Deux touchers au même endroit agrandissent ; quand on range, chacun compte pour lui-même.
    if (!o.presse() && dernier && e.timeStamp - dernier.t < 280 && Math.hypot(p.x - dernier.x, p.y - dernier.y) < 40) { dernier = null; clearTimeout(attente); vue.agrandir(vue.agrandie() ? 1 : 2.3, p); return; }
    dernier = { t: e.timeStamp, x: p.x, y: p.y };
    // Un toucher attend de savoir s'il n'était pas le premier de deux.
    attente = setTimeout(function () { if (g.poche) o.toucher(g.poche); else o.vide(); }, o.presse() ? 0 : 200);
  }
  scene.addEventListener('pointerup', lever);
  scene.addEventListener('pointercancel', lever);
  scene.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  scene.addEventListener('wheel', function (e) {
    e.preventDefault();
    if (e.ctrlKey) vue.agrandir(vue.echelle() * Math.exp(-e.deltaY / 200), point(e));
  }, { passive: false });

  return {
    tourner: tourner,
    conclure: conclure,
    enCours: function () { return !!tour; },
    vueEntiere: vue.entiere,
    agrandie: vue.agrandie
  };
};
