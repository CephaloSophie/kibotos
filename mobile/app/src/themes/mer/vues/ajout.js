/** Remonter des cartes : le lot. */
import { $, $$, AUJOURDHUI, esc, mvtReduit, pluriel } from '../outils.js';
import { cartes, etat, parIndex } from '../donnees.js';
import { bulle } from '../eau.js';
import { VALIDER, filetVide, gabarit, htmlLigne, htmlPrise, htmlProposition, proposer } from './filet.js';

export function ecranAjout(el, r, calque) {
  // Le booster de la série ; dix flotteurs au plus, chacun une part du filet au-delà.
  const MAX = KB.booster.max(), FLOTTEURS = Math.min(10, MAX);
  el.innerHTML = gabarit(FLOTTEURS);
  calque.innerHTML = VALIDER;

  const champ = $('#champ', el), sugg = $('#sugg', el), lotEl = $('#lot', el);
  let choix = 0, propositions = [];

  function montrerSugg() {
    propositions = proposer(champ.value);
    choix = 0;
    if (!propositions.length) {
      sugg.hidden = !champ.value.trim();
      sugg.innerHTML = champ.value.trim() ? '<p class="sugg" style="min-height:56px">Aucune carte ne correspond à « ' + esc(champ.value.trim()) + ' ».</p>' : '';
      champ.setAttribute('aria-expanded', String(!sugg.hidden));
      return;
    }
    sugg.innerHTML = propositions.map(htmlProposition).join('');
    sugg.hidden = false;
    champ.setAttribute('aria-expanded', 'true');
    champ.setAttribute('aria-activedescendant', 'sg-0');
  }
  function fermerSugg() { sugg.hidden = true; champ.setAttribute('aria-expanded', 'false'); champ.removeAttribute('aria-activedescendant'); }

  function positions() { const m = {}; $$('.ligne', lotEl).forEach(function (l) { m[l.dataset.index] = l.getBoundingClientRect().top; }); return m; }

  function rendreLot(effet) {
    const avant = positions();
    lotEl.innerHTML = etat.lot.map(function (l, i) { return htmlLigne(l, i === 0 && !!effet); }).join('');
    if (effet && !mvtReduit.matches) {
      $$('.ligne', lotEl).forEach(function (l) {
        const i = l.dataset.index, a = avant[i];
        if (+i === effet.index) {
          if (effet.nouvelle) l.classList.add('remonte');
          else {
            const d = a - l.getBoundingClientRect().top;
            l.animate([{ transform: 'translateY(' + d + 'px)' }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.3,1.25,.5,1)' });
            l.classList.add('touche');
          }
        } else if (a !== undefined) {
          const dd = a - l.getBoundingClientRect().top;
          if (dd) l.animate([{ transform: 'translateY(' + dd + 'px)' }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.2,.8,.2,1)' });
        }
      });
    }
    const n = etat.lot.length, ex = etat.lot.reduce(function (s, l) { return s + l.qty; }, 0);
    const charge = KB.booster.charge(etat.lot, 'qty'), pleins = charge ? Math.max(1, Math.round(charge / MAX * FLOTTEURS)) : 0;
    $('#nb-lignes', el).textContent = charge + ' / ' + MAX + ' ' + KB.booster.unite(MAX);
    $$('.ralingue i', el).forEach(function (f, i) { f.classList.toggle('plein', i < pleins); });
    $('#filet-vide', el).innerHTML = n ? '' : filetVide();
    $('#valider-txt', calque).innerHTML = n ? '<b class="num">' + pluriel(ex, 'exemplaire', 'exemplaires') + '</b>' + pluriel(n, 'carte', 'cartes') + ' dans le filet' : '<b>Filet vide</b>' + MAX + ' ' + KB.booster.unite(MAX) + ' au plus';
    $('[data-act="valider"]', calque).disabled = !n;
  }

  function rendrePeche() {
    $('#peche', el).innerHTML = cartes.filter(function (c) { return c.qty === 0; }).slice(0, 14).map(htmlPrise).join('');
  }

  function prendre(index) {
    const k = etat.lot.findIndex(function (l) { return l.index === index; }), c = parIndex.get(index);
    if (!KB.booster.accepte(etat.lot, 'qty', k < 0)) { bulle(KB.booster.refus()); return false; }
    if (k >= 0) {
      const l = etat.lot.splice(k, 1)[0]; l.qty++; etat.lot.unshift(l);
      rendreLot({ index: index, nouvelle: false });
    } else {
      etat.lot.unshift({ index: index, qty: 1 });
      rendreLot({ index: index, nouvelle: true });
    }
    KB.effet('ajout');
    bulle(c.name + ' remonte en tête du filet.');
  }

  champ.addEventListener('input', montrerSugg);
  champ.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!propositions.length) return;
      e.preventDefault();
      choix = (choix + (e.key === 'ArrowDown' ? 1 : -1) + propositions.length) % propositions.length;
      $$('.sugg', sugg).forEach(function (s, i) { s.setAttribute('aria-selected', String(i === choix)); });
      champ.setAttribute('aria-activedescendant', 'sg-' + choix);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (!propositions.length) propositions = proposer(champ.value);
      if (propositions[choix]) { prendre(propositions[choix].index); champ.value = ''; fermerSugg(); }
    } else if (e.key === 'Escape') { fermerSugg(); }
  });
  champ.addEventListener('blur', function () { setTimeout(fermerSugg, 180); });
  el.addEventListener('click', function (e) {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.index) { prendre(+b.dataset.index); champ.value = ''; fermerSugg(); champ.focus({ preventScroll: true }); }
    else if (b.dataset.prise) prendre(+b.dataset.prise);
    else if (b.dataset.plus || b.dataset.moins) {
      const idx = +(b.dataset.plus || b.dataset.moins), l = etat.lot.find(function (x) { return x.index === idx; });
      if (!l) return;
      if (b.dataset.plus && !KB.booster.accepte(etat.lot, 'qty', false)) { bulle(KB.booster.refus()); return; }
      l.qty += b.dataset.plus ? 1 : -1;
      if (l.qty <= 0) {
        const ligne = b.closest('.ligne');
        etat.lot = etat.lot.filter(function (x) { return x !== l; });
        if (!mvtReduit.matches) ligne.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateX(40px)' }], { duration: 220 }).onfinish = function () { rendreLot(null); };
        else rendreLot(null);
      } else {
        $('output', b.closest('.ligne')).textContent = l.qty;
        rendreLot(null);
      }
    }
  });
  calque.addEventListener('click', function (e) {
    if (e.target.closest('[data-act="valider"]')) validerLot();
  });
  function validerLot() {
    if (!etat.lot.length) return;
    const n = etat.lot.length;
    let ex = 0;
    KB.ajouterLot(etat.lot);
    etat.lot.forEach(function (l) { const c = parIndex.get(l.index); c.qty += l.qty; ex += l.qty; c.lastAt = AUJOURDHUI; if (!c.firstAt) c.firstAt = AUJOURDHUI; });
    const lignes = $$('.ligne', lotEl);
    etat.lot = [];
    const fin = function () { rendreLot(null); rendrePeche(); };
    if (!mvtReduit.matches && lignes.length) {
      lignes.forEach(function (l, i) { l.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-120px) scale(.9)', opacity: 0 }], { duration: 520, delay: i * 50, easing: 'cubic-bezier(.5,0,.7,.4)', fill: 'forwards' }); });
      setTimeout(fin, 520 + lignes.length * 50);
    } else fin();
    bulle('Lot validé : ' + pluriel(n, 'carte', 'cartes') + ', ' + pluriel(ex, 'exemplaire', 'exemplaires') + ' remontés.');
  }

  // La caméra remplit le même filet que le clavier.
  const rappels = {
    ajouter: function (c) {
      if (!KB.booster.accepte(etat.lot, 'qty', !etat.lot.some(function (l) { return l.index === c.index; }))) return 'plein';
      prendre(c.index);
    },
    retirer: function (c) {
      const l = etat.lot.find(function (x) { return x.index === c.index; });
      if (!l) return;
      l.qty -= 1;
      if (l.qty <= 0) etat.lot = etat.lot.filter(function (x) { return x !== l; });
      rendreLot(null);
    },
    ligne: function (c) { return etat.lot.find(function (l) { return l.index === c.index; }); },
    valider: validerLot
  };
  KB.lecteur.brancher(rappels);

  rendreLot(null);
  rendrePeche();
  return {
    detruire: function () {
      document.body.classList.remove('sans-maree');
      if (KB.lecteur.rappels() === rappels) { KB.lecteur.fermer(); KB.lecteur.brancher(null); }
    }
  };
}
