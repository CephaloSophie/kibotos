/** Les cachets de cire, tracés à la main. */
// Contour au crayon : un rectangle à main levée, légèrement repassé — chaque pochette a le sien.
export function contour(i) {
  let s = (i * 7919) % 233280;
  function r(k) { s = (s * 9301 + 49297) % 233280; return ((s / 233280) - 0.5) * k; }
  function f(n) { return n.toFixed(2); }
  const a = 1.6, b = 61.4, h = 1.6, v = 86.4, c = 3.4;
  const d1 = 'M' + f(a + c + 1) + ' ' + f(h + r(.7)) + 'L' + f(b - c) + ' ' + f(h + r(.9)) + 'Q' + b + ' ' + h + ' ' + f(b + r(.6)) + ' ' + f(h + c) +
    'L' + f(b + r(.9)) + ' ' + f(v - c) + 'Q' + b + ' ' + v + ' ' + f(b - c) + ' ' + f(v + r(.6)) +
    'L' + f(a + c) + ' ' + f(v + r(.9)) + 'Q' + a + ' ' + v + ' ' + f(a + r(.6)) + ' ' + f(v - c) +
    'L' + f(a + r(.9)) + ' ' + f(h + c) + 'Q' + a + ' ' + h + ' ' + f(a + c + 2.4) + ' ' + f(h + r(.5));
  const d2 = 'M' + f(a + 9 + r(3)) + ' ' + f(h - .7) + 'L' + f(b - 5 + r(3)) + ' ' + f(h + .6) +
    'M' + f(b + .7) + ' ' + f(h + 12 + r(4)) + 'L' + f(b - .4) + ' ' + f(v - 16 + r(4));
  const hach = 'M49 85L60 74M53 85.6L61 77.6M56.6 86L61.3 81.3';
  return '<svg class="crayon" viewBox="0 0 63 88" preserveAspectRatio="none" aria-hidden="true"><path d="' + d1 + '"/><path d="' + d2 + '" opacity=".6"/><path class="hachure" d="' + hach + '"/></svg>';
}

export const BANDES = '<span class="bande b1"></span><span class="bande b2"></span>';

export function cachet(p) {
  const id = 'arc-' + p + '-' + Math.floor(Math.random() * 1e6);
  const pet = [0, 72, 144, 216, 288].map(function (r, i) {
    return '<path class="pet" style="--r:' + r + 'deg;--i:' + i + ';transform:rotate(' + r + 'deg)" d="M41 41C38.4 37.2 38.6 32 41 29.4C43.4 32 43.6 37.2 41 41Z"/>';
  }).join('');
  return '<div class="cachet" aria-hidden="true"><svg viewBox="0 0 82 82">' +
    '<defs><path id="' + id + '" d="M12 41a29 29 0 1 1 58 0a29 29 0 1 1 -58 0"/></defs>' +
    '<g class="marque"><circle class="anneau" cx="41" cy="41" r="38.5"/><circle class="anneau2" cx="41" cy="41" r="22"/>' +
    '<text><textPath href="#' + id + '" textLength="176" lengthAdjust="spacing">PLANCHE COMPLÈTE · HERBIER ·</textPath></text></g>' +
    '<path class="tigelle" d="M41 41C41.4 47 40.2 52 37.6 57.6M40.6 50C37.6 49.6 35.8 47.6 35.6 45"/>' + pet +
    '<circle class="pistil" cx="41" cy="41" r="2.6"/></svg></div>';
}
