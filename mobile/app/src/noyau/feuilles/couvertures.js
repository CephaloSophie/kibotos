/** L'éditeur de couverture : couleur ou matière, titre, informations. */
import { BINDER_THEMES, COVER_FIELDS, DEFAULT_SHOW, autoThemeKey } from '../couvertures.js';
import { esc, eur } from '../format.js';
import { requete } from '../requete.js';
import { chargerPartie } from '../parties.js';
import { avancement, couvertureDe, couvertureParCle, fondCouverture, niveauDe, titreDe } from '../niveaux.js';
import { serieAffichee } from '../objectifs.js';
import { el } from '../systeme.js';
import { toast } from '../messages.js';
import { ouvrirFeuille } from '../feuille.js';

/** La feuille qui habille le classeur n d'une série suivie : n'importe laquelle. */
export function habiller(id, n) {
  const K = window.KIBOTOS;
  const s = K && (K.series || []).find(function (x) { return x.id === String(id); });
  if (!s || s.demo) return;
  ouvrirFeuille('Couverture du classeur', editeurCouvertures(s, Number(n) || 1));
}

/** Des pastilles de couleur, et la sienne, relevée sur le vrai classeur. `poser(null)` : automatique. */
export function teintes(nom, liste, valeur, poser) {
  const b = el('<div class="teintes" role="group" aria-label="' + esc(nom) + '"></div>');
  liste.forEach(function (t) {
    const o = el('<button type="button" class="teinte"><span style="' + (t.v ? 'background:' + t.v : '') + '" aria-hidden="true"></span>' + esc(t.nom) + '</button>');
    o.addEventListener('click', function () { poser(t.v); });
    b.appendChild(o);
  });
  const sienne = el('<label class="teinte teinte--libre"><span aria-hidden="true"></span>La mienne<input type="color" aria-label="' + esc(nom) + ' : une autre"></label>');
  sienne.lastChild.addEventListener('input', function (e) { poser(e.target.value); });
  b.appendChild(sienne);
  b.maj = function () {
    const v = valeur() || null;
    let connue = false;
    liste.forEach(function (t, i) { const on = t.v === v; connue = connue || on; b.children[i].setAttribute('aria-pressed', String(on)); });
    sienne.classList.toggle('teinte--choisie', !connue);
    sienne.firstChild.style.background = connue ? '' : v;
    sienne.lastChild.value = connue || !v ? '#4a5568' : v;
  };
  b.maj();
  return b;
}

function editeurCouvertures(s, nDepart) {
  const b = el('<div class="classeurs"></div>');
  const runs = Math.max(1, s.runs || 1);
  const covers = JSON.parse(JSON.stringify(s.covers || {}));
  covers[1] = Object.assign({}, covers[1] || {}, { theme: s.themeChoisi });
  let n = Math.min(Math.max(1, nDepart || 1), runs);

  const editeur = el('<div class="couv-editeur"><p class="sous-titre">Couverture' + (runs > 1 ? 's' : '') + ' de « ' + esc(s.name) + ' »</p></div>');
  const onglets = el('<div class="puces" role="tablist" aria-label="Classeur à habiller"></div>');
  const zone = el('<div class="couv-zone"></div>');
  if (runs > 1) editeur.appendChild(onglets);
  editeur.appendChild(zone);
  b.appendChild(editeur);

  function apercu() {
    const c = covers[n] || {};
    const vue = Object.assign({}, s, {
      theme: covers[1].theme || autoThemeKey(s),
      covers: Object.assign({}, covers, { 1: Object.assign({}, covers[1], { theme: undefined }) })
    });
    const t = couvertureParCle(n === 1 ? vue.theme : couvertureDe(vue, n)) || BINDER_THEMES[0];
    const titre = c.title || titreDe(s, n);
    const voir = {};
    (c.show || DEFAULT_SHOW).forEach(function (k) { voir[k] = true; });
    const lv = niveauDe(s, n), av = avancement(s, n);
    const pct = av.total ? Math.floor(av.owned / av.total * 100) : 0;
    return '<div class="couv-apercu" style="background:' + fondCouverture(t) + ';color:' + t.ink + '" aria-hidden="true">' +
      '<span class="couv-apercu__haut">' + (voir.code ? '<b style="color:' + t.accent + '">' + esc(s.code || '') + '</b>' : '<b></b>') +
      (voir.fois && runs > 1 ? '<i>' + n + '/' + runs + '</i>' : '') + '</span>' +
      '<span class="couv-apercu__titre" style="background:' + (t.light ? 'rgba(255,255,255,.32)' : 'rgba(0,0,0,.2)') + '">' + esc(titre) +
      (voir.serie && titre !== s.name ? '<small>' + esc(s.name) + '</small>' : '') + '</span>' +
      '<span class="couv-apercu__bas">' + (voir.cartes ? av.owned + ' / ' + av.total : '') + (voir.pourcentage ? '<b>' + pct + ' %</b>' : '') + '</span>' +
      (voir.valeur ? '<span class="couv-apercu__valeur">' + eur(lv.valueEur || 0) + '</span>' : '') +
      '</div>';
  }

  function dessiner() {
    onglets.innerHTML = '';
    for (let k = 1; k <= runs; k += 1) {
      (function (k) {
        const o = el('<button type="button" class="puce" role="tab" aria-selected="' + (k === n) + '">Classeur ' + k + '</button>');
        o.addEventListener('click', function () { n = k; dessiner(); });
        onglets.appendChild(o);
      })(k);
    }
    const c = covers[n] = covers[n] || {};
    zone.innerHTML = '';
    const haut = el('<div class="couv-haut">' + apercu() + '</div>');
    const champ = el('<label class="champ"><span>Titre sur la couverture</span><input type="text" maxlength="' + 40 + '" autocomplete="off"></label>');
    const entree = champ.querySelector('input');
    entree.value = c.title || '';
    entree.placeholder = titreDe(s, n);
    // Seul l'aperçu se redessine : le champ garde le focus et ce qui est tapé.
    entree.addEventListener('input', function () { c.title = entree.value; haut.querySelector('.couv-apercu').outerHTML = apercu(); });
    const droite = el('<div class="couv-champs"></div>');
    droite.appendChild(champ);
    haut.appendChild(droite);
    zone.appendChild(haut);

    const infos = el('<div class="puces" role="group" aria-label="Ce que la couverture affiche"></div>');
    let montres = c.show ? c.show.slice() : DEFAULT_SHOW.slice();
    COVER_FIELDS.forEach(function (f) {
      let on = montres.indexOf(f.key) >= 0;
      const p = el('<button type="button" class="puce" aria-pressed="' + on + '">' + esc(f.label) + '</button>');
      p.addEventListener('click', function () {
        on = !on;
        if (on) montres.push(f.key); else montres = montres.filter(function (k) { return k !== f.key; });
        c.show = COVER_FIELDS.map(function (x) { return x.key; }).filter(function (k) { return montres.indexOf(k) >= 0; });
        p.setAttribute('aria-pressed', String(on));
        haut.querySelector('.couv-apercu').outerHTML = apercu();
      });
      infos.appendChild(p);
    });
    zone.appendChild(el('<p class="discret">Ce qu’elle affiche</p>'));
    zone.appendChild(infos);

    const nuancier = el('<div class="nuancier" role="radiogroup" aria-label="Couleur ou matière du classeur ' + n + '"></div>');
    const choix = [{ key: null, label: 'Auto' }].concat(BINDER_THEMES);
    choix.forEach(function (t) {
      const actif = (c.theme || null) === t.key;
      const vue = t.key ? t : couvertureParCle(n === 1 ? autoThemeKey(s) : couvertureDe(Object.assign({}, s, { theme: covers[1].theme || autoThemeKey(s), covers: {} }), n));
      const bt = el('<button type="button" class="nuance" role="radio" aria-checked="' + actif + '" title="' + esc(t.label) + '">' +
        '<span class="nuance__couv" style="background:' + fondCouverture(vue) + '"></span><span class="nuance__nom">' + esc(t.label) + '</span></button>');
      bt.addEventListener('click', function () { c.theme = t.key; dessiner(); });
      nuancier.appendChild(bt);
    });
    zone.appendChild(el('<p class="discret">Couleur ou matière</p>'));
    zone.appendChild(nuancier);
    // La couleur exacte du vrai classeur ; l'encre s'y accorde (kb/regles.js, freeCover).
    const libre = c.theme && c.theme[0] === '#';
    const sienne = el('<label class="choix-ligne" ' + (libre ? 'aria-checked="true"' : '') + '><span class="nuance__couv" style="background:' + (libre ? fondCouverture(couvertureParCle(c.theme)) : 'conic-gradient(#e5484d, #f5b83d, #46a758, #3e8ed0, #8e4ec6, #e5484d)') + '" aria-hidden="true"></span>' +
      '<span class="serie__texte"><span class="serie__nom">La couleur exacte de mon classeur</span><span class="serie__meta">Relevez-la sur le vrai : Kibôtos choisit l’encre lisible dessus.</span></span><input class="couleur-cachee" type="color" aria-label="La couleur exacte de mon classeur"></label>');
    sienne.lastChild.value = libre ? c.theme : '#2f6f8f';
    sienne.lastChild.addEventListener('change', function (e) { c.theme = e.target.value; dessiner(); });
    zone.appendChild(sienne);

    const enreg = el('<button type="button" class="bouton bouton--large bouton--plein">Enregistrer ' + (runs > 1 ? 'les couvertures' : 'la couverture') + '</button>');
    enreg.addEventListener('click', function () {
      enreg.disabled = true;
      const envoi = {};
      Object.keys(covers).forEach(function (k) {
        const v = covers[k] || {};
        envoi[k] = { theme: Number(k) === 1 ? undefined : v.theme || undefined, layout: v.layout, title: (v.title || '').trim() || undefined, show: v.show };
      });
      requete('/series/' + s.id, { methode: 'PATCH', corps: { theme: covers[1].theme || null, covers: envoi } }).then(function () {
        toast('Couvertures enregistrées');
        setTimeout(function () { location.reload(); }, 500);
      }, function (err) { enreg.disabled = false; toast(err.message, 'erreur'); });
    });
    zone.appendChild(enreg);
  }
  dessiner();
  return b;
}

/* Le classeur : tel qu'il est sur l'étagère (kb/mon-classeur.js).
   Une seule feuille pour les sept thèmes, ouverte par la petite icône posée
   sur leur classeur (data-kb="reglages-classeur"). */
export function reglagesClasseur() {
  if (!serieAffichee()) return;
  chargerPartie('mon-classeur', 'Les réglages du classeur n’ont pas pu se charger')
    .then(function () { window.KBMonClasseur.ouvrir(); }, function (e) { toast(e.message, 'erreur'); });
}

export function apercuCouverture(c) {
  const t = c.couverture;
  return '<span class="serie__dos" style="background:' + c.fond + ';color:' + t.ink + '">' + esc(c.code || '') + '</span>';
}
