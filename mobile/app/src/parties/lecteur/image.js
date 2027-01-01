/** La bande de la référence dans l'image, et sa netteté. */
/** La part de l'image vidéo sous un élément, malgré object-fit: cover (et le zoom de l'écran). */
export function sousElement(video, element) {
  const b = video.getBoundingClientRect(), r = element.getBoundingClientRect();
  const vw = video.videoWidth, vh = video.videoHeight;
  const s = Math.max(b.width / vw, b.height / vh);
  const ox = (b.width - vw * s) / 2, oy = (b.height - vh * s) / 2;
  return { x: (r.left - b.left - ox) / s, y: (r.top - b.top - oy) / s, w: r.width / s, h: r.height / s };
}
export function largeurSource(s) { return s.videoWidth || s.naturalWidth || s.width || 0; }
export function hauteurSource(s) { return s.videoHeight || s.naturalHeight || s.height || 0; }
function borner(z, source) {
  const x = Math.max(0, z.x), y = Math.max(0, z.y);
  return { x: x, y: y, w: Math.max(1, Math.min(largeurSource(source), z.x + z.w) - x), h: Math.max(1, Math.min(hauteurSource(source), z.y + z.h) - y) };
}
/**
 * La netteté d'une bande : la pente des bords les plus francs (1 % des pixels), après un
 * léger lissage qui efface le grain du capteur, sur une échelle de 0 à 255. Mesurée sur
 * des bandes de texte de 22 à 30 px : nettes, 83 à 115 ; flou de 2,5 px, 45 à 50 ; les
 * bandes floues du téléphone de l'architecte, 15 à 24. Sans contraste (table vide, rien
 * dans le cadre), il n'y a rien à juger : null.
 */
function nettete(gris, w, h, bas, haut) {
  if (haut - bas < 40 || w < 4 || h < 4) return null;
  const lisse = new Float32Array(w * h), ligne = new Float32Array(w * h);
  let x, y, i;
  for (y = 0; y < h; y++) {
    for (x = 1; x < w - 1; x++) { i = y * w + x; ligne[i] = gris[i - 1] + gris[i] + gris[i + 1]; }
  }
  for (y = 1; y < h - 1; y++) {
    for (x = 1; x < w - 1; x++) { i = y * w + x; lisse[i] = (ligne[i - w] + ligne[i] + ligne[i + w]) / 9; }
  }
  const e = 255 / (haut - bas), hist = new Uint32Array(256);
  let n = 0;
  for (y = 2; y < h - 2; y++) {
    for (x = 2; x < w - 2; x++) {
      i = y * w + x;
      const p = (Math.abs(lisse[i + 1] - lisse[i - 1]) + Math.abs(lisse[i + w] - lisse[i - w])) * e / 2;
      hist[p > 255 ? 255 : p | 0]++;
      n++;
    }
  }
  let reste = n * 0.01;
  for (i = 255; i > 0; i--) { reste -= hist[i]; if (reste <= 0) return i; }
  return 0;
}
/** La bande de la référence, en niveaux de gris contrastés ; inversée une fois sur deux
    (le code est clair sur sombre, le numéro sombre sur clair). */
export function bande(video, zone, toile, inverser, hauteur) {
  const z = borner(zone, video);
  const h = typeof hauteur === 'number' ? hauteur : Math.round(Math.min(hauteur.max, Math.max(hauteur.min, z.h)));
  const w = Math.round(h * z.w / z.h);
  toile.width = w; toile.height = h;
  // Sans « willReadFrequently » : la toile reste sur le processeur graphique, qui ne recopie
  // que la part de l'image 4K qu'on lui demande ; sinon, c'est l'image entière, à chaque fois.
  const ctx = toile.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(video, z.x, z.y, z.w, z.h, 0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h), d = img.data, n = w * h, gris = new Uint8ClampedArray(n), hist = new Uint32Array(256);
  let i;
  for (i = 0; i < n; i++) { const g = (d[i * 4] * 299 + d[i * 4 + 1] * 587 + d[i * 4 + 2] * 114) / 1000; gris[i] = g; hist[gris[i]]++; }
  // Étirement entre les 2 % les plus sombres et les 2 % les plus clairs.
  let bas = 0, haut = 255, cumul = 0;
  for (i = 0; i < 256; i++) { cumul += hist[i]; if (cumul > n * 0.02) { bas = i; break; } }
  cumul = 0;
  for (i = 255; i >= 0; i--) { cumul += hist[i]; if (cumul > n * 0.02) { haut = i; break; } }
  toile.nettete = nettete(gris, w, h, bas, haut);
  const e = 255 / Math.max(1, haut - bas);
  for (i = 0; i < n; i++) {
    let v = (gris[i] - bas) * e;
    if (inverser) v = 255 - v;
    d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return toile;
}
