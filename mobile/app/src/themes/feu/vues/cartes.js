/** Mes cartes. */
import { $, $$, calm, esc, eur, icon, jour, pad, pic, plural } from '../outils.js';
import { FAVS, PRESETS, S, SERIE, TRIS, cards } from '../donnees.js';
import { tirageFroid } from '../objectif.js';
import { favsHTML, filtered, presetsHTML, railHTML, sortHTML, thermoHTML } from './filtres.js';
import { setHash } from '../adresse.js';

function tileHTML(c) {
  const own = c.qty > 0;
  const extra = { numero: '', valeur: eur(c.price), quantite: own ? `×${c.qty}` : 'aucun', date: own ? jour(c.lastAt) : '—' }[S.f.tri];
  return `<a class="tile${own ? '' : ' is-missing'}" href="#/carte/${c.index}" aria-label="N° ${c.index}, ${esc(c.name)}, ${own ? `${c.qty} exemplaire${c.qty > 1 ? 's' : ''}` : 'manquante'}">
    <span class="tile-img">${pic(c, { lazy: true })}${own && c.qty > 1 ? `<span class="qty">×${c.qty}</span>` : ''}${tirageFroid(c)}${own ? '' : '<span class="tile-cold">Manquante</span>'}</span>
    <span class="tile-meta"><b>${pad(c.index)}</b><span>${esc(c.name)}</span></span>
    ${extra ? `<span class="tile-x">${extra}</span>` : ''}
  </a>`;
}

export function viewCartes() {
  return `<section class="screen cartes${S.drawer ? ' has-drawer' : ''}">
    <header class="screen-head screen-head--tight">
      <p class="kicker">${esc(SERIE.name)} · ${cards.length} au catalogue</p>
      <h1 class="title">Mes cartes</h1>
    </header>
    <div class="tools">
      <label class="search ch">${icon('i-chercher')}<span class="vh">Chercher une carte par nom ou numéro</span>
        <input id="q" type="search" placeholder="Nom ou numéro" value="${esc(S.f.q)}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></label>
      <button type="button" class="thermo-btn ch" data-act="filtres" aria-expanded="${S.drawer}" aria-controls="pyro">${icon('i-thermo')}<span>Filtres</span></button>
    </div>
    <div class="rail" id="rail" role="radiogroup" aria-label="Quelles cartes montrer">${railHTML()}</div>
    <p class="result" id="result" aria-live="polite"></p>
    <button type="button" class="lien-histo btn-iron ch" data-kb="historique" aria-haspopup="dialog">${icon('i-historique')}<span>Historique <small>ajouts, échanges, ventes</small></span></button>
    <div class="grid" id="grid"></div>

    <aside class="pyro${S.drawer ? ' is-open' : ''}" id="pyro" aria-label="Pyromètre : filtres et tri"${S.drawer ? '' : ' hidden'}>
      <div class="pyro-scroll">
        <header class="pyro-head">
          <div><h2 class="sec-t">Pyromètre</h2><p>La chaleur d’une carte, c’est son nombre d’exemplaires.</p></div>
          <button type="button" class="icon-btn ch" data-act="filtres-close" aria-label="Fermer le pyromètre">${icon('i-fermer')}</button>
        </header>
        <div class="pyro-presets" id="pyro-presets" role="radiogroup" aria-label="Quelles cartes">${presetsHTML()}</div>
        <div class="thermo-wrap">
          <p class="thermo-cap thermo-cap--hot">chauffé à blanc</p>
          <div class="thermo" id="thermo" role="group" aria-label="Chaleur : nombre d’exemplaires">${thermoHTML()}</div>
          <p class="thermo-cap">froid</p>
        </div>
        <h3 class="pyro-t">Trier par</h3>
        <div class="pyro-sort" id="pyro-sort" role="radiogroup" aria-label="Trier par">${sortHTML()}</div>
        <h3 class="pyro-t">Liste de favoris</h3>
        <div class="pyro-favs" id="pyro-favs" role="radiogroup" aria-label="Liste de favoris">${favsHTML()}</div>
      </div>
      <button type="button" class="btn-molten pyro-done ch" data-act="filtres-close" id="pyro-done">Voir les cartes</button>
    </aside>
  </section>`;
}

export function refreshCartes() {
  const list = filtered();
  const rail = $('#rail'); if (rail) rail.innerHTML = railHTML();
  const pp = $('#pyro-presets'); if (pp) pp.innerHTML = presetsHTML();
  const th = $('#thermo'); if (th) th.innerHTML = thermoHTML();
  const so = $('#pyro-sort'); if (so) so.innerHTML = sortHTML();
  const fv = $('#pyro-favs'); if (fv) fv.innerHTML = favsHTML();
  const preset = PRESETS.find((p) => p.id === S.f.preset);
  const tri = TRIS.find((x) => x.id === S.f.tri);
  const fav = FAVS.find((f) => f.id === S.f.fav);
  const res = $('#result');
  if (res) {
    res.innerHTML = `<b>${plural(list.length, 'carte', 'cartes')}</b><span>${preset ? preset.label() : 'Chaleur sur mesure'}${fav ? ` · ${esc(fav.name)}` : ''} · par ${tri.label.toLowerCase()}</span>`;
  }
  const done = $('#pyro-done'); if (done) done.textContent = `Voir ${plural(list.length, 'carte', 'cartes')}`;
  const btn = $('.thermo-btn');
  if (btn) btn.classList.toggle('is-custom', S.f.preset !== 'toutes' || !!S.f.fav || S.f.tri !== 'numero');
  const grid = $('#grid');
  if (grid) {
    grid.innerHTML = list.length ? list.map(tileHTML).join('')
      : `<div class="grid-empty"><p class="grid-empty-t">Rien à cette chaleur.</p><p>Aucune carte ne correspond. Élargissez la jauge ou changez la recherche.</p></div>`;
  }
}

export function applyPreset(id) {
  const p = PRESETS.find((x) => x.id === id);
  S.f.preset = id;
  S.f.levels = p.levels().slice();
}
export function toggleLevel(l) {
  S.f.levels[l] = S.f.levels[l] ? 0 : 1;
  if (!S.f.levels.some(Boolean)) S.f.levels[l] = 1;
  const match = PRESETS.find((p) => p.levels().every((v, i) => v === S.f.levels[i]));
  S.f.preset = match ? match.id : '';
}

export function setDrawer(open, fromRoute) {
  S.drawer = open;
  const d = $('#pyro'); const sc = $('.screen.cartes');
  if (!d) return;
  sc.classList.toggle('has-drawer', open);
  if (open) { d.hidden = false; void d.offsetWidth; d.classList.add('is-open'); if (!fromRoute) d.querySelector('.icon-btn').focus({ preventScroll: true }); }
  else { d.classList.remove('is-open'); setTimeout(() => { if (!S.drawer) d.hidden = true; }, calm() ? 0 : 300); }
  $$('[data-act=filtres]').forEach((b) => b.setAttribute('aria-expanded', String(open)));
  if (!fromRoute) setHash(`#/cartes${open ? '?filtres=1' : ''}`);
}

export function mountCartes() {
  const q = $('#q');
  q.addEventListener('input', () => { S.f.q = q.value; refreshCartes(); });
  refreshCartes();
}
