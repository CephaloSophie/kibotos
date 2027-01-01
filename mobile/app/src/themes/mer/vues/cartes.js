/** Mes cartes. */
import { $, $$, K, esc, eur, ico, mvtReduit, pad3, src } from '../outils.js';
import { cartes, etat } from '../donnees.js';
import { direCarte, marqueTirage } from '../objectif.js';
import { fmtProf, tete } from '../lieux.js';
import { FILTRES, TRIS, filtrees, libelleFiltre, roseSVG, trier } from './filtres.js';
import { ecrireQuery } from '../adresse.js';

export function ecranCartes(el, r, calque) {
  el.innerHTML = tete('cartes') +
    '<div class="titre"><p class="kicker">Pleine eau · ' + fmtProf(40) + '</p><h1>Mes cartes</h1></div>' +
    '<div class="recherche" role="search">' +
      '<label class="recherche__champ">' + ico('i-loupe') + '<span class="vh">Chercher une carte</span>' +
        '<input type="search" id="q" placeholder="Nom ou numéro" autocomplete="off" enterkeyhint="search" value="' + esc(etat.q) + '">' +
        '<button type="button" class="recherche__vider" data-act="vider" aria-label="Effacer la recherche"' + (etat.q ? '' : ' hidden') + '>' + ico('i-fermer') + '</button></label>' +
      '<button type="button" class="sonar-btn" data-act="sonar" aria-label="Ouvrir le sonar : filtres et tri" aria-haspopup="dialog" aria-controls="sonar">' + ico('i-sonar') + '<span class="sonar-btn__t" aria-hidden="true">Filtres</span><span class="compte" hidden></span></button>' +
    '</div>' +
    '<p class="resume" id="resume" aria-live="polite"></p>' +
    '<button type="button" class="lien-histo" data-kb="historique" aria-haspopup="dialog">' + ico('i-historique') + 'Historique : ajouts, échanges, ventes</button>' +
    '<div class="grille" id="grille"></div>';

  calque.innerHTML = '<section class="sonar" id="sonar" role="dialog" aria-label="Sonar : filtres et tri" inert>' +
    '<div class="sonar__balayage" aria-hidden="true"></div><div class="sonar__onde" aria-hidden="true"></div>' +
    '<div class="sonar__tete"><h2>Sonar <b class="num" id="echos"></b><span>cartes trouvées</span></h2>' +
      '<button type="button" class="bouton-rond" data-act="fermer-sonar" aria-label="Fermer le sonar">' + ico('i-fermer') + '</button></div>' +
    '<p class="sonar__lbl">Profondeur · ce que je cherche</p>' +
    '<div class="profondeur" role="group" aria-label="Filtrer les cartes">' + FILTRES.map(function (f) {
      return '<button type="button" class="palier" data-filtre="' + f.id + '"><span class="palier__plomb" aria-hidden="true"><i></i></span><b class="num" data-n="' + f.id + '"></b><span>' + libelleFiltre(f) + '</span></button>';
    }).join('') + '</div>' +
    '<div class="cap"><div><p class="sonar__lbl">Cap · trier par</p><div class="rose" role="group" aria-label="Trier par">' + roseSVG() +
      TRIS.map(function (t) { return '<button type="button" class="cap__pt cap__pt--' + t.pos + '" data-tri="' + t.id + '">' + t.label + '</button>'; }).join('') + '</div></div>' +
      '<div><p class="sonar__lbl">Sens</p><div class="sens" role="group" aria-label="Sens du tri">' +
        '<button type="button" data-sens="asc">' + ico('i-montant') + 'Croissant</button>' +
        '<button type="button" data-sens="desc">' + ico('i-descendant') + 'Décroissant</button></div>' +
        '<p class="sens__note">La rose pointe le tri ; la marée, son sens.</p></div>' +
    '</div>' +
    '<p class="sonar__lbl">Listes de favoris</p>' +
    '<div class="bancs" role="group" aria-label="Liste de favoris">' +
      '<button type="button" class="banc" data-banc="">Toutes les cartes</button>' +
      K.favorites.map(function (f) { return '<button type="button" class="banc" data-banc="' + f.id + '" style="--c:' + f.color + '"><i aria-hidden="true"></i>' + esc(f.name) + ' <em data-banc-n="' + f.id + '"></em></button>'; }).join('') +
    '</div>' +
  '</section>';

  const sonar = $('#sonar', calque), grille = $('#grille', el), onde = $('.sonar__onde', calque);
  let sonarOuvert = false;

  function tuile(c) {
    const fav = c.favorites.length ? '<span class="tuile__fav" aria-hidden="true">' + ico('i-favori-plein') + '</span>' : '';
    if (c.qty > 0) {
      return '<a class="tuile" href="#/carte/' + c.index + '" aria-label="' + direCarte(c) + '">' +
        '<span class="tuile__img"><img src="' + src(c) + '" alt="" loading="lazy" decoding="async">' + (c.qty > 1 ? '<span class="tuile__qte">×' + c.qty + '</span>' : '') + marqueTirage(c) + fav + '</span>' +
        '<span class="tuile__no"><span>' + pad3(c.index) + '</span><span>' + eur(c.price) + '</span></span><span class="tuile__nom">' + esc(c.name) + '</span></a>';
    }
    return '<a class="tuile tuile--manque" href="#/carte/' + c.index + '" aria-label="' + esc(c.name) + ', n° ' + pad3(c.index) + ', manquante">' +
      '<span class="tuile__img"><img src="' + src(c) + '" alt="" loading="lazy" decoding="async">' + fav +
      '<span class="tuile__manque"><b>' + pad3(c.index) + '</b><span>manquante</span></span></span>' +
      '<span class="tuile__no"><span>' + pad3(c.index) + '</span><span>' + eur(c.price) + '</span></span><span class="tuile__nom">' + esc(c.name) + '</span></a>';
  }

  function maj(ping) {
    const liste = filtrees().sort(trier);
    grille.innerHTML = liste.length ? liste.map(tuile).join('') :
      '<p class="grille__vide"><b>Aucun écho</b>Rien ne répond au sonar. Essayez un autre nom, ou « Toutes ».</p>';
    const f = FILTRES.find(function (x) { return x.id === etat.filtre; }), t = TRIS.find(function (x) { return x.id === etat.tri; });
    const banc = etat.banc && K.favorites.find(function (x) { return x.id === etat.banc; });
    $('#resume', el).innerHTML = '<strong class="num">' + liste.length + '</strong>' + (liste.length > 1 ? 'cartes' : 'carte') +
      ' <span class="etiq">' + libelleFiltre(f) + '</span> <span class="etiq">' + ico(etat.sens === 'asc' ? 'i-montant' : 'i-descendant') + t.label.toLowerCase() + '</span>' +
      (banc ? ' <span class="etiq">' + esc(banc.name) + '</span>' : '') + (etat.q ? ' <span class="etiq">« ' + esc(etat.q) + ' »</span>' : '');
    $('#echos', calque).textContent = liste.length;
    const base = filtrees(true);
    FILTRES.forEach(function (fx) { $('[data-n="' + fx.id + '"]', calque).textContent = base.filter(fx.test).length; });
    K.favorites.forEach(function (fv) { $('[data-banc-n="' + fv.id + '"]', calque).textContent = cartes.filter(function (c) { return c.favorites.indexOf(fv.id) >= 0; }).length; });
    $$('.palier', calque).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.filtre === etat.filtre)); });
    $$('.cap__pt', calque).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.tri === etat.tri)); });
    $$('[data-sens]', calque).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.sens === etat.sens)); });
    $$('.banc', calque).forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.banc || null) === etat.banc)); });
    $('.aiguille', calque).style.transform = 'rotate(' + t.angle + 'deg)';
    const actifs = (etat.filtre !== 'toutes') + (etat.tri !== 'numero' || etat.sens !== 'asc') + !!etat.banc;
    const cpt = $('.sonar-btn .compte', el); cpt.hidden = !actifs; cpt.textContent = actifs;
    $('[data-act="vider"]', el).hidden = !etat.q;
    if (ping && !mvtReduit.matches) { onde.classList.remove('part'); void onde.offsetWidth; onde.classList.add('part'); }
  }

  function ouvrirSonar(ouvrir, majAdr) {
    if (ouvrir === sonarOuvert) return;
    sonarOuvert = ouvrir;
    sonar.classList.toggle('ouvert', ouvrir); sonar.inert = !ouvrir;
    el.classList.toggle('sonar-ouvert', ouvrir);
    document.body.classList.toggle('sans-maree', ouvrir);
    $('.sonar-btn', el).setAttribute('aria-expanded', String(ouvrir));
    if (majAdr !== false) ecrireQuery('filtres', ouvrir);
    if (ouvrir && !mvtReduit.matches) setTimeout(function () { onde.classList.remove('part'); void onde.offsetWidth; onde.classList.add('part'); }, 250);
    if (majAdr !== false) setTimeout(function () { (ouvrir ? $('.palier[aria-pressed="true"]', calque) : $('.sonar-btn', el)).focus({ preventScroll: true }); }, ouvrir ? 420 : 0);
  }

  function onClick(e) {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.filtre) { etat.filtre = b.dataset.filtre; maj(true); }
    else if (b.dataset.tri) { const t = TRIS.find(function (x) { return x.id === b.dataset.tri; }); if (etat.tri !== t.id) { etat.tri = t.id; etat.sens = t.sens; } maj(true); }
    else if (b.dataset.sens) { etat.sens = b.dataset.sens; maj(true); }
    else if (b.hasAttribute('data-banc')) { etat.banc = b.dataset.banc || null; maj(true); }
    else if (b.dataset.act === 'sonar') ouvrirSonar(!sonarOuvert);
    else if (b.dataset.act === 'fermer-sonar') ouvrirSonar(false);
    else if (b.dataset.act === 'vider') { etat.q = ''; $('#q', el).value = ''; maj(false); $('#q', el).focus(); }
  }
  el.addEventListener('click', onClick);
  calque.addEventListener('click', onClick);
  let tq;
  $('#q', el).addEventListener('input', function (e) { clearTimeout(tq); tq = setTimeout(function () { etat.q = e.target.value; maj(false); }, 120); });
  $('#q', el).addEventListener('keydown', function (e) { if (e.key === 'Enter') e.target.blur(); });

  maj(false);
  if (r.q.get('filtres') === '1') ouvrirSonar(true, false);
  return {
    maj: function (r2) { ouvrirSonar(r2.q.get('filtres') === '1', false); return true; },
    echap: function () { if (sonarOuvert) { ouvrirSonar(false); return true; } return false; },
    detruire: function () { document.body.classList.remove('sans-maree'); }
  };
}
