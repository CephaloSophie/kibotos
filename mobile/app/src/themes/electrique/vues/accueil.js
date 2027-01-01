/** Le tableau de bord. */
import { $$, K, esc, eur, icon, int, motion, nf2, shortDate } from '../outils.js';
import { S, THEMES, but, cards, lastArrival, pct, src, totals } from '../donnees.js';
import { head, lcd, topbar } from '../tete.js';

export function vAccueil() {
  const t = totals();
  const o = KB.objectifs.actif(), vise = but();
  const SEG = 28;
  const lit = Math.round((o.pct / 100) * SEG);
  const unites = o.total > o.cartes ? 'cartes et tirages' : 'cartes différentes';
  let seg = '';
  for (let i = 0; i < SEG; i++) seg += `<i class="${i < lit - 1 ? 'on' : i === lit - 1 ? 'edge' : ''}"></i>`;

  const owned = cards.filter((c) => c.qty > 0);
  const dear = owned.slice().sort((a, b) => b.price - a.price || a.index - b.index)[0];
  const rep = owned.slice().sort((a, b) => b.qty - a.qty || a.index - b.index)[0];
  const last = lastArrival();

  // Groupé par tranches au-delà de 8 exemplaires (KB.repartition) : une barre par quantité ne tient plus.
  const dist = KB.repartition(cards).map((d) => ({ n: d.court, long: d.long, count: d.n, min: d.min, max: d.max }));
  const maxC = Math.max(...dist.map((d) => d.count), 1);
  const cols = `style="grid-template-columns:repeat(${dist.length},1fr)"` + (dist.length > 8 ? ' data-dense' : '');
  // Une tranche s'écrit sur deux lignes, coupée avant le tiret : « ×10 / –19 ».
  const axe = (d) => (d.min === d.max ? '×' + d.min : d.max === Infinity ? '×' + d.min + '+' : `×${d.min}<br>–${d.max}`);

  const mod = (label, v, note, preset, cls) => `<a class="mod ${cls || ''}" href="#/cartes" data-preset="${preset}">
      <span class="mod-label">${label}</span>${lcd(v)}<span class="mod-note">${note}</span></a>`;
  const pick = (k, c, v) => `<a class="pick" href="#/carte/${c.index}">
      <img src="${src(c)}" alt="" width="444" height="620" loading="lazy" decoding="async">
      <span><span class="pick-k">${k}</span><span class="pick-n">${esc(c.name)}</span></span>
      <span class="pick-v">${v}</span></a>`;

  return `${topbar()}
  <section class="screen accueil">
    ${head('Q1', 'Tableau de bord', `Série ${S.code} · ${esc(S.name)}`)}
    <button class="bin-switch" type="button" data-kb="choisir-classeur" aria-haspopup="dialog">
      <span class="bs-code" aria-hidden="true" style="background:${(K.mesClasseurs.find((x) => x.courant) || { fond: 'none' }).fond};color:${THEMES[(K.mesClasseurs.find((x) => x.courant) || S).theme].ink}">${S.code}</span>
      <span class="bs-t"><small>Classeur affiché${S.accueil === K.niveau ? ' · accueil' : ''}</small><b>${esc(K.niveauTitre)}</b></span>
      <span class="bs-go">${icon('i-switch')}Changer</span>
    </button>
    <div class="hero">
      <div class="hero-top">${vise
        ? `<button class="hero-but" type="button" data-kb="objectifs" aria-haspopup="dialog" aria-label="Objectif : ${esc(vise.nom)}, ${pct(vise)} %. En changer">${icon('i-objectif')}<span class="tagline">${esc(vise.nom)}</span></button><span class="hero-u">${unites}</span>`
        : `<span class="tagline">${unites}</span><span class="hero-u">${o.total} au catalogue</span>`}</div>
      <div class="hero-num">
        <span><span class="big">${o.owned}</span><span class="of">/ ${o.total}</span></span>
        <span class="hero-pct"><b>${pct(o)} %</b><span>progression</span></span>
      </div>
      <div class="charge" role="img" aria-label="Progression : ${pct(o)} %, ${o.owned} ${unites} sur ${o.total}">${seg}</div>
      <div class="hero-foot"><span>${vise && vise.cle ? 'Progression de l’objectif' : 'Progression de la série'}</span><a href="#/cartes" data-preset="missing">${o.manque} ${o.cle ? 'à trouver' : 'manquantes'} →</a></div>
    </div>

    <h2 class="sec-h">Compteurs <small>ce que vous détenez</small></h2>
    <div class="mods">
      ${mod('exemplaires', int(t.qty), 'doublons compris', 'owned')}
      ${mod('cartes en double', int(t.dupCards), 'au moins 2 fois', 'dup')}
      ${mod('exemplaires en trop', int(t.extra), 'au-delà du premier', 'dup', 'warn')}
      ${o.cle ? mod('à trouver', int(o.manque), unites, 'missing', 'warn') : mod('manquantes', int(o.manque), 'pochettes vides', 'missing', 'warn')}
      <a class="mod wide" href="#/cartes" data-preset="value" aria-label="valeur : ${eur(t.value)}">
        <span class="mod-l"><span class="mod-label">valeur</span><span class="mod-note">exemplaires compris</span></span>
        ${lcd(nf2.format(t.value), '€')}
      </a>
    </div>

    ${dear ? `<h2 class="sec-h">Relevés <small>pièces remarquables</small></h2>
    <div class="picks">
      ${pick('la plus chère possédée', dear, eur(dear.price))}
      ${pick('la plus répétée', rep, '×' + rep.qty)}
      ${pick('la dernière arrivée', last, last.seq ? 'auj.' : shortDate(last.firstAt))}
    </div>` : ''}

    <h2 class="sec-h">Répartition <small>par nombre d’exemplaires</small></h2>
    <figure class="scope" style="margin:0 16px">
      <div class="bars" ${cols} role="img" aria-label="Cartes détenues : ${dist.map((d) => `${d.count} à ${d.long}`).join(', ')}">
        ${dist.map((d) => `<div class="bar"><b>${d.count}</b><i style="height:calc((100% - 20px) * ${(d.count / maxC).toFixed(3)})"></i></div>`).join('')}
      </div>
      <div class="bars-x" ${cols} aria-hidden="true">${dist.map((d) => `<span>${axe(d)}</span>`).join('')}</div>
      <figcaption>Nombre de cartes détenues ×1, ×2… ×${dist[dist.length - 1].n}. Les ${t.missing} manquantes n’y figurent pas.</figcaption>
    </figure>
  </section>`;
}
// Mise sous tension des afficheurs : tous les segments s'allument, puis la mesure.
export function lcdSelfTest() {
  if (!motion()) return;
  $$('.lcd .val').forEach((v) => {
    const real = v.textContent;
    v.textContent = real.replace(/\d/g, '8');
    v.style.opacity = '.55';
    setTimeout(() => { v.textContent = real; v.style.opacity = ''; }, 380 + Math.random() * 160);
  });
}
