/** La couche des écrans communs, dans son Shadow DOM. */
import { RACINE } from './config.js';

/* Couche système : voile, messages, feuilles (Shadow DOM).
   Isolée des styles du thème, qui changent tout jusqu'au <body>. */
export let hote = null;
let ombre = null;

export function couche() {
  if (ombre) return ombre;
  if (!document.getElementById('kb-police')) {
    // Une police se déclare dans le document : déclarée dans l'ombre, Chrome l'ignore.
    const st = document.createElement('style');
    st.id = 'kb-police';
    st.textContent = '@font-face{font-family:"KB Inter";src:url("' + RACINE + 'kb/fonts/inter-latin-wght-normal.woff2") format("woff2");font-weight:100 900;font-display:swap}';
    document.head.appendChild(st);
  }
  hote = document.createElement('div');
  hote.id = 'kb-systeme';
  document.body.appendChild(hote);
  ombre = hote.attachShadow({ mode: 'open' });
  const lien = document.createElement('link');
  lien.rel = 'stylesheet';
  lien.href = RACINE + 'kb/kb-systeme.css';
  ombre.appendChild(lien);
  return ombre;
}

export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstChild;
}
