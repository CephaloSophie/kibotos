/** Espaces insécables du français : fines avant ; ! ? et dans les guillemets, normales avant les deux-points. */
export function typo(texte, langue) {
  if (langue !== 'fr' || typeof texte !== 'string') return texte;
  return texte
    .replace(/ ([;!?»])/g, '\u202f$1')
    .replace(/« /g, '«\u202f')
    .replace(/ :/g, '\u00a0:')
    .replace(/(\d) × (\d)/g, '$1\u00a0×\u00a0$2');
}
