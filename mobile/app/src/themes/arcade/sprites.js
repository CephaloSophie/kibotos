/** Les dessins deviennent des symboles SVG ; le logo. */
import { $ } from './outils.js';
import { PIX, runs } from './pixels.js';

export function buildSprite() {
  let out = '';
  Object.keys(PIX).forEach(function (name) {
    const rows = PIX[name];
    out += '<symbol id="i-' + name + '" viewBox="0 0 16 16">' +
      '<path d="' + runs(rows, '+') + '" fill="currentColor" opacity=".42"/>' +
      '<path d="' + runs(rows, '*') + '" style="fill:var(--ic2,currentColor)"/>' +
      '<path d="' + runs(rows, '#') + '" fill="currentColor"/></symbol>';
  });
  $('#sprite').innerHTML = out;
}
export const ic = function (name, cls) {
  return '<svg class="ic ' + (cls || '') + '" aria-hidden="true" focusable="false"><use href="#i-' + name + '"/></svg>';
};

const GLYPHS = {
  K: ['XX..XX', 'XX.XX.', 'XXXX..', 'XXX...', 'XXXX..', 'XX.XX.', 'XX..XX'],
  I: ['XX', 'XX', 'XX', 'XX', 'XX', 'XX', 'XX'],
  B: ['XXXXX.', 'XX..XX', 'XX..XX', 'XXXXX.', 'XX..XX', 'XX..XX', 'XXXXX.'],
  O: ['.XXXX.', 'XX..XX', 'XX..XX', 'XX..XX', 'XX..XX', 'XX..XX', '.XXXX.'],
  T: ['XXXXXX', '..XX..', '..XX..', '..XX..', '..XX..', '..XX..', '..XX..'],
  S: ['.XXXXX', 'XX....', 'XX....', '.XXXX.', '....XX', '....XX', 'XXXXX.'],
};
export function logoSVG() {
  const word = ['K', 'I', 'B', 'Ô', 'T', 'O', 'S'];
  const H = 10;
  let x = 0;
  const cells = [], hat = [];
  word.forEach(function (ch, i) {
    const g = GLYPHS[ch === 'Ô' ? 'O' : ch];
    const w = g[0].length;
    g.forEach(function (row, y) { for (let c = 0; c < w; c++) if (row[c] === 'X') cells.push([x + c, y + 3]); });
    if (ch === 'Ô') { hat.push([x + 2, 0], [x + 3, 0], [x + 1, 1], [x + 4, 1]); }
    x += w + (i < word.length - 1 ? 1 : 0);
  });
  const W = x;
  const bands = ['#fff6c8', '#ffe27a', '#ffd23f', '#ffb347', '#ff8a5c', '#ff6aa0', '#ff5ccf'];
  const shadow = cells.concat(hat).map(function (p) { return 'M' + (p[0] + 1) + ' ' + (p[1] + 1) + 'h1v1h-1z'; }).join('');
  const body = bands.map(function (col, b) {
    const d = cells.filter(function (p) { return p[1] === b + 3; }).map(function (p) { return 'M' + p[0] + ' ' + p[1] + 'h1v1h-1z'; }).join('');
    return '<path d="' + d + '" fill="' + col + '"/>';
  }).join('');
  const hats = hat.map(function (p) { return 'M' + p[0] + ' ' + p[1] + 'h1v1h-1z'; }).join('');
  return '<svg class="logo-svg" viewBox="0 0 ' + (W + 1) + ' ' + (H + 1) + '" shape-rendering="crispEdges" aria-hidden="true">' +
    '<path d="' + shadow + '" fill="#3b1163"/>' + body + '<path d="' + hats + '" fill="#52e5ff"/></svg>';
}
