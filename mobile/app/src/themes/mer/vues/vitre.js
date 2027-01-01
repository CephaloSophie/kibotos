/** Ce que dessine l'écran du classeur : la vitre et ses pochettes, la feuille des pages. */
import { esc, ico, pad3, pluriel, src } from '../outils.js';
import { COLS, ROWS, etat, serieReelle } from '../donnees.js';
import { direCarte, fiole, marqueTirage } from '../objectif.js';
import { coquilleSVG, fmtProf, tete } from '../lieux.js';

export function htmlPoches(page) {
  let h = '';
  const rangees = KB.classeur.pochettes(page);
  for (let k = 0; k < rangees.length; k++) {
    const c = rangees[k];
    if (!c) h += '<div class="poche poche--hors" aria-hidden="true"' + KB.classeur.poche(page, k) + '></div>';
    else if (c.qty > 0) {
      h += '<a class="poche" href="#/carte/' + c.index + '" aria-label="' + direCarte(c) + '">' +
        '<img src="' + src(c) + '" alt="" decoding="async" draggable="false">' + (c.qty > 1 ? '<span class="poche__qte">×' + c.qty + '</span>' : '') + marqueTirage(c) + KB.classeur.marque(c) + '</a>';
    } else {
      h += '<a class="poche poche--sable" href="#/carte/' + c.index + '"' + KB.classeur.poche(page, k) + ' aria-label="Pochette vide : n° ' + pad3(c.index) + ', ' + esc(c.name) + ', manquante">' +
        '<span class="no">' + pad3(c.index) + '</span><span class="nm">' + esc(c.name) + '</span>' + KB.classeur.marque(c) + '</a>';
    }
  }
  return '<div class="poches" data-cols="' + KB.classeur.colonnes() + '">' + h + '</div>';
}

export function gabarit(page) {
  return tete('classeur', '<button class="bouton-rond" type="button" data-kb="livre" aria-label="Grand classeur : deux pages, téléphone couché">' + ico('i-couche') + '</button><button type="button" class="bouton-rond" data-kb="reglages-classeur" aria-label="Ce classeur : couverture, format, pochettes vides" aria-haspopup="dialog">' + ico('i-palette') + '</button>' +
    '<button type="button" class="bouton-rond bouton-rond--texte" data-act="reglages" aria-label="Les pages du classeur" aria-haspopup="dialog">' + ico('i-gouvernail') + '<span>Pages</span></button>', true) +
    '<div class="classeur-tete"><div class="titre">' + (fiole() || '<p class="kicker">Les abysses · ' + fmtProf(200) + '</p>') + '<h1>' + esc(serieReelle.name) + '</h1>' +
    '<p class="sous">Classeur · ' + serieReelle.code + ' · ' + ROWS + ' × ' + COLS + ' pochettes</p></div></div>' +
    '<div class="hublot-zone">' +
      '<div class="hublot" id="hublot" style="--cols:' + COLS + ';--rows:' + ROWS + '">' +
        '<div class="vitre" id="vitre" aria-live="polite">' +
          '<div class="vitre__caustiques" aria-hidden="true"></div><div class="vitre__caustiques vitre__caustiques--2" aria-hidden="true"></div>' +
          '<div class="vitre__reflet" aria-hidden="true"></div>' + htmlPoches(page) +
        '</div>' +
        '<div class="perle-medaille" role="img" aria-label="Page complète : une perle près de sa coquille" hidden>' + coquilleSVG() + '</div>' +
      '</div>' +
      '<div class="pilote">' +
        '<button type="button" class="pilote__btn" data-act="prec" aria-label="Page précédente">' + ico('i-prec') + '</button>' +
        '<div class="pilote__page"><div class="p" id="no-page">' + KB.classeur.repere(page) + '</div><div class="pilote__etat" id="etat-page"></div></div>' +
        '<button type="button" class="pilote__btn" data-act="suiv" aria-label="Page suivante">' + ico('i-suiv') + '</button>' +
      '</div>' +
    '</div>';
}

export function feuilleDesPages() {
  return '<div class="feuille-voile" data-act="fermer-reglages"></div>' +
    '<section class="feuille" id="reglages" role="dialog" aria-modal="true" aria-labelledby="reg-t" inert>' +
      '<div class="feuille__poignee" aria-hidden="true"></div>' +
      '<div class="feuille__tete"><h2 id="reg-t">Les pages du classeur</h2><button type="button" class="bouton-rond" data-act="fermer-reglages" aria-label="Fermer les réglages">' + ico('i-fermer') + '</button></div>' +
      '<label class="interrupteur"><span class="interrupteur__txt"><strong>Marquer les pages complètes</strong><small>Une coquille et sa perle sur chaque page pleine</small></span>' +
        '<input type="checkbox" id="marquer"' + (etat.marquer ? ' checked' : '') + '><span class="interrupteur__coque" aria-hidden="true"></span></label>' +
      '<div class="carte-pages__tete"><h3>Carte des pages</h3></div>' +
      '<p class="carte-pages__bilan" id="bilan"></p>' +
      '<div class="carte-pages" id="carte-pages"></div>' +
      '<button type="button" class="bouton-plein" data-act="manquante">' + ico('i-plonger') + 'Aller à la prochaine à trouver</button>' +
    '</section>';
}

/* Ce qui reste à trouver sur la page : les tirages s'y comptent sous la marque de leurs pochettes. */
export function direReste(st) {
  if (st.status === 'vide') return 'page vide · ' + pluriel(st.vides, 'manquante', 'manquantes');
  const t = st.tirages, dit = st.vides ? [t.length ? pluriel(st.vides, 'vide', 'vides') : pluriel(st.vides, 'pochette vide', 'pochettes vides')] : [];
  if (t.length) {
    const memes = t.every(function (nom) { return nom === t[0]; });
    dit.push('<span class="tirage-manque">+ ' + t.length + ' ' + (memes ? esc(t[0]) : 'tirages') + '</span>');
  }
  return dit.join(' · ');
}

export function htmlCase(s, courante) {
  const lib = s.status === 'complete' ? 'complète' : s.status === 'vide' ? 'vide' : 'incomplète';
  return '<button type="button" class="case case--' + s.status + '" data-page="' + s.page + '"' + (s.page === courante ? ' aria-current="page"' : '') +
    ' aria-label="Page ' + s.page + ', ' + lib + ', ' + s.faites + ' sur ' + s.slots + '">' +
    '<span class="case__eau" style="--niv:' + Math.round(s.faites / s.slots * 100) + '%"></span>' +
    '<span class="case__no">' + s.page + '</span><span class="case__jauge">' + s.faites + '/' + s.slots + '</span>' +
    (s.status === 'complete' ? '<span class="case__perle" aria-hidden="true"></span>' : '') + '</button>';
}
