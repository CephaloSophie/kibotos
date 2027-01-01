/** Coller des cartes dans le lot. */
import { $, K, dateFr, esc, ico, norm, pluriel, reduit, src } from '../outils.js';
import { SERIE, TODAY, byIndex, cards, prochaineSeq, state } from '../donnees.js';
import { billet, verrou } from '../billet.js';
import { Sommaire } from '../sommaire.js';
import { rafraichir, vueCle } from '../adresse.js';

export const Ajout = {
  ouvert: false,
  ouvrir: function () {
    if (this.ouvert) return;
    this.ouvert = true;
    const el = $('#ajout');
    el.innerHTML = this.html(); el.classList.remove('part'); el.hidden = false;
    verrou(true);
    this.majLot();
    // La caméra glisse dans la même pochette que la saisie.
    KB.lecteur.brancher({
      ajouter: function (c) { return Ajout.ajouter(c.index) ? undefined : 'plein'; },
      retirer: function (c) { Ajout.regler(c.index, -1); },
      ligne: function (c) { return state.lot.find(function (x) { return x.index === c.index; }); },
      valider: function () { Ajout.valider(); }
    });
  },
  fermer: function () {
    if (!this.ouvert) return;
    this.ouvert = false;
    // La pochette reste dans la page, cachée : la caméra, elle, s'arrête.
    KB.lecteur.fermer();
    const el = $('#ajout');
    verrou(Sommaire.ouvert);
    if (reduit()) el.hidden = true;
    else { el.classList.add('part'); setTimeout(function () { if (!Ajout.ouvert) { el.hidden = true; el.classList.remove('part'); } }, 280); }
    rafraichir();
  },
  quitter: function () {
    if (state.ajoutDirect) { state.ajoutDirect = false; location.replace('#/' + (vueCle === 'classeur' ? 'classeur/' + state.page : vueCle.replace(/\/$/, ''))); }
    else history.back();
  },
  html: function () {
    return '<div class="ajout-rabat"><div class="ajout-haut">' +
        '<button class="fermer" type="button" data-action="fermer-ajout" aria-label="Fermer la pochette">' + ico('fermer') + '</button>' +
        '<div><h1>Ajouter des cartes</h1><span class="main">glissées dans la pochette, une par une</span></div></div></div>' +
      '<div class="ajout-corps">' +
        '<div class="ajout-reglages"><span class="etiq">série : ' + esc(SERIE.name) + ' (' + SERIE.code + ')</span><span class="etiq">date : ' + dateFr(TODAY, true) + '</span></div>' +
        '<label class="saisie-lab" for="champAjout">numéro ou nom de la carte</label>' +
        '<div class="saisie" data-kb-champ>' + ico('loupe') + '<input id="champAjout" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="' + esc(K.exemple + ', ' + K.exempleIndex) + ' ou un nom" aria-describedby="aideAjout" aria-controls="suggestions">' +
        '<button class="saisie-camera" type="button" data-kb="camera" aria-label="Lire une carte avec la caméra">' + ico('camera') + '</button></div>' +
        '<p class="saisie-aide" id="aideAjout" aria-live="polite">Entrée glisse la première suggestion dans le lot.</p>' +
        '<ul class="suggestions" id="suggestions" aria-label="Suggestions"></ul>' +
        '<div class="lot-tete"><h2 id="lotTitre">Le lot</h2><div class="crans" id="crans" aria-hidden="true"></div></div>' +
        '<ul class="lot" id="lot" aria-labelledby="lotTitre"></ul>' +
      '</div>' +
      '<div class="ajout-pied"><button class="btn btn--encre" type="button" data-action="valider" id="btnValider">' + ico('coche') + 'Valider le lot<small id="valTotal"></small></button></div>';
  },
  chercher: function (q) {
    q = q.trim(); if (!q) return [];
    const m = q.match(/^0*(\d{1,3})\s*(?:\/\s*[A-Za-z0-9]*)?$/);
    if (m) {
      const n = +m[1], exact = byIndex.get(n);
      const autres = cards.filter(function (c) { return c.index !== n && String(c.index).indexOf(String(n)) === 0; });
      return [exact].concat(autres).filter(Boolean).slice(0, 5);
    }
    const nq = norm(q);
    return cards.filter(function (c) { return norm(c.name).indexOf(nq) >= 0; })
      .sort(function (a, b) { return (norm(b.name).indexOf(nq) === 0) - (norm(a.name).indexOf(nq) === 0) || a.index - b.index; }).slice(0, 5);
  },
  majSugg: function () {
    const champ = $('#champAjout'), l = this.chercher(champ.value);
    $('#suggestions').innerHTML = l.map(function (c, i) {
      const dans = state.lot.filter(function (x) { return x.index === c.index; })[0];
      return '<li><button class="sugg" type="button" data-ajoute="' + c.index + '" style="--r:' + (i % 2 ? .4 : -.4) + 'deg">' +
        '<img src="' + src(c) + '" alt="">' +
        '<span><b>' + esc(c.name) + '</b><span class="typo">' + c.number + '</span></span>' +
        '<span class="sugg-etat">' + (dans ? 'dans le lot ×' + dans.n : c.qty ? 'déjà ×' + c.qty : 'manquante !') + '</span></button></li>';
    }).join('');
    if (champ.value.trim() && !l.length) $('#aideAjout').textContent = 'Aucune carte ne répond à « ' + champ.value.trim() + ' ».';
    else if (!KB.booster.plein(state.lot, 'n')) $('#aideAjout').textContent = 'Entrée glisse la première suggestion dans le lot.';
  },
  ajouter: function (index) {
    const l = state.lot;
    let i = -1;
    l.forEach(function (x, k) { if (x.index === index) i = k; });
    if (!KB.booster.accepte(l, 'n', i < 0)) { $('#aideAjout').textContent = KB.booster.refus(); return false; }
    if (i >= 0) { const x = l.splice(i, 1)[0]; x.n = Math.min(99, x.n + 1); l.unshift(x); }
    else l.unshift({ index: index, n: 1 });
    state.derniere = index; state.anime = index;
    KB.effet('ajout');
    const champ = $('#champAjout'); champ.value = '';
    this.majSugg(); this.majLot();
    if (!KB.lecteur.actif()) champ.focus({ preventScroll: true });
    return true;
  },
  regler: function (index, delta) {
    const l = state.lot;
    let i = -1;
    l.forEach(function (x, k) { if (x.index === index) i = k; });
    if (i < 0) return;
    if (delta > 0 && !KB.booster.accepte(l, 'n', false)) { $('#aideAjout').textContent = KB.booster.refus(); return; }
    l[i].n += delta;
    if (l[i].n <= 0) l.splice(i, 1);
    else if (delta > 0) { const x = l.splice(i, 1)[0]; l.unshift(x); state.derniere = index; state.anime = index; }
    this.majLot(); this.majSugg();
  },
  majLot: function () {
    const l = state.lot;
    let total = 0;
    l.forEach(function (x) { total += x.n; });
    const charge = KB.booster.charge(l, 'n'), max = KB.booster.max();
    $('#lotTitre').innerHTML = 'Le lot <span class="typo">' + charge + ' / ' + max + ' ' + KB.booster.unite(max) + '</span>';
    // Dix crans au plus : au-delà, chacun vaut une part du booster.
    const nCrans = Math.min(10, max), pleins = charge ? Math.max(1, Math.round(charge / max * nCrans)) : 0;
    let crans = ''; for (let k = 0; k < nCrans; k++) crans += '<i class="' + (k < pleins ? 'p' : '') + '"></i>';
    $('#crans').innerHTML = crans;
    $('#lot').innerHTML = l.length ? l.map(function (x, k) {
      const c = byIndex.get(x.index);
      return '<li class="ligne' + (k === 0 ? ' en-tete' : '') + (state.anime === x.index && k === 0 ? ' neuve' : '') + '">' +
        '<span class="ligne-img"><img src="' + src(c) + '" alt=""><i class="coins"></i></span>' +
        '<span class="ligne-txt"><b>' + esc(c.name) + '</b><span class="typo">' + c.number + '</span><span class="main">' + (c.qty ? 'déjà ×' + c.qty + ' → ×' + (c.qty + x.n) : 'nouvelle au classeur !') + '</span>' + KB.lot.puce(x) + '</span>' +
        '<span class="compteur"><button class="bouton-couture" type="button" data-moins="' + c.index + '" aria-label="' + (x.n === 1 ? 'Retirer ' : 'Un de moins : ') + esc(c.name) + '">' + ico('moins') + '</button>' +
        '<output aria-label="Quantité">' + x.n + '</output>' +
        '<button class="bouton-couture" type="button" data-plus="' + c.index + '" aria-label="Un de plus : ' + esc(c.name) + '">' + ico('plus') + '</button></span></li>';
    }).join('') : '<li class="lot-vide"><span class="lot-vide-cartes" aria-hidden="true"><i style="--r:-8deg"></i><i style="--r:3deg"></i><i style="--r:10deg"></i></span>' +
      '<span class="main">La pochette est vide. Tapez un numéro ou un nom : la carte glisse ici, la dernière toujours en haut.</span>' +
      '<span class="typo">' + KB.booster.max() + ' ' + KB.booster.unite(KB.booster.max()) + ' au plus par lot</span></li>';
    state.anime = null;
    const b = $('#btnValider');
    b.disabled = !l.length;
    $('#valTotal').textContent = l.length ? ' · +' + pluriel(total, 'exemplaire', 'exemplaires') : '';
  },
  valider: function () {
    const l = state.lot; if (!l.length) return;
    KB.ajouterLot(l.map(function (x) { return { index: x.index, qty: x.n, tirages: x.tirages }; }));
    let total = 0, nouvelles = 0;
    l.slice().reverse().forEach(function (x) {
      const c = byIndex.get(x.index);
      if (!c.qty) { nouvelles++; c.firstAt = TODAY; }
      c.qty += x.n; c.lastAt = TODAY; c.seq = prochaineSeq(); total += x.n;
    });
    state.lot = []; state.derniere = null;
    this.majLot(); this.majSugg();
    billet('Lot validé : ' + pluriel(total, 'exemplaire ajouté', 'exemplaires ajoutés') + (nouvelles ? ', dont ' + pluriel(nouvelles, 'nouvelle carte', 'nouvelles cartes') : '') + '.');
  }
};
