/** Glisser depuis le foyer et relâcher sur une flamme. */
import { $ } from './outils.js';
import { S } from './donnees.js';
import { forge, hub, navEl } from './page.js';
import { activateFlame, closeForge, openForge, pickFlame, setHot, setStage } from './foyer.js';

// Le geste : on presse le foyer, les flammes montent ; on glisse vers l'une d'elles et on relâche.
let G = null;
hub.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  G = { id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false, wasOpen: S.forge, stage: forge.dataset.stage };
  try { hub.setPointerCapture(e.pointerId); } catch (err) { /* capture refusée : le geste reste un simple toucher */ }
  if (!S.forge) openForge('flammes');
});
hub.addEventListener('pointermove', (e) => {
  if (!G || e.pointerId !== G.id) return;
  if (Math.hypot(e.clientX - G.x0, e.clientY - G.y0) > 14) G.moved = true;
  if (G.moved && forge.dataset.stage === 'flammes') setHot(pickFlame(e.clientX, e.clientY));
});
hub.addEventListener('pointerup', (e) => {
  if (!G || e.pointerId !== G.id) return;
  const g = G; G = null;
  S.skipClick = true;
  clearTimeout(S.skipTimer);
  S.skipTimer = setTimeout(() => { S.skipClick = false; }, 450);
  S.kbd = false;
  if (g.moved) { const f = pickFlame(e.clientX, e.clientY); setHot(null); if (f) activateFlame(f); return; }
  if (g.wasOpen) { if (g.stage === 'atelier') setStage('flammes'); else closeForge(); }
});
hub.addEventListener('pointercancel', () => { G = null; setHot(null); });
hub.addEventListener('click', () => {
  if (S.skipClick) { S.skipClick = false; return; }
  S.kbd = true;
  if (!S.forge) { openForge('flammes'); const p = $('.plate', navEl); if (p) p.focus(); }
  else if (forge.dataset.stage === 'atelier') setStage('flammes');
  else closeForge();
});
