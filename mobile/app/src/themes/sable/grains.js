/** Le sable qui vole. */
import { $, reduit } from './outils.js';

const cv = $('#grains'), cx = cv.getContext('2d');
let grains = [], grainsRaf = 0;
export function dimCanvas() { const r = window.devicePixelRatio || 1; cv.width = innerWidth * r; cv.height = innerHeight * r; cx.setTransform(r, 0, 0, r, 0, 0); }
dimCanvas();
const COULEURS = ['#D9B98C', '#C9A06E', '#E8D2AE', '#B98A58', '#A8441D', '#EBDCC2'];
function lancerGrains() {
  if (grainsRaf) return;
  (function pas() {
    cx.clearRect(0, 0, innerWidth, innerHeight);
    grains = grains.filter(function (g) { return g.v > 0; });
    grains.forEach(function (g) {
      if (g.d > 0) { g.d--; return; }
      g.x += g.vx; g.y += g.vy; g.vy += g.gr; g.vx *= .985; g.v--;
      cx.globalAlpha = Math.min(1, g.v / 22) * g.a;
      cx.fillStyle = g.c; cx.fillRect(g.x, g.y, g.s, g.s);
    });
    cx.globalAlpha = 1;
    if (grains.length) grainsRaf = requestAnimationFrame(pas); else { grainsRaf = 0; cx.clearRect(0, 0, innerWidth, innerHeight); }
  })();
}
export function souffle(r, dir) {
  if (reduit.matches) return;
  for (let i = 0; i < 220; i++) {
    const u = Math.random();
    grains.push({
      x: dir > 0 ? r.right - u * r.width * .9 : r.left + u * r.width * .9, y: r.top + Math.random() * r.height,
      vx: -dir * (3 + Math.random() * 7), vy: (Math.random() - .6) * 1.2, gr: .02 + Math.random() * .03,
      s: Math.random() < .2 ? 2.4 : 1.5, c: COULEURS[i % COULEURS.length], a: .55 + Math.random() * .45,
      v: 26 + Math.random() * 30, d: Math.floor(u * 22)
    });
  }
  lancerGrains();
}
export function poussiere(x, y, n) {
  if (reduit.matches) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = 1.2 + Math.random() * 3.2;
    grains.push({ x: x + Math.cos(a) * 30, y: y + Math.sin(a) * 30, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .7 - .4, gr: .06, s: Math.random() < .3 ? 2.4 : 1.6, c: COULEURS[i % COULEURS.length], a: .8, v: 22 + Math.random() * 18, d: 0 });
  }
  lancerGrains();
}

/** Le sable retenu par une stèle qui sort de terre : deux filets, le long de ses arêtes. */
export function ruisseler(gauche, droite, sol) {
  if (reduit.matches) return;
  for (let i = 0; i < 56; i++) {
    const v = 16 + Math.random() * 18;
    grains.push({
      x: (i % 2 ? droite + 1 : gauche - 3) + (Math.random() - .5) * 5, y: sol - 34 - Math.random() * 56,
      vx: (i % 2 ? .22 : -.22) + (Math.random() - .5) * .3, vy: .5 + Math.random() * .8, gr: .07,
      s: Math.random() < .25 ? 2.2 : 1.4, c: COULEURS[i % 4], a: .9, v: v, d: Math.floor(Math.random() * 20)
    });
  }
  lancerGrains();
}
