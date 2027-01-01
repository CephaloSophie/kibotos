/* Kibôtos mobile — « Mon classeur » : le régler comme celui qui est posé à côté de soi.
   Chargé par le noyau au premier usage (data-kb="reglages-classeur"). Un aperçu suit chaque
   réglage ; rien n'est écrit avant « Enregistrer ». Mêmes mots, mêmes choix que sur le web
   (client/src/features/binders/components/PhysicalBinder.jsx), et le même enregistrement. */
const KB = window.KB, R = window.KBRegles, el = KB.el, esc = KB.esc, nb = KB.nb;

const FORMATS = [[2, 2], [3, 3], [4, 3], [3, 4], [4, 4], [4, 5]];
const FEUILLES = [10, 20, 25, 40];
const PAGES = [
  { v: null, nom: 'Auto' }, { v: '#15161a', nom: 'Noires' }, { v: '#f2f1ec', nom: 'Blanches' }, { v: '#8b9099', nom: 'Grises' },
  { v: '#1d3a6b', nom: 'Bleues' }, { v: '#7d1f28', nom: 'Rouges' }, { v: '#1f5a3c', nom: 'Vertes' }
];
const RELIURES = [{ v: null, nom: 'Auto' }, { v: 'rings', nom: 'Anneaux' }, { v: 'sewn', nom: 'Pages cousues' }];
const VIDES = [
  { v: false, nom: 'Opaques', aide: 'La carte qui manque apparaît en sombre, à sa place' },
  { v: true, nom: 'Transparentes', aide: 'On voit au travers : le dos de la carte d’en face, ou une carte plus loin' }
];
const SENS = [
  { v: null, nom: 'Par rangées', aide: 'De gauche à droite, puis la rangée du dessous' },
  { v: 'columns', nom: 'Par colonnes', aide: 'De haut en bas, puis la colonne suivante' }
];
const FACES = [
  { v: null, nom: 'Recto et verso', aide: 'Deux cartes dos à dos dans chaque pochette' },
  { v: 1, nom: 'Une seule face', aide: 'Seules les pages de droite sont garnies' }
];
const TIRAGES = [
  { v: null, nom: 'Une pochette par carte', aide: 'La reverse ne prend pas de place à elle' },
  { v: 'beside', nom: 'À côté de la carte', aide: 'La normale, puis sa reverse' },
  { v: 'end', nom: 'Après toutes les cartes', aide: 'Les reverses à la fin du classeur' }
];
const VIDES_MAX = 36;

function section(titre) { return el('<section class="section"><h3>' + titre + '</h3></section>'); }

/** Des choix qui s'excluent : une rangée de puces, ou des lignes quand chacun demande un mot d'explication. */
function choix(nom, options, valeur, poser) {
  const lignes = options.some(function (o) { return o.aide; });
  const b = el('<div class="' + (lignes ? 'choix-liste' : 'puces') + '" role="radiogroup" aria-label="' + nom + '"></div>');
  options.forEach(function (o) {
    const bouton = el(lignes
      ? '<button type="button" class="choix-ligne" role="radio"><span class="choix-ligne__rond" aria-hidden="true"></span><span class="serie__texte"><span class="serie__nom">' + esc(o.nom) + '</span><span class="serie__meta">' + esc(o.aide) + '</span></span></button>'
      : '<button type="button" class="puce" role="radio">' + esc(o.nom) + '</button>');
    bouton.addEventListener('click', function () { poser(o.v); });
    b.appendChild(bouton);
  });
  b.maj = function () { [].forEach.call(b.children, function (x, i) { x.setAttribute('aria-checked', String(options[i].v === (valeur() === undefined ? null : valeur()))); }); };
  return b;
}

/** − 3 + : au doigt, d'une main. */
function compteur(nom, min, max, valeur, poser) {
  const b = el('<div class="pas" role="group" aria-label="' + nom + '"><button type="button" aria-label="Moins">−</button><output></output><button type="button" aria-label="Plus">+</button></div>');
  const moins = b.firstChild, plus = b.lastChild;
  moins.addEventListener('click', function () { poser(Math.max(min, valeur() - 1)); });
  plus.addEventListener('click', function () { poser(Math.min(max, valeur() + 1)); });
  b.maj = function () { b.children[1].textContent = valeur(); moins.disabled = valeur() <= min; plus.disabled = valeur() >= max; };
  return b;
}

/** Le classeur ouvert, en petit : ses pochettes, la couleur de ses pages, sa reliure, sa couverture. */
function apercu(b, fond) {
  const page = b.pageColor || '#2a2f3b', encre = b.pageColor ? R.inkOn(page) : '#ffffff';
  let pochettes = '';
  for (let i = 0; i < b.rows * b.cols; i += 1) pochettes += '<i></i>';
  const face = function (vide) {
    return '<span class="mini-page" style="--c:' + b.cols + ';background:' + page + ';color:' + encre + '">' + (vide ? pochettes.replace(/<i>/g, '<i style="opacity:.25">') : pochettes) + '</span>';
  };
  return '<div class="mini-classeur mini-classeur--' + (b.binding || 'auto') + '" style="background:' + esc(fond) + '" aria-hidden="true">' +
    face(b.sides === 1) + '<span class="mini-reliure">' + (b.binding === 'sewn' ? '' : '<b></b><b></b><b></b>') + '</span>' + face(false) + '</div>';
}

function capacite(b, volumes) {
  if (!b.sheets) return 'Autant de feuilles que la série en demande.';
  const pages = b.sheets * 2, pochettes = (b.sides === 1 ? b.sheets : pages) * b.rows * b.cols;
  return b.sheets + (b.sheets > 1 ? ' feuilles' : ' feuille') + ' · ' + pages + ' pages · ' + nb(pochettes) + ' pochettes' +
    (volumes > 1 ? '. La série en demande plus : ' + volumes + ' tomes, l’un à la suite de l’autre.' : '.');
}

function ouvrir() {
  const K = window.KIBOTOS, s = K.series[0], n = K.niveau || 1, but = s.but || 'all';
  const depart = JSON.stringify(s.binder), b = JSON.parse(depart);
  const ici = K.mesClasseurs.find(function (c) { return c.id === s.id && c.niveau === n; });
  const fond = ici ? ici.fond : '#333';
  const suivis = [];
  const corps = el('<div class="reglages reglages--pied"></div>');

  const ranges = function () { return (b.arrangements || {})[but] || {}; };
  const entrees = function () { return KB.classeur.entrees(b.printings); };
  const arrange = function () { return R.arrangedFor(b, s.but); };
  function ranger(action, geste) {
    const r = R.arrangePockets(entrees(), arrange(), action, geste);
    b.arrangements = Object.assign({}, b.arrangements);
    b.arrangements[but] = { blanks: r.blanks, breaks: r.breaks, placed: r.placed };
  }

  const enreg = el('<button type="button" class="bouton bouton--large bouton--plein">Enregistrer</button>');
  const vue = el('<div class="mini-scene"></div>'), resume = el('<p class="discret"></p>');
  function maj() {
    vue.innerHTML = apercu(b, fond);
    resume.textContent = capacite(b, b.sheets ? R.planPockets(entrees(), arrange()).volumes : 1);
    suivis.forEach(function (x) { x.maj(); });
    enreg.disabled = JSON.stringify(b) === depart;
  }
  function champ(cle) { return function (v) { if (v === null) delete b[cle]; else b[cle] = v; maj(); }; }
  function suivre(x) { suivis.push(x); return x; }
  const lu = function (cle) { return function () { return b[cle]; }; };

  corps.appendChild(vue);
  if (ici) {
    const habit = el('<section class="section"><button type="button" class="serie">' + KB.apercuCouverture(ici) + '<span class="serie__texte"><span class="serie__nom">' + esc(ici.titre) + '</span>' +
      '<span class="serie__meta">' + (s.runs > 1 ? 'Classeur ' + n + ' sur ' + s.runs + ' · ' : '') + 'couleur, titre, informations</span></span><span class="pastille">Couverture</span></button></section>');
    habit.querySelector('button').addEventListener('click', function () { KB.habiller(s.id, n); });
    corps.appendChild(habit);
  }

  // Les pochettes : les formats du commerce d'un geste, les autres au compteur.
  const poches = section('Pochettes par page');
  const formats = el('<div class="puces" role="radiogroup" aria-label="Pochettes par page"></div>');
  FORMATS.forEach(function (f) {
    const o = el('<button type="button" class="puce" role="radio">' + f[0] + ' × ' + f[1] + '</button>');
    o.addEventListener('click', function () { b.rows = f[0]; b.cols = f[1]; maj(); });
    formats.appendChild(o);
  });
  formats.maj = function () { [].forEach.call(formats.children, function (o, i) { o.setAttribute('aria-checked', String(FORMATS[i][0] === b.rows && FORMATS[i][1] === b.cols)); }); };
  poches.appendChild(suivre(formats));
  const pas = el('<div class="pas-paire"><label>Rangées</label><label>Colonnes</label></div>');
  pas.children[0].appendChild(suivre(compteur('Rangées', 1, 6, lu('rows'), champ('rows'))));
  pas.children[1].appendChild(suivre(compteur('Colonnes', 1, 6, lu('cols'), champ('cols'))));
  poches.appendChild(pas);
  corps.appendChild(poches);

  const feuilles = section('Feuilles');
  feuilles.appendChild(suivre(choix('Nombre de feuilles', [{ v: null, nom: 'Au plus juste' }].concat(FEUILLES.map(function (x) { return { v: x, nom: String(x) }; })), lu('sheets'), champ('sheets'))));
  const pasFeuilles = el('<div class="pas-paire"><label>Feuilles</label></div>');
  pasFeuilles.firstChild.appendChild(suivre(compteur('Feuilles', 1, 200, function () { return b.sheets || 20; }, champ('sheets'))));
  feuilles.appendChild(pasFeuilles);
  feuilles.appendChild(resume);
  corps.appendChild(feuilles);

  const couleur = section('Couleur des pages');
  couleur.appendChild(suivre(KB.teintes('Couleur des pages', PAGES, lu('pageColor'), champ('pageColor'))));
  corps.appendChild(couleur);

  const reliure = section('Reliure');
  reliure.appendChild(suivre(choix('Reliure', RELIURES, lu('binding'), champ('binding'))));
  corps.appendChild(reliure);

  const vides = section('Pochettes vides');
  vides.appendChild(suivre(choix('Pochettes vides', VIDES, function () { return !!b.transparent; }, champ('transparent'))));
  corps.appendChild(vides);

  const plus = el('<details class="deplier"><summary>Comment je range mes cartes</summary><div class="reglages"></div></details>'), dedans = plus.lastChild;
  const sens = section('Dans quel ordre');
  sens.appendChild(suivre(choix('Sens du rangement', SENS, lu('order'), champ('order'))));
  dedans.appendChild(sens);
  const faces = section('Faces garnies');
  faces.appendChild(suivre(choix('Faces garnies', FACES, lu('sides'), champ('sides'))));
  dedans.appendChild(faces);
  if (n === 1 && K.cards.some(function (c) { return c.versions && c.versions.length > 1; })) {
    const tirages = section('Reverses et autres tirages');
    tirages.appendChild(suivre(choix('Place des tirages', TIRAGES, lu('printings'), champ('printings'))));
    dedans.appendChild(tirages);
  }
  const debut = section('Pochettes laissées vides au début');
  const ligne = el('<div class="pas-paire"><label>Pochettes</label></div>');
  ligne.firstChild.appendChild(suivre(compteur('Pochettes vides au début', 0, VIDES_MAX, function () { return R.leadingBlanks(arrange()); }, function (v) { ranger('lead', { count: v }); maj(); })));
  const garde = el('<button type="button" class="puce">Une page de garde</button>');
  garde.addEventListener('click', function () { ranger('lead', { count: b.rows * b.cols }); maj(); });
  ligne.appendChild(garde);
  debut.appendChild(ligne);
  dedans.appendChild(debut);
  // Au grand classeur, une carte se prend et se pose : il montre ce qui est enregistré, d'où ce refus tant que rien ne l'est.
  const mains = el('<button type="button" class="bouton bouton--large">Déplacer des cartes à la main</button>');
  mains.addEventListener('click', function () {
    if (!enreg.disabled) { KB.toast('Enregistrez d’abord ces réglages'); return; }
    KB.fermerFeuille();
    KB.livre.ouvrir({ ranger: true });
  });
  dedans.appendChild(mains);
  const remettre = el('<button type="button" class="bouton bouton--large">Remettre dans l’ordre des numéros</button>');
  remettre.addEventListener('click', function () { ranger('reset'); maj(); });
  remettre.maj = function () { const r = ranges(); remettre.hidden = !((r.blanks || []).length + (r.breaks || []).length + Object.keys(r.placed || {}).length); };
  dedans.appendChild(suivre(remettre));
  corps.appendChild(plus);

  const lieu = el('<section class="section"><h3>Où est-il rangé ?</h3><label class="champ"><input type="text" maxlength="60" autocomplete="off" placeholder="ex. Salon, étagère 2" aria-label="Où est-il rangé ?"></label></section>');
  const saisie = lieu.querySelector('input');
  saisie.value = b.place || '';
  saisie.addEventListener('input', function () { const v = saisie.value.trim(); if (v) b.place = v; else delete b.place; enreg.disabled = JSON.stringify(b) === depart; });
  corps.appendChild(lieu);

  const accueil = section('Accueil et favoris');
  KB.boutonsClasseur(s, n).forEach(function (x) { accueil.appendChild(x); });
  corps.appendChild(accueil);

  const pied = el('<div class="pied-colle"></div>');
  enreg.addEventListener('click', function () { enregistrer(b, JSON.parse(depart), n, enreg); });
  pied.appendChild(enreg);
  corps.appendChild(pied);
  maj();
  KB.ouvrirFeuille(n > 1 ? 'Mon classeur ' + n : 'Mon classeur', corps);
}

/** Ce qui n'est plus là revient à l'ordinaire : le serveur l'entend à `null`. */
function enregistrer(b, avant, n, bouton) {
  const s = window.KIBOTOS.series[0], envoi = Object.assign({}, b);
  Object.keys(avant).forEach(function (k) { if (envoi[k] === undefined) envoi[k] = null; });
  bouton.disabled = true;
  const parNiveau = {};
  parNiveau[n] = envoi;
  KB.requete('/series/' + s.id, { methode: 'PATCH', corps: n > 1 ? { binders: parNiveau } : { binder: envoi } }).then(function () {
    KB.toast('Classeur réglé');
    // Un autre format redistribue les cartes : on repart de la première page.
    const page = b.rows === avant.rows && b.cols === avant.cols ? location.hash : '#/classeur/1';
    setTimeout(function () { location.replace(location.pathname + page); location.reload(); }, 400);
  }, function (e) { bouton.disabled = false; KB.toast(e.message, 'erreur'); });
}

window.KBMonClasseur = { ouvrir: ouvrir };
