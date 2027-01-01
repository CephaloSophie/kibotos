/** Tourner la page : une vague balaie la vitre, la nouvelle page apparaît derrière son écume. */
import { $, $$, clamp, mvtReduit } from '../outils.js';
import { htmlPoches } from './vitre.js';

let tour = null;
export function finirTour() {
  if (!tour) return;
  cancelAnimationFrame(tour.raf);
  tour.ancien.remove();
  tour.neuf.classList.remove('poches--neuve');
  tour.neuf.style.clipPath = '';
  tour.svg.remove();
  tour = null;
}

export function vagueTourne(vitre, page, dir) {
  finirTour();
  const ancien = $('.poches', vitre);
  const tmp = document.createElement('div'); tmp.innerHTML = htmlPoches(page);
  const neuf = tmp.firstChild;
  if (mvtReduit.matches) { ancien.replaceWith(neuf); return; }
  neuf.classList.add('poches--neuve');
  neuf.style.clipPath = 'inset(0 0 0 100%)';
  vitre.appendChild(neuf);
  const W = vitre.clientWidth, H = vitre.clientHeight, A = 12, N = 22;
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('class', 'vague-page'); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = '<defs><linearGradient id="g-lavis" x1="' + (dir > 0 ? 0 : 1) + '" x2="' + (dir > 0 ? 1 : 0) + '" y1="0" y2="0"><stop offset="0" stop-color="#F3FBF9" stop-opacity=".55"/><stop offset="1" stop-color="#7EF0E2" stop-opacity="0"/></linearGradient></defs>' +
    '<path class="lavis"/><path class="ecume2"/><path class="ecume1"/>' +
    Array.apply(null, Array(9)).map(function () { return '<circle r="' + (1.5 + Math.random() * 3).toFixed(1) + '" data-y="' + Math.random().toFixed(3) + '" data-o="' + (Math.random() * 20).toFixed(1) + '"/>'; }).join('');
  vitre.appendChild(svg);
  const lavis = $('.lavis', svg), e1 = $('.ecume1', svg), e2 = $('.ecume2', svg), ronds = $$('circle', svg);
  const t0 = performance.now(), dur = 780;
  tour = { ancien: ancien, neuf: neuf, svg: svg, raf: 0 };
  (function img(t) {
    if (!tour) return;
    const k = clamp((t - t0) / dur, 0, 1), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    const x0 = dir > 0 ? (W + 3 * A) + (-W - 6 * A) * e : -3 * A + (W + 6 * A) * e;
    const front = [];
    let clip = [];
    for (let i = 0; i <= N; i++) {
      const y = H * i / N, x = x0 + A * Math.sin(i / N * Math.PI * 3 + k * 9) + A * .5 * Math.sin(i / N * Math.PI * 7 - k * 5);
      front.push([x, y]);
    }
    const bord = dir > 0 ? W + 60 : -60;
    clip = front.map(function (p) { return p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px'; });
    clip.push(bord + 'px ' + (H + 20) + 'px', bord + 'px -20px');
    clip.unshift(front[0][0].toFixed(1) + 'px -20px');
    clip.splice(front.length + 1, 0, front[N][0].toFixed(1) + 'px ' + (H + 20) + 'px');
    neuf.style.clipPath = 'polygon(' + clip.join(',') + ')';
    const dFront = 'M' + front.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L');
    e1.setAttribute('d', dFront);
    e2.setAttribute('d', 'M' + front.map(function (p) { return (p[0] + dir * 11).toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L'));
    const back = front.slice().reverse().map(function (p) { return (p[0] + dir * 46).toFixed(1) + ' ' + p[1].toFixed(1); });
    lavis.setAttribute('d', dFront + ' L' + back.join(' L') + ' Z');
    ronds.forEach(function (c) {
      const yy = +c.dataset.y * H; c.setAttribute('cy', yy.toFixed(1));
      c.setAttribute('cx', (x0 + dir * (6 + +c.dataset.o) + A * Math.sin(yy / H * Math.PI * 3 + k * 9)).toFixed(1));
    });
    svg.style.opacity = String(k > .85 ? (1 - k) / .15 : 1);
    if (k < 1) tour.raf = requestAnimationFrame(img); else finirTour();
  })(t0);
}
