/** Le pyromètre : filtrer par état, par nombre, par liste. */
import { esc, fold, icon } from '../outils.js';
import { FAVS, HEAT, PRESETS, S, TRIS, cards } from '../donnees.js';

/** Les cartes d'un préréglage, ou celles que laisse passer la jauge réglée à la main. */
function garde(preset, levels) {
  return (preset && preset.garde) || ((c) => levels[Math.min(c.qty, 7)]);
}
function presetCount(p) { return cards.filter(garde(p, p.levels())).length; }
function levelCount(l) { return cards.filter((c) => Math.min(c.qty, 7) === l).length; }

export function filtered() {
  const f = S.f;
  const q = f.q.trim();
  let list = cards.filter(garde(PRESETS.find((p) => p.id === f.preset), f.levels));
  if (f.fav) list = list.filter((c) => c.favorites.includes(f.fav));
  if (q) {
    const m = q.match(/^0*(\d{1,3})(?:\s*\/\s*[A-Za-z0-9]*)?$/);
    if (m) list = list.filter((c) => String(c.index).startsWith(m[1]));
    else { const fq = fold(q); list = list.filter((c) => fold(c.name).includes(fq)); }
  }
  const key = { numero: (c) => c.index, valeur: (c) => c.price, quantite: (c) => c.qty, date: (c) => (c.lastAt ? Date.parse(c.lastAt) + c.seq : null) }[f.tri];
  return list.sort((a, b) => {
    const ka = key(a), kb = key(b);
    if (ka === null || kb === null) { if (ka === kb) return a.index - b.index; return ka === null ? 1 : -1; }
    return ka === kb ? a.index - b.index : (ka - kb) * f.sens;
  });
}

export function railHTML() {
  return PRESETS.map((p) => `<button type="button" class="seg seg--${p.id}" role="radio" aria-checked="${S.f.preset === p.id}" data-act="preset" data-id="${p.id}">
    <b>${p.label()}</b><small>${presetCount(p)}</small></button>`).join('');
}
export function presetsHTML() {
  return PRESETS.map((p) => `<button type="button" class="pset ch${S.f.preset === p.id ? ' is-on' : ''}" role="radio" aria-checked="${S.f.preset === p.id}" data-act="preset" data-id="${p.id}">
    <b>${p.label()}</b><small>${presetCount(p)}</small></button>`).join('');
}
export function thermoHTML() {
  let s = '';
  for (let l = 7; l >= 0; l--) {
    const on = !!S.f.levels[l];
    const n = levelCount(l);
    s += `<button type="button" class="lvl lvl--${l}${on ? ' is-on' : ''}" role="checkbox" aria-checked="${on}" data-act="lvl" data-l="${l}" style="--heat:${HEAT[l]}"
        aria-label="${l === 0 ? 'Aucun exemplaire' : `${l}${l === 7 ? ' exemplaires et plus' : l > 1 ? ' exemplaires' : ' exemplaire'}`} : ${n} carte${n > 1 ? 's' : ''}">
      <span class="lvl-tube" aria-hidden="true"></span>
      <span class="lvl-x">${l === 0 ? 'Aucun' : `×${l}${l === 7 ? '+' : ''}`}</span>
      <span class="lvl-n">${n}</span>
    </button>`;
  }
  return s;
}
export function sortHTML() {
  const t = TRIS.find((x) => x.id === S.f.tri);
  return TRIS.map((x) => `<button type="button" class="opt ch${S.f.tri === x.id ? ' is-on' : ''}" role="radio" aria-checked="${S.f.tri === x.id}" data-act="tri" data-id="${x.id}">${x.label}</button>`).join('')
    + `<button type="button" class="opt opt--sens ch" data-act="sens" aria-label="Ordre ${S.f.sens > 0 ? 'croissant' : 'décroissant'}, changer">${icon('i-trier')}<span>${S.f.sens > 0 ? 'Croissant' : 'Décroissant'}</span><small>${t.label.toLowerCase()}</small></button>`;
}
export function favsHTML() {
  const opts = [{ id: '', name: 'Toutes les cartes', n: cards.length }].concat(FAVS.map((f) => ({ id: f.id, name: f.name, n: cards.filter((c) => c.favorites.includes(f.id)).length })));
  return opts.map((o) => `<button type="button" class="opt opt--fav ch${S.f.fav === o.id ? ' is-on' : ''}" role="radio" aria-checked="${S.f.fav === o.id}" data-act="fav-filter" data-id="${o.id}">
    ${o.id ? icon('i-favori') : icon('i-cartes')}<span>${esc(o.name)}</span><small>${o.n}</small></button>`).join('');
}
