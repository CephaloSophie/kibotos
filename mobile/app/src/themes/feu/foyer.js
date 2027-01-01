/** Le menu : des flammes qui montent du foyer. */
import { $, $$, calm, icon } from './outils.js';
import { S, store } from './donnees.js';
import { atelierEl, flamesSvg, forge, hub, navEl } from './page.js';
import { toast } from './toast.js';
import { TITLES, go, parse, setHash } from './adresse.js';

// De bas en haut, depuis le foyer : la plus vive (ajouter) au milieu de l'éventail.
export const FLAMES = [
  { id: 'atelier', label: 'Atelier', sub: 'vérifier, échanger…', icon: 'i-enclume', w: 0.85, kind: 'froide' },
  { id: 'accueil', label: 'Accueil', icon: 'i-foyer', href: () => '#/accueil' },
  { id: 'series', label: 'Mes séries', icon: 'i-series', href: () => '#/series' },
  { id: 'ajout', label: 'Ajouter des cartes', icon: 'i-marteau', href: () => '#/ajout', w: 1.45, kind: 'vive' },
  { id: 'classeurs', label: 'Mes classeurs', icon: 'i-classeur', href: () => '#/classeurs' },
  { id: 'cartes', label: 'Mes cartes', icon: 'i-cartes', href: () => '#/cartes' },
];
// Doublons et favoris sont des filtres de « Mes cartes » ; échanges et historique vivent sur la fiche et dans « Mes cartes ».
const TOOLS = [
  { id: 'verifier', label: 'Vérifier une carte', icon: 'i-verifier' },
  { id: 'carnet', label: 'Carnet d’échange', icon: 'i-echanges' },
  { id: 'catalogue', label: 'Catalogue des séries', icon: 'i-catalogue' },
  { id: 'reglages', label: 'Réglages', icon: 'i-reglages' },
];
const HERE = { accueil: 'accueil', series: 'series', classeurs: 'classeurs', classeur: 'classeurs', cartes: 'cartes', carte: 'cartes', ajout: 'ajout' };

const pts = (arr) => `M${arr.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}Z`;
export function bladePaths(L, w, k) {
  // Une lame de flamme taillée à facettes : un flanc clair, un flanc d'ombre, un cœur.
  const up = [[0, 0], [0, -w * 0.5], [L * 0.16, -w * 0.95], [L * 0.4, -w * 1.1], [L * 0.57, -w * 0.72], [L * 0.65, -w * 0.96], [L * 0.8, -w * 0.46], [L, 0]];
  const dn = [[0, 0], [0, w * 0.5], [L * 0.18, w * 0.9], [L * 0.42, w * 1.04], [L * 0.6, w * 0.9], [L * 0.73, w * 0.48], [L * 0.86, w * 0.3], [L, 0]];
  const core = [[L * 0.05, 0], [L * 0.2, -w * 0.42], [L * 0.45, -w * 0.5], [L * 0.62, -w * 0.2], [L * 0.76, 0], [L * 0.52, w * 0.3], [L * 0.26, w * 0.44]];
  return `<path fill="url(#fl-${k}-a)" d="${pts(up)}"/><path fill="url(#fl-${k}-b)" d="${pts(dn)}"/><path fill="url(#fl-${k}-c)" d="${pts(core)}"/>`;
}

export function buildForge() {
  const W = document.documentElement.clientWidth, H = window.innerHeight;
  const r = hub.getBoundingClientRect();
  const hx = r.left + r.width / 2, hy = r.top + r.height / 2;
  const left = S.hand === 'gauche';
  S.geo = { hx, hy, left };
  flamesSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const here = HERE[S.view];
  // Les plaques montent à pas régulier (jamais l'une sur l'autre) le long d'une ellipse centrée
  // sur le foyer : les lames qui les portent s'ouvrent donc en éventail, de l'horizontale à la verticale.
  const n = FLAMES.length;
  const headroom = hy - 40 - 190;
  const step = Math.max(54, Math.min(70, headroom / (n - 1)));
  const a = Math.min(210, W * 0.53);
  const b = 40 + (n - 1) * step + 26;
  let svg = '', plates = '';
  FLAMES.forEach((f, i) => {
    const k = f.kind || 'std';
    const dy = 40 + i * step;
    const dx = a * Math.sqrt(Math.max(0, 1 - (dy / b) ** 2));
    const ux = (left ? 1 : -1) * dx, uy = -dy;
    const d = Math.hypot(dx, dy);
    f.angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    const theta = (Math.atan2(uy, ux) * 180) / Math.PI;
    const L = d + 46;
    const w = Math.max(11, Math.min(16, d * 0.05)) * (f.w || 1);
    svg += `<g class="blade blade--${k}" data-id="${f.id}" style="--i:${i}" transform="translate(${hx.toFixed(1)} ${hy.toFixed(1)}) rotate(${theta.toFixed(2)})"><g class="blade-in">${bladePaths(L, w, k)}</g></g>`;
    plates += `<button type="button" class="plate ch plate--${k}${f.id === here ? ' is-here' : ''}" data-act="flame" data-id="${f.id}"${f.id === here ? ' aria-current="page"' : ''}
        style="--i:${i};left:${(hx + ux).toFixed(1)}px;top:${(hy + uy).toFixed(1)}px">${icon(f.icon)}<span class="plate-l">${f.label}</span>${f.sub ? `<small>${f.sub}</small>` : ''}</button>`;
  });
  flamesSvg.innerHTML = svg;
  navEl.innerHTML = plates;
  for (const p of $$('.plate', navEl)) {
    const w = p.offsetWidth, h = p.offsetHeight;
    const x = Math.min(Math.max(parseFloat(p.style.left), 10 + w / 2), W - 10 - w / 2);
    const y = Math.max(parseFloat(p.style.top), h / 2 + 10);
    p.style.left = `${x.toFixed(1)}px`; p.style.top = `${y.toFixed(1)}px`;
  }
  atelierEl.innerHTML = TOOLS.map((t, i) => `<button type="button" class="bar ch" data-act="tool" data-id="${t.id}" style="--i:${i}">${icon(t.icon)}<span>${t.label}</span>${t.note ? `<small>${t.note()}</small>` : ''}</button>`).join('')
    + `<button type="button" class="bar bar--main ch" data-act="main" style="--i:${TOOLS.length}">${icon('i-main')}<span>Foyer à ${left ? 'droite' : 'gauche'}</span><small>main</small></button>`;
  $('.forge-where', forge).textContent = `Vous êtes ici : ${TITLES[S.view] || 'Accueil'}`;
  updateForgeHint();
  if (!$('.forge-sparks', forge).childElementCount) {
    $('.forge-sparks', forge).innerHTML = Array.from({ length: 16 }, (_, i) => {
      const x = 4 + ((i * 37) % 120), dl = ((i * 0.37) % 2.6).toFixed(2), du = (2.4 + ((i * 0.53) % 1.8)).toFixed(2), dr = ((i % 2 ? 1 : -1) * (10 + ((i * 13) % 50)));
      return `<i style="--x:${x}px;--dl:${dl}s;--du:${du}s;--dr:${dr}px"></i>`;
    }).join('');
  }
}

function updateForgeHint() {
  $('.forge-hint', forge).textContent = forge.dataset.stage === 'atelier'
    ? 'L’atelier : les outils qui refroidissent sur le râtelier. Le foyer ramène aux flammes.'
    : 'Touchez une flamme, ou glissez depuis le foyer et relâchez sur elle.';
}

export function setHubState() {
  hub.dataset.state = !S.forge ? 'ferme' : forge.dataset.stage;
  hub.setAttribute('aria-expanded', String(S.forge));
  hub.setAttribute('aria-label', !S.forge ? 'Ouvrir la forge, le menu' : forge.dataset.stage === 'atelier' ? 'Revenir aux flammes' : 'Fermer la forge');
}

export function openForge(stage = 'flammes') {
  clearTimeout(S.forgeTimer);
  forge.dataset.stage = stage;
  if (!S.forge) {
    S.forge = true;
    forge.hidden = false;
    forge.classList.remove('is-open');
    buildForge();
    void forge.offsetWidth;
    forge.classList.add('is-open');
    document.body.classList.add('forge-open');
  }
  updateForgeHint();
  setHubState();
}

export function closeForge(instant) {
  if (!S.forge) return;
  S.forge = false;
  forge.classList.remove('is-open');
  document.body.classList.remove('forge-open');
  setHubState();
  const r = parse();
  if (r.q.get('menu') === '1') { r.q.delete('menu'); const qs = r.q.toString(); setHash(`#/${[r.name, r.arg].filter(Boolean).join('/')}${qs ? `?${qs}` : ''}`); }
  if (instant || calm()) forge.hidden = true;
  else S.forgeTimer = setTimeout(() => { if (!S.forge) { forge.hidden = true; forge.dataset.stage = 'flammes'; } }, 280);
}

export function setStage(stage) {
  forge.dataset.stage = stage;
  updateForgeHint();
  setHubState();
  const first = stage === 'atelier' ? $('.bar', atelierEl) : null;
  if (first && S.kbd) first.focus();
}

export function syncForge(q) {
  if (q.get('menu') === '1') openForge('flammes'); else closeForge(true);
}

export function activateFlame(f) {
  if (!f) return;
  if (f.id === 'atelier') { setStage('atelier'); return; }
  closeForge();
  go(f.href());
}

export function activateTool(id) {
  closeForge();
  KB.aller(id);
}

export function toggleHand() {
  S.hand = S.hand === 'gauche' ? 'droite' : 'gauche';
  store.set('main', S.hand);
  applyHand();
  requestAnimationFrame(() => { if (S.forge) buildForge(); });
  toast(`Le foyer passe à ${S.hand}.`);
}
export function applyHand() {
  document.body.classList.toggle('main-gauche', S.hand === 'gauche');
  document.body.classList.toggle('main-droite', S.hand !== 'gauche');
}

export function pickFlame(x, y) {
  const g = S.geo; if (!g) return null;
  const dx = x - g.hx, dy = g.hy - y;
  if (Math.hypot(dx, dy) < 50) return null;
  const a = (Math.atan2(dy, g.left ? dx : -dx) * 180) / Math.PI;
  let best = null, bd = 99;
  for (const f of FLAMES) { const dd = Math.abs(f.angle - a); if (dd < bd) { bd = dd; best = f; } }
  return bd <= 10 ? best : null;
}
export function setHot(f) {
  $$('.blade, .plate', forge).forEach((el) => el.classList.toggle('is-hot', !!f && el.dataset.id === f.id));
}
