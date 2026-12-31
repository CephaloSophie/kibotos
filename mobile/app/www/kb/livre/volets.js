/* Kibôtos mobile — les volets du grand classeur : trouver une carte, le plan des pages, régler. */
(function () {
  'use strict';
  var KB = window.KB, C = KB.classeur, L, esc = KB.esc, zone = null;
  var LIMITE = 120;

  function sansAccent(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }

  function poser(nom, contenu) {
    L = window.KBLivre;
    window.KBLivreCarte.fermer();
    zone = L.avant();
    zone.hidden = false;
    zone.classList.add('avant--volet');
    zone.innerHTML = '<section class="volet" role="dialog" aria-modal="true" aria-label="' + nom + '"><header class="volet__tete"><h2>' + nom + '</h2>' +
      '<button type="button" class="bt" data-act="volet-fermer" aria-label="Fermer">' + L.icone('fermer') + '</button></header><div class="volet__corps">' + contenu + '</div></section>';
    zone.onclick = function (e) { if (e.target === zone) fermer(); };
    zone.querySelector('.volet').tabIndex = -1;
    zone.querySelector('.volet').focus({ preventScroll: true });
    return zone.querySelector('.volet__corps');
  }
  function fermer() {
    if (!zone) return false;
    zone.onclick = null;
    zone.classList.remove('avant--volet');
    zone.replaceChildren();
    zone.hidden = true;
    zone = null;
    return true;
  }

  /* ───── Trouver ───── */
  /** Une ligne par pochette garnie d'une carte : avec les reverses à part, chacune a la sienne. */
  function lignes() {
    var b = C.reglages(), l = [];
    for (var i = 0; i < C.pages() * b.rows * b.cols; i += 1) { var c = C.carteEn(i); if (c) l.push({ poche: i, c: c, page: Math.floor(i / (b.rows * b.cols)) + 1 }); }
    return l;
  }
  function repond(c, q) {
    if (!q) return true;
    // Un nombre cherche le numéro de la carte, pas un « 1 » n'importe où : 7 trouve 007 et 7/103.
    if (/^\d+$/.test(q)) return c.index === Number(q) || Number(String(c.number || '').split('/')[0].replace(/\D/g, '')) === Number(q);
    return q.split(/\s+/).every(function (m) { return sansAccent(c.name + ' ' + c.number + ' ' + c.rarity).indexOf(m) >= 0; });
  }
  function trouver() {
    var vues = [['tout', 'Toutes'], ['manquantes', 'Manquantes'], ['doubles', 'En trop']], garde = window.KBLivre.filtre();
    var corps = poser('Trouver une carte', '<label class="cherche"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/></svg>' +
      '<input type="search" placeholder="Numéro ou nom" aria-label="Numéro ou nom" autocomplete="off" enterkeyhint="search"></label>' +
      '<div class="vues" role="radiogroup" aria-label="Cartes cherchées">' + vues.map(function (v) { return '<button type="button" role="radio" data-vue="' + v[0] + '"></button>'; }).join('') + '</div><ol class="trouves"></ol>');
    var champ = corps.querySelector('input'), liste = corps.querySelector('ol'), toutes = lignes();
    var trie = { tout: toutes, manquantes: toutes.filter(function (l) { return KB.objectifs.aTrouver(l.c); }), doubles: toutes.filter(function (l) { return L.enTrop(l.c); }) };
    function maj() {
      var q = sansAccent(champ.value.trim()), r = trie[garde].filter(function (l) { return repond(l.c, q); });
      vues.forEach(function (v, i) {
        var b = corps.querySelectorAll('[data-vue]')[i];
        b.innerHTML = v[1] + ' <b>' + KB.nb(trie[v[0]].length) + '</b>';
        b.setAttribute('aria-checked', String(v[0] === garde));
      });
      liste.innerHTML = r.length ? r.slice(0, LIMITE).map(function (l) {
        var c = l.c, trop = L.enTrop(c), m = KB.objectifs.manque(c), t = C.tome(l.page);
        return '<li><button type="button" data-aller="' + l.poche + '"><img src="' + esc(c.image) + '" alt="" loading="lazy" class="' + (c.qty > 0 ? '' : 'absente') + '">' +
          '<span class="trouve__texte"><b>' + esc(c.name) + '</b><small>n° ' + esc(c.number || c.index) + (c.tirage ? ' · ' + esc(c.tirage) : '') + ' · ' + (C.tomes() > 1 ? 'tome ' + t.tome + ', ' : '') + 'p. ' + t.page + (m.length ? ' · manque ' + esc(m.join(', ')) : '') + '</small></span>' +
          '<span class="trouve__n' + (c.qty > 0 ? '' : ' trouve__n--manque') + '">' + (garde === 'doubles' ? '+' + trop : c.qty > 0 ? '×' + c.qty : 'manque') + '</span></button></li>';
      }).join('') + (r.length > LIMITE ? '<li class="trouves__suite">' + KB.nb(r.length - LIMITE) + ' autres : précisez le nom ou le numéro.</li>' : '')
        : '<li class="trouves__suite">' + (q ? 'Aucune carte de ce classeur ne répond à « ' + esc(champ.value) + ' ».' : garde === 'doubles' ? 'Aucune carte en trop dans ce classeur.' : 'Rien ne manque ici.') + '</li>';
    }
    corps.addEventListener('click', function (e) {
      var v = e.target.closest('[data-vue]'), a = e.target.closest('[data-aller]');
      if (v) { garde = v.dataset.vue; maj(); }
      if (a) aller(Number(a.dataset.aller));
    });
    champ.addEventListener('input', maj);
    champ.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var p = liste.querySelector('[data-aller]'); if (p) aller(Number(p.dataset.aller)); } });
    maj();
    // Le clavier du téléphone cacherait les manquantes déjà listées : on ne l'ouvre pas d'office.
    if (window.matchMedia('(pointer: fine)').matches) champ.focus();
  }
  function aller(poche) { fermer(); L.montrer(poche); }

  /* ───── Le plan des pages ───── */
  function plan() {
    var ouvertes = window.KBLivre.pages(), h = '', bilan = { complete: 0, partielle: 0, vide: 0 }, t = null;
    for (var p = 1; p <= C.pages(); p += 1) {
      var e = C.etat(p), x = C.tome(p), pct = e.cartes.length ? Math.round((e.cartes.length - e.reste) / e.cartes.length * 100) : 0;
      if (e.cartes.length) bilan[e.statut] += 1;
      if (C.tomes() > 1 && x.tome !== t) { h += (t ? '</div>' : '') + '<h3>Tome ' + x.tome + '</h3><div class="plan">'; t = x.tome; }
      h += '<button type="button" class="plan__page plan__page--' + (e.cartes.length ? e.statut : 'blanche') + (ouvertes.indexOf(p) >= 0 ? ' est-ouverte' : '') + '" data-page="' + p + '" style="--p:' + pct + '%"' +
        ' aria-label="' + esc(C.etiquette(p)) + ', ' + (e.cartes.length ? e.reste ? e.reste + ' à trouver' : 'complète' : 'sans carte') + '"><b>' + x.page + '</b><small>' + (e.cartes.length ? e.reste ? '−' + e.reste : '✓' : '') + '</small></button>';
    }
    var corps = poser('Pages', '<p class="plan__bilan"><span class="est-complete">' + bilan.complete + ' complètes</span><span class="est-partielle">' + bilan.partielle + ' en cours</span><span class="est-vide">' + bilan.vide + ' vides</span></p>' +
      (t ? h + '</div>' : '<div class="plan">' + h + '</div>'));
    corps.addEventListener('click', function (e2) { var b = e2.target.closest('[data-page]'); if (b) { fermer(); L.allerA(Number(b.dataset.page)); } });
    var ici = corps.querySelector('.est-ouverte');
    if (ici) ici.scrollIntoView({ block: 'center' });
  }

  /* ───── Régler ───── */
  var POSES = [
    { v: 'auto', nom: 'Suivre le téléphone', aide: 'Couché, deux pages ; debout, une page' },
    { v: 'couche', nom: 'Toujours deux pages', aide: 'Même si la rotation du téléphone est verrouillée' },
    { v: 'debout', nom: 'Toujours une page', aide: 'L’affichage ne se couche plus tout seul' }
  ];
  function plus() {
    var corps = poser('Régler', '<div class="gestes-volet">' +
      '<button type="button" data-act="volet-ranger">' + window.KBLivre.icone('ranger') + '<span><b>Ranger à la main</b><small>Déplacer une carte, laisser une pochette vide</small></span></button>' +
      '<button type="button" data-act="volet-classeur">' + window.KBLivre.icone('reglages') + '<span><b>Comme mon vrai classeur</b><small>Pochettes, feuilles, couleurs, reliure</small></span></button>' +
      '<button type="button" data-act="volet-changer">' + window.KBLivre.icone('plan') + '<span><b>Un autre classeur</b><small>Choisir parmi les vôtres</small></span></button></div>' +
      '<h3>Quand je tourne le téléphone</h3><div class="choix" role="radiogroup" aria-label="Quand je tourne le téléphone">' + POSES.map(function (o) {
        return '<button type="button" role="radio" data-pose-choix="' + o.v + '"><i></i><span><b>' + o.nom + '</b><small>' + o.aide + '</small></span></button>';
      }).join('') + '</div>');
    function maj() { [].forEach.call(corps.querySelectorAll('[data-pose-choix]'), function (b) { b.setAttribute('aria-checked', String(b.dataset.poseChoix === KB.pose.preference())); }); }
    corps.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pose-choix]');
      if (!b) return;
      KB.pose.preferer(b.dataset.poseChoix);
      maj();
    });
    maj();
  }

  function agir(act) {
    fermer();
    if (act === 'ranger') window.KBLivreRanger.commencer();
    else if (act === 'classeur') KB.reglagesClasseur();
    else if (act === 'changer') KB.choisirClasseur('#/classeur/1');
  }

  window.KBLivreVolets = { trouver: trouver, plan: plan, plus: plus, fermer: fermer, agir: agir };
})();
