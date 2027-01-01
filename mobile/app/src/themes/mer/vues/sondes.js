/** Les relevés de l'accueil : échelle, isobathes, sondages. */
export function echelleSVG(v, total) {
  const y = function (val) { return 228 - val / total * 218; };
  let h = '<svg class="echelle" viewBox="0 0 86 236" role="img" aria-label="Échelle de marée : ' + v + ' cartes différentes sur ' + total + '">';
  h += '<defs><clipPath id="clip-eau"><rect x="0" y="' + (y(v) - 6).toFixed(1) + '" width="86" height="300"/></clipPath>' +
    '<linearGradient id="g-eau-ech" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B5A7E" stop-opacity=".34"/><stop offset="1" stop-color="#0B5A7E" stop-opacity=".08"/></linearGradient>' +
    '<linearGradient id="g-eau-bord" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".18" stop-color="#fff"/><stop offset=".82" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<mask id="m-eau-ech"><rect x="0" y="0" width="86" height="240" fill="url(#g-eau-bord)"/></mask></defs>';
  h += '<rect class="planche" x="30" y="6" width="28" height="224" rx="2"/>';
  for (let k = 0; k < total; k += 10) {
    const gauche = (k / 10) % 2 === 0, x0 = gauche ? 31.5 : 44, w = 12.5, u = 218 / total;
    h += '<rect class="marque-e" x="' + (gauche ? x0 : x0 + w - 2.4) + '" y="' + y(k + 5).toFixed(1) + '" width="2.4" height="' + (5 * u).toFixed(1) + '"/>';
    [0, 2, 4].forEach(function (o) { h += '<rect class="marque-e" x="' + x0 + '" y="' + y(k + o + 1).toFixed(1) + '" width="' + w + '" height="' + u.toFixed(2) + '"/>'; });
  }
  for (let n = 0; n <= total; n += 20) h += '<text class="chiffre" x="25" y="' + (y(n) + 3).toFixed(1) + '" text-anchor="end">' + n + '</text>';
  const yl = y(v);
  h += '<g clip-path="url(#clip-eau)" mask="url(#m-eau-ech)"><rect x="0" y="' + yl.toFixed(1) + '" width="86" height="240" fill="url(#g-eau-ech)"/>';
  let crete = '', crete2 = '';
  for (let x = 0; x <= 140; x += 4) {
    crete += (x ? ' L' : 'M') + x + ' ' + (yl + 2.2 * Math.sin(x / 40 * 2 * Math.PI)).toFixed(2);
    crete2 += (x ? ' L' : 'M') + x + ' ' + (yl + 3 + 2 * Math.sin(x / 40 * 2 * Math.PI + 1.4)).toFixed(2);
  }
  h += '<path class="eau-crete2 houle-echelle" d="' + crete2 + ' L140 240 L0 240 Z"/>';
  h += '<path class="eau-crete houle-echelle" d="' + crete + '"/></g>';
  h += '<path class="niveau" d="M60 ' + yl.toFixed(1) + ' l9 -6 v12 Z"/>';
  h += '<text class="niveau-txt" x="72" y="' + (yl - 10).toFixed(1) + '" text-anchor="middle">' + v + '</text>';
  h += '</svg>';
  return h;
}

export function isobathes() {
  let h = '<svg class="releve__isobathes" viewBox="0 0 360 330" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">';
  [[330, 20], [-30, 370]].forEach(function (c, ci) {
    for (let r = 26; r <= 120; r += 22) {
      let d = '';
      for (let a = 0; a <= 64; a++) {
        const t = a / 64 * Math.PI * 2, rr = r * (1 + 0.13 * Math.sin(3 * t + r * 0.07 + ci) + 0.06 * Math.sin(5 * t));
        d += (a ? ' L' : 'M') + (c[0] + rr * Math.cos(t)).toFixed(1) + ' ' + (c[1] + rr * 0.8 * Math.sin(t)).toFixed(1);
      }
      h += '<path d="' + d + ' Z"/>';
    }
  });
  return h + '</svg>';
}

export function graphiqueSondes(hist) {
  const n = hist.length, W = 340, col = W / n, max = Math.max.apply(null, hist.map(function (h) { return h.v; })) || 1;
  let s = '<svg viewBox="0 0 340 250" role="img" aria-label="Répartition par nombre d’exemplaires : ' +
    hist.map(function (h) { return h.v + ' cartes à ' + h.long; }).join(', ') + '.">';
  let surf = 'M0 44';
  for (let x = 0; x <= W; x += 17) surf += ' Q' + (x + 8.5) + ' ' + (x / 17 % 2 ? 40 : 48) + ' ' + (x + 17) + ' 44';
  s += '<path class="surface-ligne" d="' + surf + '"/>';
  hist.forEach(function (h, i) {
    const cx = col * (i + .5), len = 8 + 140 * h.v / max, yb = 46 + len;
    // Une tranche (« 100–199 ») s'écrit sur deux lignes : elle ne tient pas dans une sonde.
    const bornes = String(h.n).split('–');
    s += bornes.length > 1
      ? '<text class="etiq etiq--tranche" x="' + cx.toFixed(1) + '" y="14">×' + bornes[0] + '–<tspan x="' + cx.toFixed(1) + '" dy="13">' + bornes[1] + '</tspan></text>'
      : '<text class="etiq" x="' + cx.toFixed(1) + '" y="24">×' + h.n + '</text>';
    s += '<rect class="barre" x="' + (cx - 7).toFixed(1) + '" y="46" width="14" height="' + len.toFixed(1) + '" rx="3"/>';
    s += '<path class="barre" d="M' + cx.toFixed(1) + ' ' + (yb - 4).toFixed(1) + 'c-7 7-10 11-10 15a10 10 0 0 0 20 0c0-4-3-8-10-15Z"/>';
    s += '<text class="val" x="' + cx.toFixed(1) + '" y="' + (yb + 44).toFixed(1) + '">' + h.v + '</text>';
  });
  return s + '</svg>';
}
