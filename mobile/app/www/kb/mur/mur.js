/* Kibôtos mobile — tous les classeurs d'un coup, en petit, là où ils sont rangés. L'étagère du thème
   montre les plus utiles, un par un ; au-delà de quelques dizaines, c'est ici qu'on retrouve le sien.
   Un appui long en choisit plusieurs, pour les ranger ou changer leur format ensemble.
   La coquille est celle du carnet d'échange (kb/carnet/carnet.css), l'habit celui du thème. */
(function () {
  'use strict';
  var KB = window.KB, R = window.KBRegles, B = KB.bibliotheque, esc = KB.esc;
  /* Un multiple de 4, 6 et 12, les colonnes possibles : chaque bloc finit sur une rangée pleine, et ceux
     qu'on ne voit pas ne coûtent rien. */
  var PAR_BLOC = 48, APPUI = 420, CLE = 'kb.mur.ordre';
  var FORMATS = [[2, 2], [3, 3], [4, 3], [3, 4], [4, 4], [4, 5]];

  var ICONES = {
    fermer: '<path d="M6 6l12 12M18 6L6 18"/>',
    loupe: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/>',
    choisir: '<rect x="3.5" y="4" width="8" height="8" rx="2"/><path d="M5.8 8l1.6 1.6L10 6.6M15 6.5h6M15 10h4M3.5 17.5h17M3.5 21h11"/>',
    coeur: '<path d="M12 20s-7-4.4-7-9.6A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.4C19 15.6 12 20 12 20z"/>',
    coche: '<path d="M5 12.5l4.5 4.5L19 7.5"/>'
  };
  function ico(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONES[n] + '</svg>'; }
  function pluriel(n, mot) { return KB.nb(n) + ' ' + mot + (n > 1 ? 's' : ''); }

  var hote = null, racine = null, entrees = [], groupes = [], choix = null, minuteur = null, appui = null, appuye = false;
  /** Les classeurs choisis (leur cle), ou null quand on ne choisit pas. */
  var choisis = null;
  var $ = function (q) { return racine.querySelector(q); };
  function lire(cle) { try { return localStorage.getItem(cle); } catch (e) { return null; } }

  function relever() {
    entrees = B.tous('classeurs').filter(function (c) { return !c.demo; }).map(function (c) {
      return { c: c, title: c.titre, place: KB.lieuClasseur(c.id, c.niveau || 1), owned: c.owned, total: c.total, value: c.valueEur };
    });
  }

  /* ───── Le mur ───── */
  function htmlLivre(e) {
    var c = e.c, choisi = choisis && choisis.has(c.cle);
    return '<button type="button" class="mur-livre' + (c.courant ? ' est-ouvert' : '') + '" data-cle="' + esc(c.cle) + '"' + (choisis ? ' aria-pressed="' + !!choisi + '"' : '') +
      ' aria-label="' + esc(KB.libelleClasseur(c)) + '" style="background:' + esc(c.fond) + ';color:' + c.couverture.ink + '">' +
      '<b>' + esc(c.titre) + '</b>' + (c.favori ? ico('coeur') : '') +
      '<span>' + (c.runs > 1 ? c.niveau + '/' + c.runs + ' · ' : '') + c.pct + ' %</span><i style="width:' + c.pct + '%"></i></button>';
  }
  function dessiner() {
    var q = $('input').value.trim(), garde = B.garde(choix.filtre), mots = q;
    var vus = entrees.filter(function (e) { return garde(e.c) && B.repond(e.c, mots); });
    groupes = R.binderWall(vus, choix.ordre);
    var zone = $('.mur-zone'), colonnes = racine.clientWidth >= 1000 ? 12 : racine.clientWidth >= 600 ? 6 : 4;
    var pas = ((zone.clientWidth - 24) - (colonnes - 1) * 8) / colonnes * 4 / 3 + 8;
    zone.style.setProperty('--colonnes', colonnes);
    zone.innerHTML = groupes.map(function (g, i) {
      var blocs = '';
      for (var k = 0; k < g.entries.length; k += PAR_BLOC) {
        var bloc = g.entries.slice(k, k + PAR_BLOC);
        blocs += '<div class="mur-bloc" style="contain-intrinsic-height:auto ' + Math.round(Math.ceil(bloc.length / colonnes) * pas) + 'px">' + bloc.map(htmlLivre).join('') + '</div>';
      }
      return '<section data-groupe="' + i + '">' + (g.label ? '<h2><span>' + esc(g.label) + '</span><small>' + pluriel(g.entries.length, 'classeur') + '</small>' +
        (choisis ? '<button type="button" class="cn-bouton" data-tout="' + i + '">Tout choisir</button>' : '') + '</h2>' : '') + blocs + '</section>';
    }).join('') || '<p class="cn-vide">' + esc(q ? 'Aucun classeur pour « ' + q + ' ».' : B.videDe(choix.filtre)) + '</p>';
    $('.mur-sauts').innerHTML = groupes.length > 1 ? groupes.map(function (g, i) { return '<button type="button" data-saut="' + i + '">' + esc(g.label) + '</button>'; }).join('') : '';
    $('.mur-total').textContent = pluriel(vus.length, 'classeur');
  }
  function remplirFiltres() {
    $('[data-choix="filtre"]').innerHTML = B.filtres('classeurs').map(function (f) { return '<option value="' + f.cle + '">' + f.nom + ' (' + KB.nb(f.n) + ')</option>'; }).join('');
    $('[data-choix="filtre"]').value = choix.filtre;
  }

  /* ───── En choisir plusieurs ───── */
  function direChoix() {
    $('.mur-choix').hidden = !choisis;
    $('[data-act="choisir"]').setAttribute('aria-pressed', String(!!choisis));
    if (!choisis) return;
    $('.mur-choix b').textContent = choisis.size ? pluriel(choisis.size, 'choisi') : 'Touchez les classeurs';
    $('[data-act="regler"]').disabled = !choisis.size;
  }
  function choisirPlusieurs(oui) { choisis = oui ? new Set() : null; dessinerEnPlace(); direChoix(); }
  function dessinerEnPlace() { var zone = $('.mur-zone'), y = zone.scrollTop; dessiner(); zone.scrollTop = y; }
  function basculer(cles, oui) {
    cles.forEach(function (cle) {
      if (oui) choisis.add(cle); else choisis.delete(cle);
      var b = racine.querySelector('[data-cle="' + cle + '"]');
      if (b) b.setAttribute('aria-pressed', String(oui));
    });
    KB.vibrer(8);
    direChoix();
  }

  /** La feuille « Ranger » : où sont ces classeurs, et leur format. Ce qu'on n'y touche pas ne change pas. */
  function regler() {
    var lieux = Array.from(new Set(entrees.map(function (e) { return e.place; }).filter(Boolean))).sort(function (a, b) { return a.localeCompare(b, 'fr', { numeric: true }); });
    var envoi = {}, corps = KB.el('<div class="reglages"></div>');
    var lieu = KB.el('<section class="section"><h3>Où sont-ils rangés ?</h3><label class="champ"><input type="text" maxlength="60" autocomplete="off" placeholder="ex. Salon, étagère 2" aria-label="Où sont-ils rangés ?"></label><div class="puces"></div></section>');
    var saisie = lieu.querySelector('input'), puces = lieu.querySelector('.puces');
    var format = KB.el('<section class="section"><h3>Format des pages</h3><p class="discret">Lignes × colonnes. Sans choix, chacun garde le sien.</p><div class="puces" role="group" aria-label="Format des pages"></div></section>');
    var valider = KB.el('<div class="pied-colle"><button type="button" class="bouton bouton--large bouton--plein">Appliquer à ' + pluriel(choisis.size, 'classeur') + '</button></div>');
    var bouton = valider.querySelector('button');
    function maj() {
      var place = saisie.value.trim();
      if (place) envoi.place = place; else delete envoi.place;
      [].forEach.call(puces.children, function (p) { p.setAttribute('aria-pressed', String(p.textContent === place)); });
      [].forEach.call(format.querySelector('.puces').children, function (p, i) { p.setAttribute('aria-pressed', String(envoi.rows === FORMATS[i][0] && envoi.cols === FORMATS[i][1])); });
      bouton.disabled = !Object.keys(envoi).length;
    }
    lieux.slice(0, 30).forEach(function (l) {
      var p = KB.el('<button type="button" class="bouton"></button>');
      p.textContent = l;
      p.addEventListener('click', function () { saisie.value = saisie.value.trim() === l ? '' : l; maj(); });
      puces.appendChild(p);
    });
    FORMATS.forEach(function (f) {
      var p = KB.el('<button type="button" class="bouton">' + f[0] + ' × ' + f[1] + '</button>');
      p.addEventListener('click', function () {
        var deja = envoi.rows === f[0] && envoi.cols === f[1];
        delete envoi.rows; delete envoi.cols;
        if (!deja) { envoi.rows = f[0]; envoi.cols = f[1]; }
        maj();
      });
      format.querySelector('.puces').appendChild(p);
    });
    saisie.addEventListener('input', maj);
    bouton.addEventListener('click', function () {
      bouton.disabled = true;
      KB.requete('/series/binders', { methode: 'PATCH', corps: { binders: Array.from(choisis, function (cle) { var p = cle.split(':'); return { id: p[0], level: Number(p[1]) }; }), binder: envoi } }).then(function (r) {
        KB.classeursRegles(r.data, !!envoi.rows);
        KB.fermerFeuille();
        KB.effet('lot');
        KB.toast(pluriel(r.data.length, 'classeur') + (envoi.place ? ' → ' + envoi.place : ' en ' + envoi.rows + ' × ' + envoi.cols));
        relever();
        choisirPlusieurs(false);
      }, function (e) { bouton.disabled = false; KB.toast(e.message, 'erreur'); });
    });
    [lieu, format, valider].forEach(function (x) { corps.appendChild(x); });
    maj();
    KB.ouvrirFeuille('Ranger ' + pluriel(choisis.size, 'classeur'), corps);
  }

  /* ───── Toucher ───── */
  function toucher(cle) {
    if (choisis) { basculer([cle], !choisis.has(cle)); return; }
    var p = cle.split(':');
    fermer(true);
    KB.ouvrirClasseur(p[0], p[1]);
  }
  function auClic(e) {
    var b = e.target.closest('button');
    if (!b || appuye) { appuye = false; return; }
    if (b.dataset.cle) toucher(b.dataset.cle);
    else if (b.dataset.saut) $('[data-groupe="' + b.dataset.saut + '"]').scrollIntoView();
    else if (b.dataset.tout) {
      var cles = groupes[b.dataset.tout].entries.map(function (x) { return x.c.cle; });
      basculer(cles, !cles.every(function (x) { return choisis.has(x); }));
    }
    else if (b.dataset.act === 'fermer') fermer();
    else if (b.dataset.act === 'choisir') choisirPlusieurs(!choisis);
    else if (b.dataset.act === 'regler') regler();
  }
  /** Un appui long commence le choix par ce classeur ; le clic qui le suit ne l'ouvre pas. */
  function tenir(e) {
    var b = e.target.closest('.mur-livre');
    appuye = false;
    clearTimeout(appui);
    if (!b || choisis) return;
    appui = setTimeout(function () { appuye = true; choisirPlusieurs(true); basculer([b.dataset.cle], true); }, APPUI);
  }
  function lacher() { clearTimeout(appui); }

  /* ───── Ouvrir, fermer ───── */
  function monter() {
    var theme = KB.themeCourant();
    hote = document.createElement('div');
    hote.id = 'kb-mur';
    hote.style.cssText = 'position:fixed;inset:0;z-index:2147482000';
    var ombre = hote.attachShadow({ mode: 'open' });
    ombre.innerHTML = ['kb/carnet/carnet.css', 'themes/' + theme + '/livre.css', 'kb/mur/mur.css'].map(function (f) { return '<link rel="stylesheet" href="' + KB.racine + f + '">'; }).join('');
    racine = KB.el('<div class="livre carnet carnet--' + theme + ' mur" lang="fr" role="dialog" aria-modal="true" aria-label="Tous mes classeurs">' +
      '<div class="decor" aria-hidden="true"></div>' +
      '<header class="cn-tete"><h1>Tous mes classeurs</h1><button type="button" class="cn-rond" data-act="choisir" aria-label="En choisir plusieurs">' + ico('choisir') + '</button><button type="button" class="cn-rond" data-act="fermer" aria-label="Fermer">' + ico('fermer') + '</button></header>' +
      '<div class="cn-outils"><label class="cn-champ">' + ico('loupe') + '<input type="search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="Nom ou code" aria-label="Chercher un classeur par titre, série ou code"></label></div>' +
      '<div class="cn-filtres"><select data-choix="filtre" aria-label="Lesquels"></select><select data-choix="ordre" aria-label="Rangés">' + R.WALL_ORDERS.map(function (o) { return '<option value="' + o.key + '">' + o.label + '</option>'; }).join('') + '</select></div>' +
      '<div class="mur-sauts" role="group" aria-label="Aller à"></div><p class="vh mur-total" aria-live="polite"></p>' +
      '<div class="mur-zone"></div>' +
      '<div class="mur-choix" hidden><b aria-live="polite"></b><button type="button" class="cn-bouton cn-bouton--plein" data-act="regler">Ranger</button></div></div>');
    ombre.appendChild(racine);
    racine.addEventListener('click', auClic);
    racine.addEventListener('contextmenu', function (e) { if (e.target.closest('.mur-livre')) e.preventDefault(); });
    racine.addEventListener('pointerdown', tenir, { passive: true });
    ['pointerup', 'pointercancel', 'pointermove'].forEach(function (n) {
      racine.addEventListener(n, function (e) { if (n !== 'pointermove' || Math.abs(e.movementY) + Math.abs(e.movementX) > 3) lacher(); }, { passive: true });
    });
    racine.addEventListener('input', function (e) {
      if (e.target.dataset.choix) {
        choix[e.target.dataset.choix] = e.target.value;
        if (e.target.dataset.choix === 'ordre') try { localStorage.setItem(CLE, choix.ordre); } catch (x) { /* mode privé */ }
        $('.mur-zone').scrollTop = 0;
        dessiner();
        return;
      }
      clearTimeout(minuteur);
      minuteur = setTimeout(function () { if (racine) { $('.mur-zone').scrollTop = 0; dessiner(); } }, 120);
    });
    racine.style.visibility = 'hidden';
    document.body.appendChild(hote);
    return Promise.all([].map.call(ombre.querySelectorAll('link'), function (l) { return new Promise(function (ok) { l.onload = l.onerror = ok; setTimeout(ok, 1500); }); }));
  }
  function auClavier(e) {
    if (e.key !== 'Escape' || KB.feuilleOuverte()) return;
    e.stopPropagation();
    retour();
  }
  var largeur = 0;
  function redresser() { if (racine && racine.clientWidth !== largeur) { largeur = racine.clientWidth; dessinerEnPlace(); } }

  /** { recherche : le clavier s'ouvre } */
  function ouvrir(options) {
    if (racine) return Promise.resolve();
    relever();
    choisis = null;
    choix = { filtre: 'tous', ordre: lire(CLE) || (entrees.some(function (e) { return e.place; }) ? 'place' : 'name') };
    if (!R.WALL_ORDERS.some(function (o) { return o.key === choix.ordre; })) choix.ordre = 'place';
    return monter().then(function () {
      if (!racine) return;
      largeur = racine.clientWidth;
      remplirFiltres();
      $('[data-choix="ordre"]').value = choix.ordre;
      dessiner();
      direChoix();
      racine.style.visibility = '';
      document.addEventListener('keydown', auClavier, true);
      window.addEventListener('resize', redresser);
      if (options && options.recherche) $('input').focus();
    });
  }
  function fermer(sansSuite) {
    if (!racine) return false;
    clearTimeout(minuteur);
    clearTimeout(appui);
    document.removeEventListener('keydown', auClavier, true);
    window.removeEventListener('resize', redresser);
    hote.remove();
    hote = racine = null;
    if (!sansSuite) KB.rattraper();
    return true;
  }
  /** Le bouton retour d'Android : le choix en cours, puis le mur. */
  function retour() {
    if (racine && choisis) { choisirPlusieurs(false); return true; }
    return fermer();
  }

  window.KBMur = { ouvrir: ouvrir, retour: retour };
})();
