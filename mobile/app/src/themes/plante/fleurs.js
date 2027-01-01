/** Les pièces de la plante : pousse, feuille, fleur. */
export const MINI_FLEUR = '<svg class="cp-fleur" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-fleur" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';

export const POUSSE_SVG =
  '<svg viewBox="0 0 64 64" aria-hidden="true">' +
  '<path d="M20 58.6C25 55.6 39 55.6 44 58.6" fill="none" stroke="#2F2418" stroke-width="1.5" stroke-linecap="round"/>' +
  '<path d="M32 58C32 50 31.2 43 32 33" fill="none" stroke="#3E6837" stroke-width="2.6" stroke-linecap="round"/>' +
  '<path d="M32 50.4C25 50.8 19.8 47 18.4 40.8C25.2 40.6 30.4 44.2 32 50.4Z" fill="#DFE8C8" stroke="#3E6837" stroke-width="1.6" stroke-linejoin="round"/>' +
  '<path d="M32 45C32.6 38.6 37 34.4 44.4 34C44.4 40.6 39.6 44.8 32 45Z" fill="#DFE8C8" stroke="#3E6837" stroke-width="1.6" stroke-linejoin="round"/>' +
  '<path d="M32 34.4C26.4 30.6 26.6 20.4 32 13.6C37.4 20.4 37.6 30.6 32 34.4Z" fill="#B95B33" stroke="#6F2F14" stroke-width="1.5" stroke-linejoin="round"/>' +
  '<path d="M32 30.4C31 26 31.2 21.4 32.6 17.6" fill="none" stroke="#6F2F14" stroke-width="1" stroke-linecap="round" opacity=".55"/>' +
  '<path d="M32 34.6C29 33.6 27.4 31.2 27.2 28.2M32 34.6C35 33.6 36.6 31.2 36.8 28.2" fill="none" stroke="#3E6837" stroke-width="1.6" stroke-linecap="round"/>' +
  '</svg>';

export const FEUILLE_SVG =
  '<svg class="limbe" viewBox="0 0 200 66" preserveAspectRatio="none" aria-hidden="true">' +
  '<path class="forme" d="M2 35C22 10 84 1 198 27C128 60 50 69 2 35Z"/>' +
  '<path class="nerv" d="M2 35C60 33.6 122 31.4 194 27.6M48 34.2C58 24.6 70 18 86 13.6M92 32.6C102 24 116 18.6 132 16.6M134 30.8C142 26 152 23.4 166 22.6M50 34.6C62 44 76 50.6 90 54M94 33.2C106 41.6 120 47 134 48.6"/>' +
  '</svg>';

export const FLEUR_SVG = (function () {
  const p = [0, 72, 144, 216, 288].map(function (r) {
    return '<path class="petale" style="--r:' + r + 'deg" d="M46 46C38.6 37.2 38.6 18.4 46 8.6C53.4 18.4 53.4 37.2 46 46Z"/>';
  }).join('');
  return '<svg class="fleur-svg" viewBox="0 0 92 92" aria-hidden="true">' +
    '<path class="sepale" d="M46 52C40 56 33 56 28 52.6C33 48.6 40 48.4 46 52Z"/><path class="sepale" d="M46 52C52 56 59 56 64 52.6C59 48.6 52 48.4 46 52Z"/>' + p +
    '<circle class="coeur" cx="46" cy="46" r="8"/><g class="coeur"><circle class="etamine" cx="43" cy="44" r="1.2"/><circle class="etamine" cx="49" cy="45" r="1.2"/><circle class="etamine" cx="45.6" cy="49" r="1.2"/></g></svg>';
})();
