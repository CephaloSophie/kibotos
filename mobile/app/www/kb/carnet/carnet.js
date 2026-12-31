/* Kibôtos mobile — le carnet d'échange : ce que je cherche, ce que j'échange, tout ce que j'ai.
   Pour les bourses et les salons : il se lit sans réseau (kb/carnet/monde.js), retrouve une carte en
   deux chiffres et note un échange en trois touchers (kb/carnet/echange.js). Il prend l'habit du thème
   dans themes/<id>/livre.css, celui du grand classeur : la même maison, la même palette. */
(function () {
  'use strict';
  var KB = window.KB, M = window.KBMonde, esc = KB.esc;
  var PAR_PAGE = 80;

  var ICONES = {
    fermer: '<path d="M6 6l12 12M18 6L6 18"/>',
    partager: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2"/>',
    loupe: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/>',
    viser: '<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M9 12.3l2.2 2.2 4-4.6"/>',
    images: '<rect x="4" y="4" width="6.5" height="7.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="7.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="7.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="7.5" rx="1"/>',
    lignes: '<path d="M4 6.5h3M10 6.5h10M4 12h3M10 12h10M4 17.5h3M10 17.5h10"/>',
    echange: '<path d="M4 8h14M14.5 4.5L18 8l-3.5 3.5M20 16H6M9.5 12.5L6 16l3.5 3.5"/>'
  };
  function ico(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONES[n] + '</svg>'; }

  /* ───── Ce que montre chaque onglet : quelles cartes, et le nombre qui compte ───── */
  var ONGLETS = [
    { cle: 'cherche', nom: 'Je cherche', garde: function (c) { return c.wanted > 0; }, n: function (c) { return c.wanted; }, tirages: function (c) { return (c.printings || []).map(court); }, vide: 'Rien à chercher ici : tout y est.' },
    { cle: 'echange', nom: 'J’échange', garde: function (c) { return c.spare > 0; }, n: function (c) { return c.spare; }, tirages: function (c) { return comptes(c.spares); }, vide: 'Rien en trop ici : chaque carte a sa place dans vos classeurs.' },
    { cle: 'tout', nom: 'Tout', garde: function () { return true; }, n: function (c) { return c.qty; }, tirages: function (c) { return comptes(c.held); }, vide: 'Aucune carte.' }
  ];
  function court(tirage) { return tirage.split(' (')[0]; }
  /** « Standard ×2, Reverse ×1 » ; rien quand la carte n'a que des standards : le nombre seul suffit. */
  function comptes(tirages) {
    var noms = Object.keys(tirages || {});
    return noms.length === 1 && court(noms[0]) === 'Standard' ? [] : noms.map(function (v) { return court(v) + ' ×' + tirages[v]; });
  }
  function pluriel(n, mot) { return KB.nb(n) + ' ' + mot + (n > 1 ? 's' : ''); }

  var hote = null, racine = null, monde = null, choix = null, liste = [], montrees = 0, guetteur = null, minuteur = null, suite = null;
  var $ = function (q) { return racine.querySelector(q); };
  function onglet() { return ONGLETS.find(function (o) { return o.cle === choix.onglet; }); }

  /* ───── Chercher : « 12 » est un numéro, « gira 7 » un nom et un numéro ───── */
  function plat(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function repond(c, mots) {
    var numero = String(c.number).split('/')[0].replace(/^0+(?=.)/, '').toLowerCase();
    var texte = c.plat || (c.plat = plat(c.name + ' ' + c.serie.titre + ' ' + (c.serie.code || '')));
    return mots.every(function (m) {
      return /^\d+$/.test(m) ? numero === m.replace(/^0+(?=.)/, '') : m.indexOf('/') > 0 ? plat(c.number).indexOf(m) === 0 : texte.indexOf(m) >= 0 || plat(c.number).indexOf(m) === 0;
    });
  }
  function filtrer() {
    var o = onglet(), mots = plat(choix.q).split(/\s+/).filter(Boolean);
    var de = choix.serie ? (monde.series.find(function (s) { return s.id === choix.serie; }) || { cartes: [] }).cartes : monde.cartes();
    liste = de.filter(function (c) { return o.garde(c) && (!mots.length || repond(c, mots)); });
    if (choix.tri === 'valeur') liste.sort(function (a, b) { return b.price - a.price; });
    else if (choix.tri === 'nom') liste.sort(function (a, b) { return a.name.localeCompare(b.name, 'fr') || a.index - b.index; });
  }

  /* ───── La liste ───── */
  function htmlCarte(c) {
    var o = onglet(), n = o.n(c), ts = o.tirages(c), absente = o.cle === 'tout' && !n;
    var compte = absente ? (c.wanted ? 'manque' : '–') : o.cle === 'cherche' ? (n > 1 ? '×' + n : '') : '×' + n;
    var detail = ts.length ? ts.join(', ') : choix.tri === 'classeur' && !choix.q ? '' : c.serie.titre;
    return '<button type="button" class="cn-carte' + (absente ? ' cn-carte--absente' : '') + '" data-carte="' + esc(c.id) + '">' +
      '<img alt="" loading="lazy" decoding="async" src="' + esc(c.image) + '"><span class="cn-carte__texte"><b>' + esc(c.name) + '</b><span>' + esc(c.number) + (detail ? ' · ' + esc(detail) : '') + '</span></span>' +
      '<span class="cn-carte__n">' + (compte ? '<b>' + compte + '</b>' : '') + '<small>' + KB.eur(c.price) + '</small></span></button>';
  }
  function ajouterPage() {
    var zone = $('.cn-liste'), html = '', precedente = montrees ? liste[montrees - 1].serie : null;
    liste.slice(montrees, montrees + PAR_PAGE).forEach(function (c) {
      if (choix.tri === 'classeur' && c.serie !== precedente) {
        var memes = liste.filter(function (x) { return x.serie === c.serie; }).length;
        html += '<h2>' + esc(c.serie.titre) + '<small>' + pluriel(memes, 'carte') + (c.serie.place ? ' · ' + esc(c.serie.place) : '') + '</small></h2>';
        precedente = c.serie;
      }
      html += htmlCarte(c);
    });
    montrees = Math.min(liste.length, montrees + PAR_PAGE);
    $('.cn-suite').insertAdjacentHTML('beforebegin', html);
    zone.dataset.fin = String(montrees >= liste.length);
  }
  function dessiner() {
    if (!monde) return;
    choix.q = $('input').value.trim();
    filtrer();
    var o = onglet(), zone = $('.cn-liste');
    ONGLETS.forEach(function (x) {
      var b = $('[data-onglet="' + x.cle + '"]');
      b.setAttribute('aria-selected', String(x === o));
      b.querySelector('small').textContent = x.cle === 'tout' ? '' : KB.nb(monde.cartes().filter(x.garde).length);
    });
    [].slice.call(zone.children).forEach(function (x) { if (!x.classList.contains('cn-suite')) x.remove(); });
    zone.classList.toggle('cn-liste--images', choix.images);
    montrees = 0;
    if (liste.length) ajouterPage();
    else $('.cn-suite').insertAdjacentHTML('beforebegin', '<p class="cn-vide">' + esc(choix.q ? 'Aucune carte pour « ' + choix.q + ' ».' : o.vide) + '</p>');
    zone.scrollTop = 0;
    var total = liste.reduce(function (t, c) { return t + o.n(c); }, 0), valeur = liste.reduce(function (t, c) { return t + o.n(c) * c.price; }, 0);
    $('.cn-total').textContent = pluriel(total, o.cle === 'cherche' ? 'carte' : 'exemplaire') + (o.cle === 'cherche' ? ' à trouver' : o.cle === 'echange' ? ' à échanger' : '') + ' · ' + KB.eur(valeur);
    $('[data-act="images"]').innerHTML = ico(choix.images ? 'lignes' : 'images');
    $('[data-act="images"]').setAttribute('aria-label', choix.images ? 'Afficher en liste' : 'Montrer les cartes en grand');
  }

  /* ───── La liste à envoyer : par série, les numéros seulement — ce qu'un collectionneur attend ───── */
  function texteListe() {
    var o = onglet(), parSerie = new Map();
    liste.forEach(function (c) { if (!parSerie.has(c.serie)) parSerie.set(c.serie, []); parSerie.get(c.serie).push(c); });
    return o.nom.replace('’', '\'') + ' :\n' + Array.from(parSerie, function (x) {
      var cartes = x[1].slice().sort(function (a, b) { return a.index - b.index; });
      return '\n' + x[0].name + (x[0].code ? ' (' + x[0].code + (x[0].language ? ' ' + x[0].language : '') + ')' : '') + '\n' + cartes.map(function (c) {
        var ts = o.tirages(c), n = o.n(c);
        return String(c.number).split('/')[0] + (ts.length ? ' ' + ts.join(' + ') : n > 1 ? ' ×' + n : '');
      }).join(', ');
    }).join('\n');
  }
  function partager() {
    if (!liste.length) { KB.toast('La liste est vide.'); return; }
    var texte = texteListe();
    if (navigator.share) { navigator.share({ text: texte }).catch(function (e) { if (e.name !== 'AbortError') copier(texte); }); return; }
    copier(texte);
  }
  function copier(texte) {
    (navigator.clipboard ? navigator.clipboard.writeText(texte) : Promise.reject()).then(function () { KB.toast('Liste copiée : collez-la dans un message.'); }, function () { KB.toast('La liste n’a pas pu être copiée.', 'erreur'); });
  }

  /* ───── Une carte ───── */
  function ouvrirCarte(id) {
    var c = liste.find(function (x) { return x.id === id; });
    if (!c) return;
    var tenus = comptes(c.held), l = M.lieu(c), carte = window.KIBOTOS && !monde.horsLigne;
    var faits = [
      ['Exemplaires', c.qty ? '×' + c.qty + (tenus.length ? ' : ' + tenus.join(', ') : '') : 'aucun'],
      c.wanted ? ['À trouver', (c.printings || []).map(court).join(', ') || String(c.wanted)] : null,
      c.spare ? ['À échanger', ONGLETS[1].tirages(c).join(', ') || '×' + c.spare] : null,
      ['Valeur', KB.eur(c.price)],
      l ? ['Dans le classeur', M.texteLieu(c)] : null
    ].filter(Boolean);
    var f = KB.el('<div class="cn-fiche"><section role="dialog" aria-modal="true" aria-label="' + esc(c.name) + '" tabindex="-1">' +
      '<button type="button" class="cn-rond" data-act="fermer-carte" aria-label="Fermer la carte">' + ico('fermer') + '</button>' +
      '<img alt="" src="' + esc(c.image) + '"><div class="cn-fiche__texte"><h2>' + esc(c.name) + '</h2><p>' + esc(c.number) + ' · ' + esc(c.serie.titre) + '</p>' +
      '<dl>' + faits.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl></div>' +
      '<div class="cn-fiche__gestes"><button type="button" class="cn-bouton cn-bouton--plein" data-act="echanger">' + ico('echange') + 'Noter un échange</button>' +
      (carte ? (l && c.serie.tracked ? '<button type="button" class="cn-bouton" data-act="classeur">Ouvrir sa page</button>' : '') + '<button type="button" class="cn-bouton" data-act="fiche">Sa fiche</button>' : '') + '</div></section></div>');
    f.kbCarte = c;
    racine.appendChild(f);
    f.firstChild.focus({ preventScroll: true });
  }
  function fermerCarte() {
    var f = racine && racine.querySelector('.cn-fiche');
    if (f) f.remove();
    return !!f;
  }

  /** Le classeur ou la fiche d'une carte, dans le thème ; au besoin, dans l'autre collection. */
  function allerVers(c, hash) {
    fermer(true);
    KB.allerSerie(c.serie.id, c.serie.categoryId, hash);
  }

  function agir(act) {
    var f = racine.querySelector('.cn-fiche'), c = f && f.kbCarte;
    if (act === 'fermer') fermer();
    else if (act === 'partager') partager();
    else if (act === 'images') { choix.images = !choix.images; retenir(); dessiner(); }
    else if (act === 'viser') { fermer(true); KB.lecteur.verifier(); }
    else if (act === 'fermer-carte') fermerCarte();
    else if (act === 'echanger') { fermerCarte(); echanger(c, revenir); }
    else if (act === 'classeur') allerVers(c, '#/classeur/' + M.lieu(c).absolue);
    else if (act === 'fiche') allerVers(c, '#/carte/' + c.index);
  }

  /* ───── Ouvrir, fermer ───── */
  function retenir() { try { sessionStorage.setItem('kb.carnet.choix', JSON.stringify({ onglet: choix.onglet, serie: choix.serie, tri: choix.tri, images: choix.images })); } catch (e) { /* mode privé */ } }
  function retenus() { try { return JSON.parse(sessionStorage.getItem('kb.carnet.choix')) || {}; } catch (e) { return {}; } }

  function monter() {
    hote = document.createElement('div');
    hote.id = 'kb-carnet';
    hote.style.cssText = 'position:fixed;inset:0;z-index:2147482000';
    var ombre = hote.attachShadow({ mode: 'open' }), theme = KB.themeCourant();
    ombre.innerHTML = '<link rel="stylesheet" href="' + KB.racine + 'kb/carnet/carnet.css"><link rel="stylesheet" href="' + KB.racine + 'themes/' + theme + '/livre.css">';
    racine = KB.el('<div class="livre carnet carnet--' + theme + '" lang="fr" role="dialog" aria-modal="true" aria-label="Carnet d’échange">' +
      '<div class="decor" aria-hidden="true"></div>' +
      '<header class="cn-tete"><h1>Carnet d’échange</h1><button type="button" class="cn-rond" data-act="partager" aria-label="Copier ou envoyer la liste">' + ico('partager') + '</button><button type="button" class="cn-rond" data-act="fermer" aria-label="Fermer le carnet">' + ico('fermer') + '</button></header>' +
      '<div class="cn-onglets" role="tablist" aria-label="Quelles cartes">' + ONGLETS.map(function (o) { return '<button type="button" role="tab" data-onglet="' + o.cle + '">' + o.nom + ' <small></small></button>'; }).join('') + '</div>' +
      '<div class="cn-outils"><label class="cn-champ">' + ico('loupe') + '<input type="search" inputmode="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Numéro ou nom" aria-label="Chercher un numéro, un nom ou une série"></label>' +
        '<button type="button" class="cn-bouton" data-act="viser">' + ico('viser') + 'Viser</button></div>' +
      '<div class="cn-filtres"><select data-choix="serie" aria-label="Classeur"></select><select data-choix="tri" aria-label="Ordre"><option value="classeur">Par classeur</option><option value="valeur">Par valeur</option><option value="nom">Par nom</option></select>' +
        '<button type="button" class="cn-rond" data-act="images"></button></div>' +
      '<p class="cn-etat" aria-live="polite"><span class="cn-total">Ouverture…</span><span class="cn-quand"></span></p>' +
      '<div class="cn-liste" data-fin="true"><i class="cn-suite" aria-hidden="true"></i></div></div>');
    ombre.appendChild(racine);
    racine.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (e.target.classList.contains('cn-fiche')) { fermerCarte(); return; }
      if (!b) return;
      if (b.dataset.onglet) { choix.onglet = b.dataset.onglet; retenir(); KB.vibrer(8); dessiner(); }
      else if (b.dataset.carte) ouvrirCarte(b.dataset.carte);
      else if (b.dataset.act) agir(b.dataset.act);
    });
    racine.addEventListener('input', function (e) {
      if (e.target.dataset.choix) { choix[e.target.dataset.choix] = e.target.value; retenir(); dessiner(); return; }
      clearTimeout(minuteur);
      minuteur = setTimeout(dessiner, 140);
    });
    guetteur = new IntersectionObserver(function (x) { if (x[0].isIntersecting && monde && montrees < liste.length) ajouterPage(); }, { root: $('.cn-liste'), rootMargin: '900px' });
    guetteur.observe($('.cn-suite'));
    // Une feuille de style ne se charge qu'une fois dans la page : le carnet y entre caché.
    racine.style.visibility = 'hidden';
    document.body.appendChild(hote);
    return Promise.all([].map.call(ombre.querySelectorAll('link'), function (l) { return new Promise(function (ok) { l.onload = l.onerror = ok; setTimeout(ok, 1500); }); }));
  }

  function connaitre(m) {
    if (!racine) return;
    monde = m;
    if (choix.serie && !m.series.some(function (s) { return s.id === choix.serie; })) choix.serie = '';
    $('[data-choix="serie"]').innerHTML = '<option value="">Tous les classeurs</option>' + m.series.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.titre) + '</option>'; }).join('');
    $('[data-choix="serie"]').value = choix.serie || '';
    $('[data-choix="tri"]').value = choix.tri;
    $('.cn-quand').textContent = m.horsLigne ? 'hors ligne, du ' + new Date(m.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : '';
    dessiner();
  }

  function ouvrir(options) {
    if (racine) fermer(true);
    var avant = retenus();
    choix = { onglet: options.onglet || avant.onglet || 'cherche', serie: options.recherche ? '' : avant.serie || '', tri: avant.tri || 'classeur', images: !!avant.images, q: '' };
    suite = options.aLaFermeture || null;
    return monter().then(function () {
      if (!racine) return null;
      racine.style.visibility = '';
      document.addEventListener('keydown', auClavier, true);
      if (options.recherche) $('input').focus();
      return M.charger({ provisoire: connaitre, avance: function (part) { if (racine) $('.cn-total').textContent = 'Vos cartes se rangent dans ce téléphone, ' + Math.round(part * 100) + ' %'; } });
    }).then(function (m) { if (m) connaitre(m); }).catch(function (e) { if (racine) $('.cn-total').textContent = e.message; });
  }
  function revenir() { ouvrir({}); }

  /** `sansSuite` : on part ailleurs dans Kibôtos, rien à rattraper maintenant. */
  function fermer(sansSuite) {
    if (!racine) return false;
    clearTimeout(minuteur);
    guetteur.disconnect();
    document.removeEventListener('keydown', auClavier, true);
    hote.remove();
    hote = racine = monde = null;
    if (sansSuite) return true;
    if (suite) suite(); else KB.rattraper();
    return true;
  }
  function auClavier(e) {
    if (e.key !== 'Escape' || KB.feuilleOuverte()) return;
    e.stopPropagation();
    if (!fermerCarte()) fermer();
  }

  function echanger(c, apres) { window.KBEchange.ouvrir(c, apres); }

  window.KBCarnet = {
    ouvrir: ouvrir, echanger: echanger,
    /** Une carte répond-elle à cette recherche ? Les mêmes mots partout. */
    repond: function (c, q) { return repond(c, plat(q).split(/\s+/).filter(Boolean)); },
    ouvert: function () { return !!racine; },
    /** Le bouton retour d'Android : la carte, puis le carnet. */
    retour: function () { return fermerCarte() || fermer(); }
  };
})();
