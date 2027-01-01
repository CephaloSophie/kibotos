/** Mes séries et Mes classeurs : une baie de lames. */
import { $, $$, K, esc, icon, int, motion, nf2, plural } from '../outils.js';
import { head, lcd, topbar } from '../tete.js';

/* mes séries, mes classeurs : la baie.
   Chaque classeur est une lame enfichée dans une baie. De chant, elle montre son repère, son nom et sa
   colonne de segments ; au centre elle sort de la baie, pivote et présente sa façade, contacts allumés.
   Le noyau (KB.rayon) écrit --d et --a sur chaque lame, styles.css en tire tout le mouvement. */
const SEG_LAME = 16;
const baie = { quoi: 'classeurs', liste: [], rayon: null };

const etatLame = (c) => (!c.owned ? 'empty' : c.owned >= c.total ? 'complete' : 'partial');
// Un segment dès la première carte ; le dernier ne s'allume que lorsque tout y est.
const segments = (c) => ({ empty: 0, complete: SEG_LAME, partial: Math.min(SEG_LAME - 1, Math.max(1, Math.round(c.owned / c.total * SEG_LAME))) }[etatLame(c)]);
const ouvre = (c) => c.kb || `classeur:${c.id}:${c.niveau || 1}`;

function lameHTML(c) {
  const th = c.couverture;
  const code = c.voir.code ? esc(c.code) : '';
  const fois = c.fois ? `<span class="b-runs">${esc(c.fois)}</span>` : '';
  const coeur = icon('i-coeur', 'coeur');
  return `<div class="lame ${etatLame(c)}${c.favori ? ' aimee' : ''}" data-kb-livre="${esc(c.cle)}" style="--b-from:${th.from};--b-to:${th.to};--b-ink:${th.ink};--kb-matiere:${c.matiere};--lit:${segments(c)}">
    <button class="lame-bloc" type="button" data-kb="${esc(ouvre(c))}" aria-label="${esc(KB.libelleClasseur(c))}">
      <span class="lame-dos">
        <span class="dos-code">${code}</span>
        <span class="dos-nom"><span>${esc(c.titre)}</span></span>
        <i class="dos-vu"></i>
        <span class="dos-bas">${coeur}${fois}</span>
      </span>
      <span class="lame-face">
        <span class="spine"><i></i><i></i><i></i></span>
        <span class="cover">
          <span class="lbl">
            <span class="lbl-top"><span class="b-code">${code}</span>${fois}</span>
            <span class="b-name">${esc(c.titre)}</span>
            ${c.sous ? `<span class="b-alias">${esc(c.sous)}</span>` : ''}
          </span>
          <span class="face-vide">${coeur}</span>
          <span class="face-lcd">
            <span class="fl-t">${c.objectif ? esc(c.objectif.nom) : c.voir.valeur ? KB.eur(c.valueEur) : 'complété'}</span>
            <span class="fl-n"><b>${c.pct}<small> %</small></b><span>${c.owned} / ${c.total}</span></span>
            <i class="fl-vu"></i>
          </span>
        </span>
        <i class="face-contacts"></i>
      </span>
    </button></div>`;
}

// Une seule ligne : les filtres sur un bornier qui défile, le tri, et la recherche qui prend toute la place.
function commandeHTML() {
  const { q } = KB.bibliotheque.etat();
  return `<div class="bb" id="bb"${q ? ' data-cherche' : ''}>
    <div class="bb-filtres" id="bb-filtres" role="group" aria-label="Classeurs à montrer">${filtresHTML()}</div>
    <button class="bb-btn bb-tri" type="button" data-biblio-tri></button>
    <button class="bb-btn" type="button" data-biblio-chercher aria-controls="bb-q" aria-label="Chercher un classeur">${icon('i-search')}</button>${KB.mur.bouton('bb-btn', 'ic')}
    <label class="search bb-q" id="bb-q">${icon('i-search')}<span class="sr">Chercher un classeur</span>
      <input type="search" data-biblio-q enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Nom ou code" value="${esc(q)}">
      <button class="clear-q" type="button" data-act="biblio-fermer" aria-label="Fermer la recherche">${icon('i-close', 'ic-s')}</button>
    </label>
  </div>`;
}
const filtresHTML = () => KB.bibliotheque.filtres(baie.quoi).map((f) => `<button type="button" data-biblio-filtre="${f.cle}" aria-pressed="${f.actif}">${f.nom}<b>${f.n}</b></button>`).join('');
function direTri() {
  const t = KB.bibliotheque.tris().find((x) => x.actif);
  const b = $('[data-biblio-tri]');
  b.innerHTML = `${icon('i-sort-desc')}<span>${t.nom}</span>`;
  b.setAttribute('aria-label', `Tri : ${t.nom}. Passer au suivant`);
}

// « Mes séries » : une lame par série ; « Mes classeurs » : une par fois, chacune à sa couverture.
export function vBaie(quoi) {
  baie.quoi = quoi;
  const tous = quoi === 'series' ? K.mesSeries : K.mesClasseurs;
  const full = tous.filter((c) => etatLame(c) === 'complete').length;
  const classeurs = quoi === 'classeurs';
  const note = classeurs ? esc(KB.texteClasseurs()) : 'Suivre une autre série : <a href="#/series" data-kb="catalogue">catalogue</a>';
  return `${topbar()}
  <section class="screen biblio">
    ${head(classeurs ? 'Q3' : 'Q2', classeurs ? 'Mes classeurs' : 'Mes séries', `${tous.length} ${classeurs ? plural(tous.length, 'classeur', 'classeurs') : plural(tous.length, 'série', 'séries')} · ${full || 'aucun'} ${plural(full, 'complet', 'complets')}`)}
    ${tous.length > 1 ? commandeHTML() : ''}
    <div class="baie" id="baie">
      <div class="baie-voyants" id="baie-voyants" aria-hidden="true"></div>
      <span class="baie-tension" aria-hidden="true"></span>
      <div class="baie-rayon" id="baie-rayon" role="group" aria-label="${classeurs ? 'Mes classeurs' : 'Mes séries'}"></div>
      <p class="baie-vide" id="baie-vide"></p>
    </div>
    <div class="baie-cmd" id="baie-cmd"></div>
    <div class="mods" id="baie-releve"></div>
    ${note ? `<p class="shelf-note">${note}</p>` : ''}
    <p class="sr" id="baie-dit" aria-live="polite"></p>
  </section>`;
}
export function bindBaie() {
  baie.rayon = KB.rayon($('#baie-rayon'), { centre: presenter, memoire: baie.quoi });
  remplirBaie();
  if (!$('#bb')) return;
  direTri();
  const q = $('[data-biblio-q]');
  q.addEventListener('input', () => reglerBaie({ q: q.value }));
}
export function reglerBaie(choix) {
  KB.bibliotheque.regler(choix, baie.quoi);
  remplirBaie(!!choix.tri);
  const n = baie.liste.length;
  $('#baie-dit').textContent = n ? `${n} ${plural(n, 'classeur', 'classeurs')}` : '';
}

// Remplit la baie et anime le rangement ; `enTete` : on se place sur la première lame (un autre tri).
function remplirBaie(enTete) {
  const r = $('#baie-rayon'), avant = new Map(lamesVues().map((v) => [v.cle, v.x]));
  const list = baie.liste = KB.bibliotheque.liste(baie.quoi);
  r.innerHTML = list.map(lameHTML).join('');
  $('#baie-voyants').innerHTML = list.map((c) => `<i class="${etatLame(c)}"></i>`).join('');
  $('#baie-voyants').classList.toggle('dense', list.length > 40);
  $('.biblio').classList.toggle('vide', !list.length);
  $('#baie-vide').textContent = list.length ? '' : KB.bibliotheque.vide(baie.quoi);
  baie.rayon.maj();
  const x = r.scrollLeft;
  if (enTete && list.length) baie.rayon.aller(list[0].cle, 'auto');
  // Le noyau replace les lames à l'image qui suit un défilement : on mesure après lui, avant de peindre.
  if (r.scrollLeft === x) rangerLames(avant);
  else r.addEventListener('scroll', () => requestAnimationFrame(() => rangerLames(avant)), { once: true });
}
const lamesVues = () => $$('.lame-bloc').map((bloc) => {
  const b = bloc.getBoundingClientRect();
  return { bloc, cle: bloc.parentNode.dataset.kbLivre, x: b.left + b.width / 2 };
}).filter((v) => v.x > -60 && v.x < window.innerWidth + 60);
// Une lame déjà vue glisse à sa nouvelle place ; une nouvelle s'enfiche par le haut, du centre vers les bords.
function rangerLames(avant) {
  if (!motion()) return;
  const milieu = window.innerWidth / 2;
  lamesVues().forEach(({ bloc, cle, x }) => {
    if (avant.has(cle)) {
      const dx = avant.get(cle) - x;
      if (dx) bloc.animate([{ translate: `${dx}px 0` }, { translate: '0 0' }], { duration: 300, easing: 'cubic-bezier(.2, .9, .2, 1)' });
    } else {
      bloc.parentNode.animate([{ transform: 'translateY(-26px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
        { duration: 260, delay: Math.abs(x - milieu) * 0.7, easing: 'cubic-bezier(.3, 1.3, .5, 1)', fill: 'backwards' });
    }
  });
}

export function commanderBaie(el) {
  if (el.dataset.biblioFiltre) {
    $$('[data-biblio-filtre]').forEach((b) => b.setAttribute('aria-pressed', String(b === el)));
    el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: motion() ? 'smooth' : 'auto' });
    reglerBaie({ filtre: el.dataset.biblioFiltre });
  } else if ('biblioTri' in el.dataset) {
    const t = KB.bibliotheque.tris();
    reglerBaie({ tri: t[(t.findIndex((x) => x.actif) + 1) % t.length].cle });
    direTri();
  } else {
    $('#bb').setAttribute('data-cherche', '');
    $('[data-biblio-q]').focus();
  }
}

// La lame du centre : son voyant, ses commandes, son relevé.
function presenter(cle) {
  const i = baie.liste.findIndex((c) => c.cle === cle), c = baie.liste[i];
  $$('#baie-voyants .cur').forEach((v) => v.classList.remove('cur'));
  $('#baie-voyants').children[i].classList.add('cur');
  $('#baie-cmd').innerHTML = `
    <button class="btn-volt" type="button" data-kb="${esc(ouvre(c))}" aria-label="Ouvrir ${esc(c.titre)}">Ouvrir${icon('i-next')}</button>
    <button class="btn-set" type="button" data-kb="couverture:${esc(c.id)}:${c.niveau || 1}" aria-haspopup="dialog">${icon('i-palette')}Couverture</button>
    <button class="btn-set carre" type="button" data-kb="favori:${esc(cle)}" aria-pressed="${c.favori}" aria-label="Favori">${icon('i-coeur', 'coeur')}</button>`;
  const releve = (nom, v, unit) => `<div class="mod"><span class="mod-label">${nom}</span>${lcd(v, unit)}</div>`;
  $('#baie-releve').innerHTML = releve('exemplaires', int(c.ownedQty)) + releve('valeur', nf2.format(c.valueEur || 0), '€');
}

// Un cœur : la lame le porte aussitôt, sans changer de place ; elle ne sort que du filtre des favoris.
KB.bibliotheque.quandChange((cle, favori) => {
  const lame = $$('.lame').find((l) => l.dataset.kbLivre === cle);
  if (!lame) return;
  if (!favori && KB.bibliotheque.etat().filtre === 'favoris') remplirBaie();
  else {
    lame.classList.toggle('aimee', favori);
    lame.firstElementChild.setAttribute('aria-label', KB.libelleClasseur(baie.liste.find((c) => c.cle === cle)));
  }
  if ($('#bb')) $('#bb-filtres').innerHTML = filtresHTML();
});
