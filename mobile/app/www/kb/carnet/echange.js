/* Kibôtos mobile — noter un échange : une carte part, une carte arrive.
   La même écriture que « Céder cette carte » (`POST /movements`), pensée pour la table d'un salon : on
   part de n'importe quelle carte du carnet, chaque côté se remplit d'un toucher, et la personne et le
   lieu restent notés d'un échange à l'autre. Annulable dans l'historique, comme tout mouvement. */
(function () {
  'use strict';
  var KB = window.KB, esc = KB.esc, el = KB.el, M = window.KBMonde;
  var COTES = { donne: 'Je donne', recoit: 'Je reçois' };
  var PROPOSEES = 12;

  function memoire(cle, valeur) {
    try { if (valeur === undefined) return sessionStorage.getItem('kb.salon.' + cle) || ''; sessionStorage.setItem('kb.salon.' + cle, valeur); } catch (e) { /* mode privé */ }
    return '';
  }

  /** `depart` : une carte du carnet ; elle part si j'en ai en trop, sinon c'est elle que je reçois. */
  function ouvrir(depart, apres) {
    var cotes = { donne: null, recoit: null }, ouvert = null, enVoi = false, monde = null, fait = false;
    var corps = el('<div class="reglages echange"><div class="echange__cotes"></div><div class="echange__choisir" hidden>' +
      '<label class="champ"><span></span><input type="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Numéro ou nom"></label><div class="catalogue__liste" aria-live="polite"></div></div>' +
      '<div class="echange__fin"><p class="echange__valeur" aria-live="polite"></p><div class="echange__qui"><label class="champ"><span>Avec qui (facultatif)</span><input type="text" maxlength="120" autocomplete="off" data-cle="person"></label>' +
      '<label class="champ"><span>Où (facultatif)</span><input type="text" maxlength="120" autocomplete="off" data-cle="place"></label></div>' +
      '<button type="button" class="bouton bouton--large bouton--plein">Noter l’échange</button></div></div>');
    var $ = function (q) { return corps.querySelector(q); };
    var valider = $('.echange__fin > .bouton'), champ = $('.echange__choisir input'), resultats = $('.catalogue__liste');
    [].forEach.call(corps.querySelectorAll('[data-cle]'), function (i) { i.value = memoire(i.dataset.cle); i.addEventListener('input', function () { memoire(i.dataset.cle, i.value); }); });

    /* ── Un côté : la carte, son tirage s'il y en a plusieurs ── */
    function htmlCote(cle) {
      var x = cotes[cle];
      if (!x) return '<button type="button" class="echange__cote echange__cote--vide" data-cote="' + cle + '"><small>' + COTES[cle] + '</small><b>+</b><span>Choisir la carte</span></button>';
      var tirages = cle === 'donne' ? Object.keys(x.tenus) : x.tirages;
      return '<div class="echange__cote"><small>' + COTES[cle] + '</small><button type="button" class="echange__carte" data-cote="' + cle + '" aria-label="' + COTES[cle] + ' : ' + esc(x.name) + ', changer"><img alt="" src="' + esc(x.image) + '"><span>' + esc(x.name) + '</span><small>' + esc(x.number) + '</small></button>' +
        (tirages.length > 1 ? '<div class="puces" role="radiogroup" aria-label="Tirage">' + tirages.map(function (v) { return '<button type="button" class="puce" role="radio" data-tirage="' + esc(v) + '" data-de="' + cle + '" aria-checked="' + (v === x.tirage) + '">' + esc(v.split(' (')[0]) + '</button>'; }).join('') + '</div>' : '') + '</div>';
    }
    function dessiner() {
      $('.echange__cotes').innerHTML = htmlCote('donne') + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h14M14.5 4.5L18 8l-3.5 3.5M20 16H6M9.5 12.5L6 16l3.5 3.5"/></svg>' + htmlCote('recoit');
      $('.echange__choisir').hidden = !ouvert;
      $('.echange__fin').hidden = !!ouvert;
      var d = cotes.donne, r = cotes.recoit;
      $('.echange__valeur').textContent = d && r ? KB.eur(d.price) + ' contre ' + KB.eur(r.price) : '';
      valider.disabled = !(d && r && d.cardId && r.cardId) || enVoi;
    }

    /* ── Choisir : d'abord ce que le carnet propose, puis tout le catalogue ── */
    function choisir(cle) {
      ouvert = cle;
      champ.value = '';
      $('.echange__choisir .champ span').textContent = COTES[cle] + ' : quelle carte ?';
      dessiner();
      proposer();
      champ.focus({ preventScroll: true });
    }
    function ligne(c, detail) {
      return '<button type="button" class="serie" data-prendre><img class="mini-carte" alt="" loading="lazy" src="' + esc(c.image) + '"><span class="serie__texte"><span class="serie__nom">' + esc(c.name) + '</span><span class="serie__meta">' + esc(detail) + '</span></span></button>';
    }
    function detail(c) { return c.number + ' · ' + c.serie.titre + (ouvert === 'donne' ? (c.spare ? ' · ' + c.spare + ' en trop' : ' · la seule') : c.qty ? ' · déjà ×' + c.qty : c.wanted ? ' · je la cherche' : ''); }
    function proposer() {
      var q = champ.value.trim(), cle = ouvert, autre = cotes[cle === 'donne' ? 'recoit' : 'donne'];
      var cartes = (monde ? monde.cartes() : []).filter(function (c) { return (cle === 'donne' ? (q ? c.qty : c.spare) : (q ? true : c.wanted)) && (!autre || autre.id !== c.id) && (!q || window.KBCarnet.repond(c, q)); });
      cartes.sort(function (a, b) { return cle === 'donne' ? (b.spare > 0) - (a.spare > 0) || b.price - a.price : (b.wanted > 0) - (a.wanted > 0) || b.price - a.price; });
      var montrees = cartes.slice(0, PROPOSEES);
      resultats.innerHTML = montrees.map(function (c) { return ligne(c, detail(c)); }).join('') || '<p class="discret">' + (q ? 'Aucune carte de vos séries.' : cle === 'donne' ? 'Rien en trop : cherchez la carte qui part.' : 'Cherchez la carte qui arrive.') + '</p>';
      [].forEach.call(resultats.querySelectorAll('[data-prendre]'), function (b, i) { b.addEventListener('click', function () { prendre(cle, montrees[i]); }); });
      if (cle === 'recoit' && q.length > 2 && montrees.length < 4) auCatalogue(q, montrees);
    }
    function auCatalogue(q, deja) {
      KB.requete('/series/cards/search?limit=10&q=' + encodeURIComponent(q), { toutes: true }).then(function (r) {
        if (ouvert !== 'recoit' || champ.value.trim() !== q) return;
        r.data.forEach(function (x) {
          if (deja.some(function (c) { return c.number === x.number && c.name === x.name; })) return;
          var c = { id: 'x' + x._id, cardId: String(x._id), name: x.name, number: x.number, image: KB.urlImage(x.image), price: x.priceEur || 0, tirages: x.versions || [], tenus: {} };
          var b = el(ligne(c, x.number + ' · ' + (x.seriesName || '')));
          b.addEventListener('click', function () { prendre('recoit', c); });
          resultats.appendChild(b);
        });
      }, function () { /* sans réseau, il reste le carnet */ });
    }
    /** Le carnet ne garde pas l'identifiant d'une carte : le serveur le donne, avec ses tirages. */
    function prendre(cle, c) {
      var x = cotes[cle] = { id: c.id, cardId: c.cardId || null, name: c.name, number: c.number, image: c.image, price: c.price, tirages: c.tirages || [], tenus: c.tenus || {}, tirage: null };
      ouvert = null;
      dessiner();
      KB.vibrer(10);
      var pret = x.cardId ? Promise.resolve(null) : KB.requete('/cards/identify?series=' + c.serie.id + '&index=' + c.index, { toutes: true }).then(function (r) {
        x.cardId = String(r.card.id);
        x.tirages = r.card.versions || [];
        x.tenus = r.card.held || {};
      });
      pret.then(function () {
        var enTrop = Object.keys(c.spares || {}), cherches = c.printings || [];
        x.tirage = cle === 'donne' ? enTrop[0] || Object.keys(x.tenus)[0] || null : cherches[0] || x.tirages[0] || null;
        dessiner();
      }, function (e) { if (cotes[cle] === x) cotes[cle] = null; dessiner(); KB.toast(e.statut ? e.message : 'Pas de réseau : un échange se note en ligne.', 'erreur'); });
    }

    function noter() {
      var d = cotes.donne, r = cotes.recoit;
      enVoi = true;
      dessiner();
      KB.requete('/movements', { methode: 'POST', toutes: true, corps: {
        kind: 'trade', quantity: 1, outCardId: d.cardId, inCardId: r.cardId,
        outVersion: (Object.keys(d.tenus).length > 1 && d.tirage) || undefined, inVersion: (r.tirages.length > 1 && r.tirage) || undefined,
        person: memoire('person') || undefined, place: memoire('place') || undefined
      } }).then(function () {
        fait = true;
        M.perime();
        KB.aRattraper();
        KB.effet('lot');
        KB.toast('Échange noté · annulable dans l’historique');
        KB.fermerFeuille();
      }, function (e) { enVoi = false; dessiner(); KB.toast(e.statut ? e.message : 'Pas de réseau : l’échange n’est pas noté.', 'erreur'); });
    }

    corps.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.tirage) { cotes[b.dataset.de].tirage = b.dataset.tirage; dessiner(); }
      else if (b.dataset.cote) choisir(b.dataset.cote);
    });
    var minuteur = null;
    champ.addEventListener('input', function () { clearTimeout(minuteur); minuteur = setTimeout(proposer, 180); });
    valider.addEventListener('click', noter);

    dessiner();
    KB.ouvrirFeuille('Noter un échange', corps, { aLaFermeture: function () { if (apres) apres(fait); else if (fait) KB.rattraper(); } });
    M.charger().then(function (m) { monde = m; if (ouvert) proposer(); }, function () { /* le catalogue reste */ });
    if (depart) prendre(depart.spare ? 'donne' : 'recoit', depart);
  }

  window.KBEchange = { ouvrir: ouvrir };
})();
