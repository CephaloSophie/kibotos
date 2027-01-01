/** Mes séries et Mes classeurs : un râtelier de livres. */
import { $, K, calm, esc, icon, num, plural } from '../outils.js';
import { BIBLIO, S } from '../donnees.js';
import { EMBER } from './classeur.js';
import { bladePaths } from '../foyer.js';
import { TITLES } from '../adresse.js';

// Des livres ferrés, froids sur les côtés, qui passent un à un devant la gueule du four. « Mes séries » en
// range un par série, « Mes classeurs » un par fois. Le noyau fait défiler (KB.rayon) et écrit --d et --a
// sur chaque livre ; la chaleur, le pivot et l'écart s'en déduisent dans styles.css.
const codeLivre = (c) => c.kb || `classeur:${c.id}:${c.niveau || 1}`;

function livreHTML(c) {
  const t = c.couverture, v = c.voir;
  const plein = c.total > 0 && c.owned >= c.total;
  // Le plus long mot règle le corps du titre : « Crépusculaire » tient sur une ligne, sans césure.
  const mot = Math.max(...c.titre.split(/\s+/).map((m) => m.length));
  const coeur = icon('i-coeur', 'lv-coeur');
  return `<button type="button" class="livre${c.favori ? ' is-favori' : ''}" data-kb-livre="${c.cle}" data-kb="${codeLivre(c)}" aria-label="${esc(KB.libelleClasseur(c))}"
      style="--from:${t.from};--to:${t.to};--ink:${t.ink};--accent:${t.accent};--matiere:${c.matiere};--fond:${c.fond};--p:${c.total ? Math.min(1, c.owned / c.total).toFixed(3) : 0};--mot:${mot}">
    <span class="lv-corps">
      <span class="lv-dos">
        <span class="lv-code">${v.code ? esc(c.code) : ''}</span>
        <span class="lv-nom">${esc(c.titre)}</span>
        <span class="lv-pied">${coeur}<b>${c.fois}</b></span>
        <i class="lv-coulee"></i>
      </span>
      <span class="lv-plat">
        ${icon('i-flamme', 'lv-sceau')}
        <span class="lv-tete">${v.code ? `<b class="lv-sigle">${esc(c.code)}</b>` : ''}${coeur}${c.fois ? `<b class="lv-fois">${c.fois}</b>` : ''}</span>
        <span class="lv-titre">${esc(c.titre)}</span>
        ${c.sous ? `<span class="lv-sous">${esc(c.sous)}</span>` : ''}
        ${plein ? `<span class="brand">${icon('i-marteau')}<span>Complet</span></span>` : ''}
        <span class="lv-mesure">
          ${v.pourcentage ? `<b class="lv-part">${c.pct}<small>%</small></b>` : ''}
          <span class="lv-compte">${c.objectif ? `<i>${esc(c.objectif.nom)}</i>` : ''}${v.cartes ? `<b>${num(c.owned)} / ${num(c.total)}</b>` : ''}${v.valeur ? `<b>${KB.eur(c.valueEur || 0)}</b>` : ''}</span>
        </span>
      </span>
    </span>
  </button>`;
}

/** Les flammes du four, taillées comme les lames du menu : [place, part de la hotte, largeur, sorte]. */
const FEU = [
  [22, 0.55, 25, 'froide'], [79, 0.62, 25, 'froide'], [51, 0.86, 26, 'froide'],
  [2, -0.6, 17, 'std'], [98, -0.8, 17, 'std'], [15, 0.14, 20, 'std'], [87, 0.22, 20, 'std'], [35, 0.62, 21, 'std'], [68, 0.5, 21, 'std'], [51, 0.72, 17, 'vive'],
];
const feuHTML = () => FEU.map(([x, h, w, k], i) => `<svg class="lame" viewBox="-22 -100 44 100" preserveAspectRatio="none" style="--x:${x}%;--t:${h};--i:${i}"><g transform="rotate(-90)">${bladePaths(100, w, k)}</g></svg>`).join('');

export function viewRatelier(quoi) {
  S.quoi = quoi;
  const n = (quoi === 'series' ? K.mesSeries : K.mesClasseurs).length;
  const l = quoi === 'classeurs' && K.limiteClasseurs;
  S.cherche = n > 1 && !!BIBLIO.etat().q;
  return `<section class="screen ratelier">
    <header class="rt-head">
      <div>
        <p class="kicker">${quoi === 'series' ? plural(n, 'série', 'séries') : plural(n, 'classeur', 'classeurs')}${l ? ` sur ${num(l.max)}` : ''}</p>
        <h1 class="title">${TITLES[quoi]}</h1>
      </div>
      <button type="button" class="thermo-btn ch" data-kb="catalogue" aria-haspopup="dialog" aria-label="Suivre une autre série">${icon('i-plus')}<span>Série</span></button>
    </header>
    ${n > 1 ? tamisHTML() : ''}
    <div class="rt-scene" id="rt-scene">
      <div class="four" aria-hidden="true"><div class="four-gueule"><div class="four-feu" id="four-feu">${feuHTML()}</div></div></div>
      <div class="rayon" id="rayon" role="group" aria-label="${TITLES[quoi]}, à faire glisser"></div>
      <div class="rayon-vide" id="rayon-vide" role="status"></div>
      <div class="shelf" aria-hidden="true"><span></span><span></span></div>
    </div>
    <div class="rt-gestes sole" id="rt-gestes"></div>
  </section>`;
}

/** Filtrer, trier, chercher : une ligne. Chercher la recouvre, le temps d'écrire. */
function tamisHTML() {
  const e = BIBLIO.etat();
  return `<div class="tamis${S.cherche ? ' is-cherche' : ''}" id="tamis">
    <div class="tamis-rail"><div class="rail" role="group" aria-label="Quels classeurs montrer">
      ${BIBLIO.filtres(S.quoi).map((f) => `<button type="button" class="seg" data-act="biblio-filtre" data-biblio-filtre="${f.cle}" aria-pressed="${f.actif}"><b>${f.nom}</b><small>${f.n}</small></button>`).join('')}
    </div></div>
    <button type="button" class="thermo-btn ch" data-act="biblio-tri" data-biblio-tri>${triHTML()}</button>
    <button type="button" class="icon-btn ch" data-act="biblio-chercher" data-biblio-chercher aria-label="Chercher un classeur">${icon('i-chercher')}</button>${KB.mur.bouton('icon-btn ch', 'ic')}
    <label class="search ch">${icon('i-chercher')}<span class="vh">Chercher un classeur par titre, série ou code</span>
      <input type="search" data-biblio-q placeholder="Titre, série ou code" value="${esc(e.q)}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></label>
    <button type="button" class="icon-btn ch tamis-fermer" data-act="biblio-fermer" aria-label="Fermer la recherche">${icon('i-fermer')}</button>
  </div>`;
}
const triHTML = () => `${icon('i-trier')}<span><span class="vh">Trier par : </span>${BIBLIO.tris().find((t) => t.actif).nom}</span>`;

/** Les livres seuls : le champ de recherche garde le doigt et le clavier. */
function dessinerRayon() {
  const liste = S.livres = BIBLIO.liste(S.quoi);
  const r = $('#rayon');
  r.innerHTML = liste.map(livreHTML).join('');
  r.classList.add('se-range');
  clearTimeout(S.rangeTimer);
  S.rangeTimer = setTimeout(() => r.classList.remove('se-range'), 700);
  $('#rt-scene').classList.toggle('is-froid', !liste.length);
  $('#rayon-vide').innerHTML = liste.length ? '' : `${EMBER}<p>${esc(BIBLIO.vide(S.quoi))}</p>`;
  if (!liste.length) $('#rt-gestes').innerHTML = '';
  S.rayon.maj();
}

/** Un livre entre devant le four : ses gestes passent sous le pouce, et le soufflet donne. */
function auFour(cle) {
  const c = S.livres.find((x) => x.cle === cle);
  if (!c) return;
  $('#rt-gestes').innerHTML = `<button type="button" class="icon-btn ch rt-coeur" data-kb="favori:${c.cle}" aria-pressed="${c.favori}" aria-label="Favori : ${esc(c.titre)}">${icon('i-favori')}${icon('i-coeur')}</button>
    <button type="button" class="thermo-btn ch" data-kb="couverture:${c.cle}" aria-haspopup="dialog">${icon('i-palette')}<span>Couverture</span></button>
    <button type="button" class="btn-molten ch" data-kb="${codeLivre(c)}"><span>Ouvrir</span>${icon('i-suiv')}</button>`;
  if (!calm()) $('#four-feu').animate([{ transform: 'none' }, { transform: 'scaleY(1.16)', offset: .3 }, { transform: 'none' }], { duration: 460, easing: 'ease-out' });
}

export function mountRatelier() {
  S.rayon = KB.rayon($('#rayon'), { centre: auFour, memoire: S.quoi });
  // Un seul classeur : pas de tamis, donc aucun moyen de défaire un filtre retenu d'avant.
  if (!$('#tamis')) BIBLIO.regler({ filtre: 'tous', q: '' });
  dessinerRayon();
  const q = $('[data-biblio-q]');
  if (q) q.addEventListener('input', () => { BIBLIO.regler({ q: q.value }); dessinerRayon(); });
}

export function filtrerRatelier(bouton) {
  BIBLIO.regler({ filtre: bouton.dataset.biblioFiltre });
  majTamis();
  bouton.scrollIntoView({ inline: 'center', block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  dessinerRayon();
}
export function trierRatelier(bouton) {
  const tris = BIBLIO.tris();
  const i = tris.findIndex((t) => t.actif);
  BIBLIO.regler({ tri: tris[(i + 1) % tris.length].cle });
  bouton.innerHTML = triHTML();
  dessinerRayon();
}
export function chercherRatelier(ouvre) {
  const t = $('#tamis'), q = $('[data-biblio-q]');
  S.cherche = ouvre;
  t.classList.toggle('is-cherche', ouvre);
  if (ouvre) { q.focus(); return; }
  if (q.value) { q.value = ''; BIBLIO.regler({ q: '' }); dessinerRayon(); }
  $('[data-biblio-chercher]').focus({ preventScroll: true });
}
function majTamis() {
  for (const f of BIBLIO.filtres(S.quoi)) {
    const b = $(`[data-biblio-filtre="${f.cle}"]`);
    if (!b) continue;
    b.setAttribute('aria-pressed', String(f.actif));
    b.lastElementChild.textContent = f.n;
  }
}
/** Un cœur posé ou retiré : le livre le porte, mais reste à sa place jusqu'au prochain tri. */
export function coeurChange(cle, oui) {
  const l = $(`[data-kb-livre="${cle}"]`);
  if (!l) return;
  l.classList.toggle('is-favori', oui);
  majTamis();
}
