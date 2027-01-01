/** Tourner le cadran au doigt, au clavier. */
import { $, mod } from './outils.js';
import { N_H, PAS } from './heures.js';
import { animerRot, cad, choisirHeure, elCadran, elPlateau, elVoile, fermerCadran, heureMidi, ouvrirCadran, placer } from './cadran.js';

// Le moyeu du cadran est le centre du soleil : on le lit sur la page, zone sûre comprise.
function centre() { const r = $('#soleil').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
function angleDe(e, c) { return Math.atan2(c.y - e.clientY, e.clientX - c.x) * 180 / Math.PI; }
elPlateau.addEventListener('pointerdown', function (e) {
  if (!e.target.closest('.disque, .heure')) return;
  const c = centre();
  cad.drag = { id: e.pointerId, a0: angleDe(e, c), rot0: cad.rot, x0: e.clientX, y0: e.clientY, bouge: false, cible: e.target.closest('.heure'), c: c };
  cancelAnimationFrame(cad.rotRaf);
  try { elPlateau.setPointerCapture(e.pointerId); } catch (err) { /* certains navigateurs refusent : sans gravité */ }
  e.preventDefault();
});
elPlateau.addEventListener('pointermove', function (e) {
  const d = cad.drag;
  if (!d || d.id !== e.pointerId) return;
  if (!d.bouge && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 9) {
    d.bouge = true; elCadran.classList.add('tourne-en-cours');
    if (!cad.ouvert) ouvrirCadran();
  }
  if (d.bouge) {
    let da = angleDe(e, d.c) - d.a0;
    if (da > 180) da -= 360; if (da < -180) da += 360;
    const avant = heureMidi();
    cad.rot = d.rot0 + da;
    placer();
    if (heureMidi() !== avant && navigator.vibrate) { try { navigator.vibrate(6); } catch (err) { /* rien */ } }
  }
});
function finDrag(e) {
  const d = cad.drag;
  if (!d || d.id !== e.pointerId) return;
  cad.drag = null; elCadran.classList.remove('tourne-en-cours');
  if (!d.bouge) {
    if (!cad.ouvert) ouvrirCadran();
    else if (d.cible) choisirHeure(+d.cible.dataset.h);
    return;
  }
  const k = Math.round(cad.rot / PAS);
  animerRot(k * PAS, 200, function () { choisirHeure(mod(k, N_H)); });
}
elPlateau.addEventListener('pointerup', finDrag);
elPlateau.addEventListener('pointercancel', function (e) { if (cad.drag && cad.drag.id === e.pointerId) { cad.drag = null; animerRot(Math.round(cad.rot / PAS) * PAS, 200); } });
elPlateau.addEventListener('keydown', function (e) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    const h = e.target.closest('.heure');
    if (!cad.ouvert) ouvrirCadran(false, true); else choisirHeure(h ? +h.dataset.h : heureMidi());
  }
});
elVoile.addEventListener('click', function () { fermerCadran(); });
$('#soleil').addEventListener('click', function () { fermerCadran(true); location.hash = '#/ajout'; });
