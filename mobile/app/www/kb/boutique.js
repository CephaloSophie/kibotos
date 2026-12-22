/* Kibôtos mobile — diamants, VIP, scans et boutique.
   Chargé par le noyau au premier usage (data-kb="boutique"). Tout vient du serveur : ce qui
   s'achète, son prix, ce que le compte possède. Rien n'est calculé ici, rien n'est promis. */
(function () {
  'use strict';
  var KB = window.KB, el = KB.el, esc = KB.esc, nb = KB.nb;
  var fmtJour = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' });
  // Un achat coupé par le réseau se rejoue avec le même identifiant : il ne compte qu'une fois.
  var enCours = {};

  function pluriel(n, un, plusieurs) { return nb(n) + ' ' + (n > 1 ? plusieurs : un); }
  function capacite(c) { return c === null || c === undefined ? 'sans limite de cartes' : 'jusqu’à ' + pluriel(c, 'carte', 'cartes'); }
  function contenu(c) {
    if (c.kind === 'BINDER') return nb(c.quantity) + ' × ' + (c.name || 'classeur') + ' (' + capacite(c.capacity) + ')';
    if (c.kind === 'VIP_DAYS') return pluriel(c.quantity, 'jour VIP', 'jours VIP');
    if (c.kind === 'SCANS') return pluriel(c.quantity, 'scan', 'scans');
    return pluriel(c.quantity, 'diamant', 'diamants');
  }

  function resume(e) {
    var b = e.binders, s = e.scans;
    var lignes = [
      ['Diamants', nb(e.diamonds)],
      ['VIP', e.vip.active ? 'jusqu’au ' + fmtJour.format(new Date(e.vip.until)) : 'non'],
      ['Classeurs', nb(b.used) + ' sur ' + nb(b.max)],
      ['Scans aujourd’hui', s.limit === null ? 'sans limite' : 'encore ' + nb(s.remaining)]
    ];
    var boite = el('<section class="section"><h3>Votre compte</h3><div class="series"></div></section>');
    lignes.forEach(function (l) {
      boite.lastChild.appendChild(el('<div class="serie serie--fixe"><span class="serie__texte"><span class="serie__meta">' + l[0] + '</span><span class="serie__nom">' + esc(l[1]) + '</span></span></div>'));
    });
    if (e.daily.enabled) {
      boite.appendChild(el('<p class="discret">' + (e.daily.claimed ? 'Diamants du jour reçus' : 'Diamants du jour à recevoir') + ' : ' + nb(e.daily.amount) +
        '. Jour ' + (e.daily.position + 1) + ' sur ' + e.daily.days.length + ' ; un jour manqué ramène au premier.</p>'));
    }
    return boite;
  }

  function article(titre, details, prix, solde, libre, acheter) {
    var ligne = el('<div class="serie serie--fixe serie--colonne"><span class="serie__texte"><span class="serie__nom">' + esc(titre) + '</span>' +
      details.filter(Boolean).map(function (d) { return '<span class="serie__meta">' + esc(d) + '</span>'; }).join('') + '</span>' +
      '<button type="button" class="bouton bouton--petit"></button></div>');
    var bouton = ligne.querySelector('button');
    var texte = pluriel(prix, 'diamant', 'diamants');
    if (!libre) { bouton.disabled = true; bouton.textContent = 'Déjà obtenu'; return ligne; }
    if (solde < prix) { bouton.disabled = true; bouton.textContent = texte + ' · il en manque ' + nb(prix - solde); return ligne; }
    bouton.textContent = texte;
    bouton.setAttribute('aria-label', titre + ', ' + texte);
    bouton.addEventListener('click', function () {
      if (bouton.dataset.sur !== '1') { bouton.dataset.sur = '1'; bouton.textContent = 'Dépenser ' + texte + ' ?'; bouton.classList.add('bouton--confirmer'); return; }
      bouton.disabled = true;
      acheter();
    });
    return ligne;
  }

  function dessiner(corps, e) {
    corps.innerHTML = '';
    corps.appendChild(resume(e));
    function payer(cle, chemin, demande) {
      var opId = enCours[cle] || (enCours[cle] = KB.nouvelleOperation());
      KB.requete(chemin, { methode: 'POST', corps: Object.assign({ opId: opId }, demande) }).then(function (suite) {
        delete enCours[cle];
        KB.retenirEconomie(suite);
        KB.effet('lot');
        KB.toast('C’est à vous.');
        dessiner(corps, suite);
      }, function (err) {
        // Un refus est définitif ; sans réponse, on ne sait pas : le même identifiant resservira.
        if (err.statut >= 400 && err.statut < 500) delete enCours[cle];
        KB.toast(err.message, 'erreur');
        charger(corps);
      });
    }
    if (e.convertible.length) {
      var c = el('<section class="section"><h3>Un classeur de plus</h3><p class="discret">Un classeur accueille une série, s’il est assez grand pour elle.</p><div class="series"></div></section>');
      e.convertible.forEach(function (m) {
        c.lastChild.appendChild(article(m.name, [capacite(m.capacity), m.description], m.priceDiamonds, e.diamonds, true, function () {
          payer('b' + m.id, '/economy/binders', { modelId: m.id, price: m.priceDiamonds });
        }));
      });
      corps.appendChild(c);
    }
    if (e.offers.length) {
      var o = el('<section class="section"><h3>Offres</h3><div class="series"></div></section>');
      e.offers.forEach(function (x) {
        var fin = x.endsAt ? 'Jusqu’au ' + fmtJour.format(new Date(x.endsAt)) : '';
        o.lastChild.appendChild(article(x.title, [x.contents.map(contenu).join(' + '), x.description, fin], x.amount, e.diamonds, x.available, function () {
          payer('o' + x.id, '/economy/purchases', { offerId: x.id, price: x.amount });
        }));
      });
      corps.appendChild(o);
    }
    if (!e.convertible.length && !e.offers.length) corps.appendChild(el('<section class="section"><p class="discret">Rien à échanger pour l’instant. Vos diamants restent à vous.</p></section>'));
  }

  function charger(corps) {
    return KB.requete('/economy').then(function (e) {
      KB.retenirEconomie(e);
      dessiner(corps, e);
    }, function (err) {
      corps.innerHTML = '';
      corps.appendChild(el('<section class="section"><p class="discret">' + esc(err.message) + '</p></section>'));
    });
  }

  window.KBBoutique = {
    ouvrir: function () {
      var corps = el('<div class="reglages"><section class="section"><p class="discret">Chargement…</p></section></div>');
      KB.ouvrirFeuille('Diamants et boutique', corps);
      charger(corps);
    }
  };
})();
