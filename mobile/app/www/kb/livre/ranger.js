/* Kibôtos mobile — ranger à la main, comme dans le vrai classeur.
   On touche une carte puis sa place, ou on garde le doigt dessus et on la porte ; au bord, la page tourne.
   L'écran range aussitôt avec les règles du serveur (kb/regles.js) ; le serveur reçoit les gestes dans l'ordre. */
(function () {
  'use strict';
  var KB = window.KB, C = KB.classeur, R = window.KBRegles, L, esc = KB.esc;
  var tenue = null, file = Promise.resolve(), porteuse = null, bord = 0;

  function actif() { L = window.KBLivre; var r = L.racine(); return !!r && r.dataset.ranger !== undefined; }
  function rangement() { var s = window.KIBOTOS.series[0]; return R.arrangedFor(s.binder, s.but); }

  function commencer() {
    if (actif()) return;
    L.racine().dataset.ranger = '';
    L.filtrer('tout');
    var barre = document.createElement('div');
    barre.className = 'barre-ranger';
    L.racine().appendChild(barre);
    maj();
  }
  function finir() {
    if (!actif()) return false;
    tenue = null;
    lacherPorteuse();
    delete L.racine().dataset.ranger;
    L.racine().querySelector('.barre-ranger').remove();
    L.dessiner();
    return true;
  }
  function maj() {
    var c = tenue === null ? null : C.carteEn(tenue), neuve = c && (rangement().breaks || []).indexOf(C.cle(tenue)) >= 0;
    L.racine().querySelector('.barre-ranger').innerHTML = (c
      ? '<p><b>' + esc(String(c.number || c.index).split('/')[0]) + '</b> ' + esc(c.name) + '</p><button type="button" data-act="ranger-vide">Laisser vide</button>' +
        '<button type="button" data-act="ranger-page">' + (neuve ? 'À la suite' : 'Page neuve') + '</button><button type="button" data-act="ranger-reposer" aria-label="Reposer la carte">' + L.icone('fermer') + '</button>'
      : '<p>Touchez une carte, puis sa place</p><button type="button" class="plein" data-act="ranger-fini">Terminé</button>');
    L.dessiner();
  }

  /** L'écran d'abord, le serveur ensuite : ranger cent cartes à la suite ne doit jamais attendre. */
  function ranger(action, geste) {
    var s = window.KIBOTOS.series[0], but = s.but || 'all', n = window.KIBOTOS.niveau || 1;
    tenue = null;
    try {
      var r = R.arrangePockets(C.entrees(s.binder.printings), rangement(), action, geste), arr = Object.assign({}, s.binder.arrangements);
      arr[but] = { blanks: r.blanks, breaks: r.breaks, placed: r.placed };
      s.binder = Object.assign({}, s.binder, { arrangements: arr });
    } catch (err) { KB.toast(err.message, 'erreur'); maj(); return; }
    KB.effet('ajout');
    maj();
    file = file.then(function () { return KB.requete('/series/' + s.id + '/binder/arrange', { methode: 'POST', corps: Object.assign({ action: action, level: n, goal: s.but || null }, geste) }); })
      .catch(function (err) { KB.toast(err.message, 'erreur'); setTimeout(function () { location.reload(); }, 1800); });
  }

  function toucher(poche) {
    var c = C.carteEn(poche);
    if (tenue !== null && tenue !== poche) { ranger('move', { from: tenue, to: poche }); return; }
    if (tenue !== null) tenue = null;
    else if (c) { tenue = poche; KB.vibrer(12); }
    // Un vide voulu se referme d'un toucher : les cartes suivantes remontent.
    else if ((rangement().blanks || []).indexOf(poche) >= 0) { ranger('blank', { pocket: poche, on: false }); return; }
    maj();
  }

  /* ───── porter une carte au bout du doigt ───── */
  function prendre(poche, p) {
    var c = C.carteEn(poche);
    if (!c) return;
    if (!actif()) commencer();
    tenue = poche;
    KB.vibrer(18);
    maj();
    porteuse = document.createElement('img');
    porteuse.className = 'porteuse';
    porteuse.src = c.image;
    porteuse.alt = '';
    L.racine().appendChild(porteuse);
    placer(p);
  }
  function placer(p) { if (porteuse) porteuse.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px) translate(-50%,-62%) rotate(-3deg)'; }
  function porter(p, e) {
    placer(p);
    var sous = L.sous(e), vise = L.racine().querySelector('.po--visee');
    if (vise !== sous) { if (vise) vise.classList.remove('po--visee'); if (sous) sous.classList.add('po--visee'); }
    var large = L.racine().offsetWidth, sens = p.x > large - 34 ? 1 : p.x < 34 ? -1 : 0;
    if (!sens) { clearTimeout(bord); bord = 0; }
    else if (!bord) bord = setTimeout(function () { bord = 0; L.tourner(sens); }, 520);
  }
  function deposer(e, bouge) {
    lacherPorteuse();
    if (tenue === null) return;
    var sous = bouge && L.sous(e), poche = sous ? Number(sous.dataset.poche) : tenue;
    if (bouge && poche !== tenue) ranger('move', { from: tenue, to: poche });
    else if (bouge) { tenue = null; maj(); }
  }
  function lacherPorteuse() {
    clearTimeout(bord);
    bord = 0;
    if (porteuse) porteuse.remove();
    porteuse = null;
  }

  function agir(act) {
    if (act === 'fini') { finir(); return; }
    if (tenue === null) return;
    if (act === 'vide') ranger('blank', { pocket: tenue });
    else if (act === 'page') ranger('page', { pocket: tenue, on: (rangement().breaks || []).indexOf(C.cle(tenue)) < 0 });
    else { tenue = null; maj(); }
  }

  window.KBLivreRanger = {
    commencer: commencer, finir: finir, toucher: toucher, prendre: prendre, porter: porter, deposer: deposer, agir: agir,
    tient: function (poche) { return tenue === poche; }
  };
})();
