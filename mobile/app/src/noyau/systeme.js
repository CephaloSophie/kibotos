/** La couche des écrans communs, dans son Shadow DOM. */
import { RACINE, script } from './config.js';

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
  // La structure commune, puis la palette, la lettre et le rayon du thème. La page d'entrée n'a
  // pas de thème, donc pas ses polices : elle garde le repli.
  const theme = script && script.dataset.theme;
  ['kb/kb-systeme.css'].concat(theme ? 'themes/' + theme + '/systeme.css' : []).forEach(function (f) {
    const lien = document.createElement('link');
    lien.rel = 'stylesheet';
    lien.href = RACINE + f;
    ombre.appendChild(lien);
  });
  return ombre;
}

export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstChild;
}
