const images = new Map();

/** La carte n, floutée : une image de 3 × 4 pixels, que le navigateur lisse en l'agrandissant. */
export function imageFloue(carte) {
  if (images.has(carte.index)) return images.get(carte.index);
  const toile = document.createElement('canvas');
  toile.width = 3;
  toile.height = 4;
  const ctx = toile.getContext('2d');
  const pixels = ctx.createImageData(3, 4);
  for (let k = 0; k < 12; k += 1) {
    const hex = carte.couleurs.slice(k * 6, k * 6 + 6);
    pixels.data[k * 4] = parseInt(hex.slice(0, 2), 16);
    pixels.data[k * 4 + 1] = parseInt(hex.slice(2, 4), 16);
    pixels.data[k * 4 + 2] = parseInt(hex.slice(4, 6), 16);
    pixels.data[k * 4 + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  const url = `url(${toile.toDataURL()})`;
  images.set(carte.index, url);
  return url;
}
