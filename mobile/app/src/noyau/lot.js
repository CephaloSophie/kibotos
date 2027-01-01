/** La carte d'une ligne de lot et la puce de son tirage. */
import { esc } from './format.js';
import { ICONE_TOUR } from './icones.js';
import { el } from './systeme.js';
import { lecteurRappels } from './lecteur.js';

export function carte(ref) {
  const K = window.KIBOTOS;
  if (!K) return null;
  if (ref && typeof ref === 'object') return ref.id ? ref : carte(ref.index);
  const n = Number(ref);
  return K.cards.find(function (c) { return c.index === n; }) || null;
}

/* Le tirage, dans le lot.
   Une ligne du lot d'un thème porte `tirages`, un nom par exemplaire (null : le premier
   tirage de la carte). Ils vivent sur la ligne : retirée, elle les emporte. Le thème pose
   KB.lot.puce(ligne) dans sa ligne et passe `tirages` à KB.ajouterLot. */
const STYLE_PUCE = '.kb-tirage{position:relative;display:inline-flex;align-self:flex-start;align-items:center;gap:5px;max-width:100%;margin-top:5px;padding:4px 10px;border:1.5px solid currentColor;' +
  'border-radius:999px;background:none;color:inherit;font:inherit;font-size:12px;font-weight:700;line-height:1.25;letter-spacing:0;text-transform:none;text-align:left;cursor:pointer}' +
  '.kb-tirage::after{content:"";position:absolute;inset:-8px -4px}' +
  '.kb-tirage .kb-tirage__nom{display:block;margin:0;color:inherit;font:inherit;letter-spacing:inherit;white-space:normal}' +
  '.kb-tirage svg{flex:none;width:12px;height:12px}' +
  '.kb-tirage--autre{box-shadow:inset 0 0 0 1.5px currentColor}';
export const lotTirages = {
  /** Le tirage de chaque exemplaire de la ligne, dans l'ordre où ils y sont entrés. */
  lire: function (ligne) {
    const n = ligne.qty || ligne.n || 0, t = (ligne.tirages || []).slice(0, n);
    while (t.length < n) t.push(null);
    return t;
  },
  /** Le bouton à poser dans la ligne ; '' si la carte n'a qu'un tirage. */
  puce: function (ligne) {
    const c = carte(ligne.index || ligne.i);
    if (!c || (c.versions || []).length < 2) return '';
    if (!document.getElementById('kb-style-tirage')) {
      const st = document.createElement('style');
      st.id = 'kb-style-tirage';
      st.textContent = STYLE_PUCE;
      document.head.appendChild(st);
    }
    ligne.tirages = lotTirages.lire(ligne);
    const parNom = c.versions.map(function (v, i) {
      return { nom: v, n: ligne.tirages.filter(function (t) { return t ? t === v : i === 0; }).length };
    }).filter(function (x) { return x.n; });
    const dire = function (nom) { return parNom.length === 1 ? nom(parNom[0].nom) : parNom.map(function (x) { return x.n + '\u00a0' + nom(x.nom); }).join('\u00a0· '); };
    // « Tampon (Professor Program) » : la place manque pour l'occasion, le lecteur d'écran la dit.
    const dit = dire(String), court = dire(function (n) { return n.replace(/ \(.*\)$/, ''); });
    return '<button type="button" class="kb-tirage' + (ligne.tirages.some(Boolean) ? ' kb-tirage--autre' : '') + '" data-kb="tirage-lot:' + c.index + '" ' +
      'aria-label="' + esc(c.name) + ', tirage : ' + esc(dit) + '. Toucher pour changer"><span class="kb-tirage__nom">' + esc(court) + '</span>' + ICONE_TOUR + '</button>';
  },
  /** La combinaison suivante : 2 Standard, puis 1 et 1, puis 2 Reverse, et on recommence. */
  suivant: function (ligne) {
    const c = carte(ligne.index || ligne.i), k = c.versions.length;
    const d = lotTirages.lire(ligne).map(function (t) { return Math.max(0, c.versions.indexOf(t)); }).sort(function (a, b) { return b - a; });
    let i = d.length - 1;
    while (i >= 0 && d[i] >= (i ? d[i - 1] : k - 1)) i--;
    if (i >= 0) d[i]++;
    for (let j = i + 1; j < d.length; j++) d[j] = 0;
    ligne.tirages = d.map(function (v) { return v ? c.versions[v] : null; });
    lotTirages.redire(ligne);
  },
  /** Le tirage du dernier exemplaire entré : celui que la caméra vient de lire. */
  dernier: function (ligne, nom) {
    const c = carte(ligne.index || ligne.i), t = lotTirages.lire(ligne);
    if (nom !== undefined) {
      t[t.length - 1] = nom === c.versions[0] ? null : nom;
      ligne.tirages = t;
      lotTirages.redire(ligne);
    }
    return t[t.length - 1] || c.versions[0];
  },
  /** La ligne du thème qui porte cette carte, ou null hors de l'écran d'ajout. */
  ligne: function (c) { return (lecteurRappels && lecteurRappels.ligne && c && lecteurRappels.ligne(c)) || null; },
  redire: function (ligne) {
    const ancienne = document.querySelector('[data-kb="tirage-lot:' + (ligne.index || ligne.i) + '"]');
    if (!ancienne) return;
    const active = document.activeElement === ancienne, neuve = el(lotTirages.puce(ligne));
    ancienne.replaceWith(neuve);
    if (active) neuve.focus({ preventScroll: true });
  }
};
