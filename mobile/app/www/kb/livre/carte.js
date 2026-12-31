/* Kibôtos mobile — une carte en main : elle sort de sa pochette, s'incline sous le doigt, se retourne.
   Glisser passe à la suivante du classeur (à la prochaine manquante, si l'on ne montre qu'elles). Tout ce
   qu'on demande pendant un échange se lit sans défiler : combien, lesquelles, où elle est rangée. */
(function () {
  'use strict';
  var KB = window.KB, C = KB.classeur, L, esc = KB.esc;
  var zone = null, poche = null, dos = false;

  function vraie(c) { return window.KIBOTOS.cards.find(function (x) { return x.index === c.index; }); }
  function mot(v) { return v.split(' (')[0]; }

  /** La pochette suivante qui tient une carte, dans l'ordre du classeur et selon ce qu'on montre. */
  function pocheVoisine(sens) {
    var b = C.reglages(), fin = C.pages() * b.rows * b.cols, f = L.filtre();
    for (var i = poche + sens; i >= 0 && i < fin; i += sens) {
      var c = C.carteEn(i);
      if (c && (f === 'tout' || (f === 'doubles' ? L.enTrop(c) : KB.objectifs.aTrouver(c)))) return i;
    }
    return null;
  }

  function htmlInfos(c) {
    var v = vraie(c), n = c.qty, trop = L.enTrop(c), place = C.place(c), b = C.reglages(), t = C.tome(Math.floor(poche / (b.rows * b.cols)) + 1);
    var tirages = c.tirage ? [] : KB.objectifs.tirages(v);
    var K = window.KIBOTOS, aime = v.favorites.indexOf(K.favorites[0].id) >= 0;
    return '<div class="main__infos" data-etat="' + (n > 0 ? 'la' : 'manque') + '">' +
      '<p class="main__n">' + (n > 0 ? '<b>×' + n + '</b><span>' + (n > 1 ? 'exemplaires' : 'exemplaire') + (trop ? ', dont <em>' + trop + ' en trop</em>' : '') + '</span>' : '<b>0</b><span>elle vous manque</span>') + '</p>' +
      '<h2>' + esc(c.name) + '</h2>' +
      '<p class="main__meta">n° ' + esc(c.number || c.index) + (c.tirage ? ' · ' + esc(c.tirage) : '') + ' · ' + esc(c.rarity) + (c.price ? ' · ' + KB.eur(c.price) : '') + '</p>' +
      (tirages.length ? '<ul class="main__tirages">' + tirages.map(function (x) {
        return '<li class="' + (x.n ? 'est-la' : x.manque ? 'est-manque' : '') + '">' + esc(mot(x.nom)) + ' <b>' + (x.n ? '×' + x.n : x.manque ? 'manque' : '0') + '</b></li>';
      }).join('') + '</ul>' : '') +
      (place ? '<p class="main__place">' + (C.tomes() > 1 ? 'Tome ' + t.tome + ', page ' : 'Page ') + t.page + ', pochette ' + (poche % (b.rows * b.cols) + 1) + (K.niveau > 1 ? ' · classeur ' + K.niveau : '') + '</p>' : '') +
      '<div class="main__gestes">' +
        '<button type="button" class="geste geste--plus" data-act="carte-plus"><b>+1</b><span>J’en ai une</span></button>' +
        '<button type="button" class="geste" data-act="carte-coeur" aria-pressed="' + aime + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S4 15 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3C20 15 12 20 12 20z"/></svg><span>Favori</span></button>' +
        (v.qtyTotale ? '<button type="button" class="geste" data-act="carte-ceder"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h13l-3.5-3.5M20 15H7l3.5 3.5"/></svg><span>Céder</span></button>' : '') +
        '<button type="button" class="geste" data-act="carte-fiche"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/></svg><span>Fiche</span></button>' +
      '</div></div>';
  }

  /** La carte part de sa pochette, ou y retourne : l'œil sait toujours où elle est rangée. */
  function depuisPochette(retour) {
    var el = L.racine().querySelector('[data-poche="' + poche + '"]'), corps = zone.querySelector('.main__carte');
    if (!el || !corps || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
    var a = cadre(el), b = cadre(corps);
    var de = { transform: 'translate(' + (a.x - b.x) + 'px,' + (a.y - b.y) + 'px) scale(' + a.w / b.w + ')' }, ici = { transform: 'none' };
    return corps.animate(retour ? [ici, de] : [de, ici], { duration: retour ? 200 : 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  function cadre(el) {
    var r = el.getBoundingClientRect(), p = KB.pose.point(r.left, r.top), q = KB.pose.point(r.right, r.bottom);
    return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, w: Math.abs(q.x - p.x) };
  }

  function dessiner(sens) {
    var c = C.carteEn(poche);
    dos = false;
    zone.innerHTML = '<div class="main" role="dialog" aria-modal="true" aria-label="' + esc(c.name) + '">' +
      '<div class="main__scene"><div class="main__carte' + (sens ? ' main__carte--vient' : '') + '" style="--sens:' + (sens || 0) + '"><div class="main__objet">' +
        '<img class="main__face" src="' + esc(c.image) + '" alt="" draggable="false"><img class="main__face main__face--dos" src="' + esc(C.dos()) + '" alt="" draggable="false"><i class="main__reflet"></i></div></div></div>' +
      htmlInfos(c) +
      '<button type="button" class="bt main__fermer" data-act="carte-fermer" aria-label="Remettre la carte dans sa pochette">' + L.icone('fermer') + '</button></div>';
    zone.querySelector('.main').addEventListener('click', function (e) { if (e.target === e.currentTarget) fermer(); });
    manier(zone.querySelector('.main__scene'), zone.querySelector('.main__objet'));
  }

  /** Le doigt incline la carte ; lâchée de côté elle laisse la place à sa voisine, vers le bas elle se range. */
  function manier(scene, objet) {
    var d = null;
    function incliner(x, y) {
      objet.style.transform = 'rotateY(' + ((dos ? 180 : 0) + x).toFixed(1) + 'deg) rotateX(' + y.toFixed(1) + 'deg)';
      objet.style.setProperty('--lx', 50 + x * 2 + '%');
      objet.style.setProperty('--ly', 50 - y * 2 + '%');
    }
    scene.addEventListener('pointerdown', function (e) { d = KB.pose.point(e.clientX, e.clientY); d.t = e.timeStamp; scene.setPointerCapture(e.pointerId); objet.classList.add('main__objet--tenu'); });
    scene.addEventListener('pointermove', function (e) {
      if (!d) return;
      var p = KB.pose.point(e.clientX, e.clientY), x = p.x - d.x, y = p.y - d.y;
      incliner(Math.max(-24, Math.min(24, x / 4)), Math.max(-20, Math.min(20, -y / 5)));
      objet.parentNode.style.transform = 'translate(' + (x * 0.35).toFixed(1) + 'px,' + (y > 0 ? y * 0.35 : 0).toFixed(1) + 'px)';
    });
    function lacher(e) {
      if (!d) return;
      var p = KB.pose.point(e.clientX, e.clientY), x = p.x - d.x, y = p.y - d.y, vite = Math.abs(x) / Math.max(1, e.timeStamp - d.t) > 0.45;
      d = null;
      objet.classList.remove('main__objet--tenu');
      objet.parentNode.style.transform = '';
      if (e.type === 'pointercancel') { incliner(0, 0); return; }
      if (Math.hypot(x, y) < 8) { dos = !dos; incliner(0, 0); KB.vibrer(8); return; }
      if (Math.abs(x) > Math.abs(y) && (Math.abs(x) > 70 || (vite && Math.abs(x) > 24)) && voisine(x < 0 ? 1 : -1)) return;
      if (y > 90 && y > Math.abs(x)) { fermer(); return; }
      incliner(0, 0);
    }
    scene.addEventListener('pointerup', lacher);
    scene.addEventListener('pointercancel', lacher);
  }

  function ouvrir(p) {
    L = window.KBLivre;
    poche = p;
    zone = L.avant();
    zone.hidden = false;
    dessiner();
    zone.classList.add('avant--carte');
    depuisPochette(false);
    zone.querySelector('.main__fermer').focus({ preventScroll: true });
  }
  function voisine(sens) {
    var p = pocheVoisine(sens), b = C.reglages();
    if (p === null) return false;
    poche = p;
    L.suivre(Math.floor(p / (b.rows * b.cols)) + 1);
    KB.vibrer(6);
    dessiner(sens);
    return true;
  }
  function fermer() {
    if (!zone) return false;
    var z = zone, retour = depuisPochette(true), el = L.racine().querySelector('[data-poche="' + poche + '"]');
    zone = null;
    z.classList.remove('avant--carte');
    z.classList.add('avant--part');
    function finir() {
      z.classList.remove('avant--part');
      if (!zone) { z.replaceChildren(); z.hidden = true; }
      if (el) el.focus({ preventScroll: true });
    }
    if (retour) retour.finished.then(finir, finir); else finir();
    return true;
  }

  function agir(act) {
    var c = C.carteEn(poche), v = vraie(c);
    if (act === 'fermer') fermer();
    else if (act === 'coeur') {
      if (!KB.peutFavori(v)) return;
      var liste = window.KIBOTOS.favorites[0].id, i = v.favorites.indexOf(liste);
      if (i < 0) v.favorites.push(liste); else v.favorites.splice(i, 1);
      KB.favori(v, liste, i < 0);
      relire();
    } else if (act === 'plus') {
      v.qty += 1;
      // Une pochette de reverse reçoit une reverse : le tirage ne se dit que dans un lot.
      (c.tirage ? KB.ajouterLot([{ index: v.index, qty: 1, tirages: [c.tirage] }]) : KB.ajouterExemplaire(v.index, 1)).then(relire, relire);
      relire();
    } else if (act === 'ceder') KB.ceder(v.index);
    else if (act === 'fiche') { fermer(); L.fermer(); location.hash = '#/carte/' + v.index; }
  }
  /** Un exemplaire de plus : la carte en main et celle du classeur, derrière, le disent aussitôt. */
  function relire() {
    if (!zone) return;
    L.dessiner();
    zone.querySelector('.main__infos').outerHTML = htmlInfos(C.carteEn(poche));
  }

  window.KBLivreCarte = { ouvrir: ouvrir, fermer: fermer, voisine: voisine, agir: agir, ouverte: function () { return !!zone; } };
})();
