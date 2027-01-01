/** La page qui se tourne en pixels. */
import { $, reduced } from '../outils.js';
import { pageInfo, pages, state } from '../donnees.js';
import { cur, hashOf } from '../adresse.js';
import { bump, paintBinder } from './pochettes.js';

// Tourner la page : l'image se défait en pixels dans le sens du geste,
// une traînée de phosphore en tête, puis la nouvelle page se recompose.
let finir = null; // termine d'un coup la page qui se tourne
export function turn(delta, target) {
  if (cur.name !== 'classeur') return;
  // Un second appui n'attend pas l'animation, et ne se perd pas : la première page se pose aussitôt.
  if (finir) finir();
  const n = target || cur.page + delta;
  if (n < 1 || n > pages()) { bump(delta); return; }
  if (n === cur.page) return;
  const dir = n > cur.page ? 1 : -1;
  cur.page = n;
  cur.key = 'classeur/' + n;
  history.replaceState(history.state, '', hashOf(cur, cur.q));
  KB.effet('page');
  const celebrate = state.mark && pageInfo(n).status === 'complete';
  const pk = $('#pockets');
  if (reduced() || !pk) { paintBinder(n, false); return; }
  finir = pixelWipe(pk, dir, function () { paintBinder(n, celebrate); }, function () { finir = null; });
}

function pixelWipe(el, dir, swap, done) {
  const rect = el.getBoundingClientRect();
  const cv = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(rect.width * dpr); cv.height = Math.round(rect.height * dpr);
  cv.className = 'px-wipe';
  cv.setAttribute('aria-hidden', 'true');
  el.appendChild(cv);
  const ctx = cv.getContext('2d');
  const cell = 12, cols = Math.ceil(rect.width / cell), rows = Math.ceil(rect.height / cell);
  const order = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const fx = x / Math.max(1, cols - 1);
    // Page suivante : la nouvelle page arrive par la droite, comme le doigt qui la pousse.
    order.push({ x: x, y: y, t: (dir > 0 ? 1 - fx : fx) * 0.72 + Math.random() * 0.28 });
  }
  const TRAIL = 0.1, D1 = 190, D2 = 230;
  function paint(p, covering) {
    ctx.clearRect(0, 0, cv.width, cv.height);
    order.forEach(function (o) {
      const inside = o.t < p;
      const edge = o.t >= p - TRAIL && o.t < p;
      let fill = null;
      if (covering) {
        if (edge) fill = o.y % 2 ? '#52e5ff' : '#ff5ccf';
        else if (inside) fill = o.y % 2 ? '#0b0e1d' : '#0e1226';
      } else {
        if (edge) fill = o.y % 2 ? '#ff5ccf' : '#52e5ff';
        else if (!inside) fill = o.y % 2 ? '#0b0e1d' : '#0e1226';
      }
      if (!fill) return;
      ctx.fillStyle = fill;
      ctx.fillRect(Math.floor(o.x * cell * dpr), Math.floor(o.y * cell * dpr), Math.ceil(cell * dpr), Math.ceil(cell * dpr));
    });
  }
  let t0 = performance.now(), phase = 1;
  function fin() {
    if (!phase) return;
    if (phase === 1) swap();
    phase = 0;
    cv.remove();
    done();
  }
  function frame(now) {
    if (!phase) return;
    if (phase === 1) {
      const p = Math.min(1 + TRAIL, (now - t0) / D1 * (1 + TRAIL));
      paint(p, true);
      if (p >= 1 + TRAIL) { swap(); el.appendChild(cv); phase = 2; t0 = now; }
      requestAnimationFrame(frame);
    } else {
      const q = Math.min(1 + TRAIL, (now - t0) / D2 * (1 + TRAIL));
      paint(q, false);
      if (q >= 1 + TRAIL) { fin(); return; }
      requestAnimationFrame(frame);
    }
  }
  requestAnimationFrame(frame);
  return fin;
}
