/** Ce que dessine l'écran d'ajout : la saisie, les suggestions, les lignes du filet. */
import { K, esc, ico, pad3, sansAccent, src } from '../outils.js';
import { cartes, etat, parIndex } from '../donnees.js';
import { fmtProf } from '../lieux.js';

export function gabarit(flotteurs) {
  return '<div class="ajout-tete"><p class="kicker">En surface · ' + fmtProf(0) + '</p>' +
      '<a class="bouton-rond" href="' + (etat.retourAjout || '#/accueil') + '" aria-label="Fermer la fenêtre d’ajout">' + ico('i-fermer') + '</a></div>' +
    '<div class="titre" style="padding-top:2px"><h1>Ajouter des cartes</h1><p class="sous">Chaque prise remonte en tête du filet.</p></div>' +
    '<div class="saisie">' +
      '<label for="champ">Numéro ou nom</label>' +
      '<div class="saisie__champ" data-kb-champ>' + ico('i-loupe') +
        '<input id="champ" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="' + esc(K.exemple + ', ' + K.exempleIndex) + ' ou un nom" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="sugg">' +
        '<button type="button" class="saisie__camera" data-kb="camera" aria-label="Lire une carte avec la caméra">' + ico('i-camera') + '</button></div>' +
      '<div class="suggestions" id="sugg" role="listbox" aria-label="Suggestions" hidden></div>' +
      '<p class="saisie__aide">Entrée ajoute la suggestion en surbrillance.</p>' +
    '</div>' +
    '<div class="filet-tete"><div><h2>Le filet</h2><p id="nb-lignes"></p></div><div class="ralingue" aria-hidden="true">' + new Array(flotteurs + 1).join('<i></i>') + '</div></div>' +
    '<div class="lot" id="lot"></div>' +
    '<div id="filet-vide"></div>' +
    '<section class="peche" aria-labelledby="peche-t"><h3 id="peche-t">Pêcher une manquante</h3><div class="peche__liste" id="peche"></div></section>';
}
export const VALIDER = '<div class="valider"><p class="valider__txt" id="valider-txt"></p><button type="button" class="bouton-plein" data-act="valider">' + ico('i-filet') + 'Valider le lot</button></div>';

/** Les cartes que désigne une saisie : un numéro, ou un bout de nom. */
export function proposer(q) {
  q = q.trim();
  if (!q) return [];
  const m = q.match(/^(\d{1,3})(?:\s*\/\s*[A-Za-z0-9]*)?$/);
  if (m) {
    const n = +m[1], exact = parIndex.get(n), res = exact ? [exact] : [];
    if (q.indexOf('/') < 0) cartes.forEach(function (c) { if (c !== exact && String(c.index).indexOf(m[1]) === 0) res.push(c); });
    return res.slice(0, 6);
  }
  const s = sansAccent(q);
  const debut = [], dedans = [];
  cartes.forEach(function (c) { const nn = sansAccent(c.name); if (nn.indexOf(s) === 0) debut.push(c); else if (nn.indexOf(s) > 0) dedans.push(c); });
  return debut.concat(dedans).slice(0, 6);
}

export function htmlProposition(c, i) {
  const dansLot = etat.lot.find(function (l) { return l.index === c.index; });
  return '<button type="button" class="sugg" role="option" id="sg-' + i + '" data-index="' + c.index + '" aria-selected="' + (i === 0) + '">' +
    '<img src="' + src(c) + '" alt="" decoding="async"><span class="sugg__t"><b>' + esc(c.name) + '</b><small>' + c.number + ' · ' + esc(c.rarity) + '</small></span>' +
    '<span class="sugg__q' + (c.qty ? '' : ' manque') + '">' + (dansLot ? 'filet ×' + dansLot.qty : c.qty ? 'déjà ×' + c.qty : 'manquante') + '</span></button>';
}

export function htmlLigne(l, derniere) {
  const c = parIndex.get(l.index);
  return '<div class="ligne" data-index="' + l.index + '">' +
    '<img src="' + src(c) + '" alt="" decoding="async">' +
    '<div class="ligne__t"><b>' + esc(c.name) + '</b><small>' + c.number + ' · ' + (c.qty ? 'déjà ×' + c.qty : 'nouvelle') + '</small>' +
      (derniere ? '<span class="tete-tag">dernière prise</span>' : '') + KB.lot.puce(l) + '</div>' +
    '<div class="pas" role="group" aria-label="Quantité pour ' + esc(c.name) + '">' +
      '<button type="button" data-moins="' + l.index + '" aria-label="Un de moins">' + ico('i-moins') + '</button>' +
      '<output class="num" aria-live="polite">' + l.qty + '</output>' +
      '<button type="button" data-plus="' + l.index + '" aria-label="Un de plus">' + ico('i-plus') + '</button></div></div>';
}

export function filetVide() {
  return '<div class="filet-vide"><svg viewBox="0 0 150 70" aria-hidden="true"><path d="M8 14c45 10 89 10 134 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M16 16 75 62l59-46M38 19l37 30 37-30M28 30c31 8 63 8 94 0M50 46c17 4 33 4 50 0" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity=".6"/><circle cx="8" cy="14" r="6" fill="#FF7A62"/><circle cx="142" cy="14" r="6" fill="#FF7A62"/></svg>' +
      '<b>Le filet est vide</b><p>Tapez un numéro (' + esc(K.exemple + ', ' + K.exempleIndex) + ') ou un nom. La dernière carte saisie remonte toujours en tête.</p></div>';
}

export function htmlPrise(c) {
  return '<button type="button" class="peche__carte" data-prise="' + c.index + '" aria-label="Ajouter ' + esc(c.name) + ', n° ' + pad3(c.index) + '">' +
    '<span class="i"><img src="' + src(c) + '" alt="" loading="lazy" decoding="async"></span><b>' + pad3(c.index) + '</b><small>' + esc(c.name) + '</small></button>';
}
