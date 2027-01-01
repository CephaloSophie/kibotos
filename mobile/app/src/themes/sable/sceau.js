/** Le sceau de la série, tiré de son nom. */
export const PIGMENTS = {
  classique: { from: '#6B4E2E', to: '#2F2213', ink: '#F8EEDC', accent: '#F2CF8C' },
  ecarlate: { from: '#B23B28', to: '#661812', ink: '#FFF4EC', accent: '#FFE6B8' },
  ocean: { from: '#2C55A4', to: '#16285E', ink: '#F7F5FF', accent: '#BCD5FF' },
  foret: { from: '#2B7254', to: '#123A2A', ink: '#F1FBF4', accent: '#CDF5D8' },
  soleil: { from: '#EDC05A', to: '#CC8F30', ink: '#241400', accent: '#4A2800' },
  amethyste: { from: '#73428F', to: '#34184C', ink: '#FCF4FF', accent: '#EBD2FF' },
  corail: { from: '#AC4D34', to: '#7C2B20', ink: '#FFF6EF', accent: '#FFF0DA' },
  glace: { from: '#D5ECE8', to: '#93C3C4', ink: '#0B2D33', accent: '#0D4650' },
  nuit: { from: '#2B3366', to: '#0E1230', ink: '#EFF1FF', accent: '#BAC4FF' },
  rose: { from: '#B4445F', to: '#771A40', ink: '#FFF2F6', accent: '#FFEDF4' },
  ardoise: { from: '#5F6771', to: '#2C3137', ink: '#F6F8FA', accent: '#EEF2F6' },
  cuivre: { from: '#9A5630', to: '#5A2C14', ink: '#FFF5EB', accent: '#FFF0DC' }
};

(function sceau() {
  const pts = [];
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * Math.PI * 2, r = 44 + Math.sin(i * 2.7) * 1.6 + Math.cos(i * 1.3) * 1.1;
    pts.push((Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1));
  }
  let rayons = '';
  for (let j = 0; j < 12; j++) {
    const b = j / 12 * Math.PI * 2;
    rayons += 'M' + (Math.cos(b) * 13).toFixed(1) + ' ' + (Math.sin(b) * 13).toFixed(1) + 'L' + (Math.cos(b) * 19.5).toFixed(1) + ' ' + (Math.sin(b) * 19.5).toFixed(1);
  }
  const svg = '<symbol id="sceau" viewBox="-50 -50 100 100">' +
    '<defs><radialGradient id="argile" cx="-12" cy="-14" r="64" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#C05A2C"/><stop offset=".7" stop-color="#A2401B"/><stop offset="1" stop-color="#86300F"/></radialGradient>' +
    '<path id="sceau-arc" d="M0 -30a30 30 0 1 1 0 60a30 30 0 1 1 0-60"/></defs>' +
    '<path d="M' + pts.join('L') + 'Z" fill="url(#argile)"/>' +
    '<circle r="38.5" fill="none" stroke="#FBE6C8" stroke-width="1.6" stroke-dasharray="1.2 2.6" stroke-linecap="round"/>' +
    '<text style="font-family:Syne,sans-serif;font-weight:800;font-size:11px;letter-spacing:1.4px" fill="#FBE6C8"><textPath href="#sceau-arc" textLength="186" lengthAdjust="spacing">COMPLÈTE · PLEIN SOLEIL ·</textPath></text>' +
    '<circle r="8.5" fill="#FBE6C8"/><path d="' + rayons + '" stroke="#FBE6C8" stroke-width="2.4" stroke-linecap="round"/>' +
    '</symbol>';
  const sp = document.querySelector('svg.sprite');
  sp.insertAdjacentHTML('beforeend', svg);
})();
export function sceauHTML(cls) { return '<svg class="' + (cls || 'sceau') + '" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><use href="#sceau"/></svg>'; }
