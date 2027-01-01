/** Les caustiques, les bulles, la sonde, les vagues, et les messages. */
import { $, clamp, mvtReduit } from './outils.js';
import { fmtProf } from './lieux.js';

export function texturerCaustiques() {
  try {
    const N = 192, cv = document.createElement('canvas'); cv.width = cv.height = N;
    const ctx = cv.getContext('2d'), im = ctx.createImageData(N, N), T = Math.PI * 2 / N, d = im.data;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const u = x * T, v = y * T;
        const f = Math.sin(2 * u + 1.7 * Math.sin(3 * v + 0.5)) + Math.sin(3 * v + 1.3 * Math.sin(2 * u + 1.1)) + 0.6 * Math.sin(u + 2 * v + Math.sin(3 * u - v));
        const g = Math.abs(Math.sin(f * 1.9));
        const a = Math.pow(1 - g, 6);
        const k = (y * N + x) * 4;
        d[k] = 235; d[k + 1] = 255; d[k + 2] = 252; d[k + 3] = Math.round(a * 255);
      }
    }
    ctx.putImageData(im, 0, 0);
    document.documentElement.style.setProperty('--caustiques', 'url(' + cv.toDataURL('image/png') + ')');
  } catch (e) { /* sans caustiques, la mer reste belle */ }
}

export function peuplerMer() {
  const vie = $('.mer__vie');
  let h = '';
  for (let i = 0; i < 18; i++) {
    const s = 3 + Math.random() * 9;
    h += '<span style="left:' + (Math.random() * 100).toFixed(1) + '%;width:' + s.toFixed(1) + 'px;height:' + s.toFixed(1) + 'px;--dur:' + (11 + Math.random() * 14).toFixed(1) + 's;--del:-' + (Math.random() * 20).toFixed(1) + 's;--dx:' + (Math.random() * 40 - 20).toFixed(0) + 'px"></span>';
  }
  vie.innerHTML = h;
}

export function bullesPlongee(descend) {
  if (mvtReduit.matches) return;
  const c = document.createElement('div');
  c.className = 'plongee' + (descend ? '' : ' plongee--remonte');
  let h = '';
  for (let i = 0; i < 22; i++) {
    const s = 5 + Math.random() * 16;
    h += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;width:' + s.toFixed(0) + 'px;height:' + s.toFixed(0) + 'px;--d:' + (700 + Math.random() * 500).toFixed(0) + 'ms;--w:' + (Math.random() * 260).toFixed(0) + 'ms;--x:' + (Math.random() * 60 - 30).toFixed(0) + 'px"></i>';
  }
  c.innerHTML = h;
  document.body.appendChild(c);
  setTimeout(function () { c.remove(); }, 1500);
}

export function animerSonde(el, de, a) {
  const m = $('.sonde__m', el);
  if (!m || de === a || mvtReduit.matches) return;
  const t0 = performance.now(), dur = 760;
  (function pas(t) {
    const k = clamp((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 3);
    m.textContent = fmtProf(Math.round(de + (a - de) * e));
    if (k < 1) requestAnimationFrame(pas);
  })(t0);
}

function vague(w, base, amp, lambda, ferme, h) {
  const pts = [];
  for (let x = 0; x <= w + lambda; x += 8) {
    const th = 2 * Math.PI * x / lambda;
    const c = Math.pow((1 + Math.cos(th)) / 2, 1.5) * 2 - 1;
    pts.push(x + ' ' + (base - amp * c).toFixed(2));
  }
  let d = 'M' + pts.join(' L');
  if (ferme) d += ' L' + (w + lambda) + ' ' + h + ' L0 ' + h + ' Z';
  return d;
}
export function dessinerVagues() {
  const vb = $('.maree__vague');
  $('.vague-fond', vb).setAttribute('d', vague(1200, 24, 8, 300, true, 60));
  $('.vague-avant', vb).setAttribute('d', vague(1200, 30, 7, 200, true, 60));
  $('.vague-ecume', vb).setAttribute('d', vague(1200, 30, 7, 200, false));
  const cr = $('.maree__crete');
  $('.crete-fond', cr).setAttribute('d', vague(1200, 22, 12, 300, true, 60));
  $('.crete-avant', cr).setAttribute('d', vague(1200, 30, 10, 200, true, 60));
  $('.crete-ecume', cr).setAttribute('d', vague(1200, 30, 10, 200, false));
}

let bulleTimer;
export function bulle(msg) {
  const b = $('#bulle-info');
  b.textContent = msg;
  b.classList.add('vue');
  clearTimeout(bulleTimer);
  bulleTimer = setTimeout(function () { b.classList.remove('vue'); }, 2600);
}
