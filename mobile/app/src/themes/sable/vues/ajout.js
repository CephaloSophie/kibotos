/** Poser des cartes au soleil : le lot. */
import { $, $$, K, aujourdhui, esc, ic, norm, pluriel, src } from '../outils.js';
import { SERIE, cartes, etat, parIndex } from '../donnees.js';
import { sceauHTML } from '../sceau.js';
import { poussiere } from '../grains.js';
import { annonce } from '../annonce.js';
import { couche, scene } from '../page.js';

export function ligneReg(dt, dd, serif) { return '<div><dt>' + dt + '</dt><span class="pointilles" aria-hidden="true"></span><dd' + (serif ? ' class="serif"' : '') + '>' + dd + '</dd></div>'; }

export function vueAjout() {
  const h = '<section class="vue vue-ajout">' +
    '<div class="ajout-tete"><span class="ajout-soleil" aria-hidden="true"></span><div>' +
    '<p class="heure-k">' + ic('soleil', 'k-soleil') + 'Le soleil</p><h1 class="titre">Ajouter des cartes</h1>' +
    '<p class="ajout-serie">dans ' + esc(SERIE.name) + ' · ' + esc(SERIE.code) + '</p></div>' +
    '<button type="button" class="rond" data-action="fermer-ajout" aria-label="Fermer la fenêtre d’ajout">' + ic('fermer') + '</button></div>' +
    '<div class="saisie" data-kb-champ><div class="saisie-ligne"><label class="champ">' + ic('loupe') + '<span class="vh">Numéro ou nom de la carte</span>' +
    '<input id="saisie" type="text" inputmode="text" autocomplete="off" enterkeyhint="done" placeholder="' + esc(K.exemple + ', ' + K.exempleIndex) + ' ou un nom" role="combobox" aria-expanded="false" aria-controls="suggestions" aria-autocomplete="list">' +
    '<button type="button" class="champ-vider" data-action="vider-saisie" aria-label="Effacer la saisie" hidden>' + ic('fermer') + '</button></label>' +
    '<button type="button" class="rond saisie-camera" data-kb="camera" aria-label="Lire une carte avec la caméra">' + ic('camera') + '</button></div>' +
    '<div class="suggestions" id="suggestions" role="listbox" hidden></div>' +
    '<p class="aide">Entrée ajoute la première suggestion. La dernière carte saisie remonte en tête.</p></div>' +
    '<div class="lot-tete"><h2>Le lot</h2><p id="lot-compte"></p></div><div class="lot-jauge" id="lot-jauge" aria-hidden="true"></div>' +
    '<div class="lot" id="lot" aria-live="polite"></div></section>';
  scene.innerHTML = h;
  couche.innerHTML = '<div class="barre-valider"><button type="button" class="pierre" data-action="lot-vider" id="lot-vider">Vider</button>' +
    '<button type="button" class="pierre pierre-soleil" data-action="lot-valider" id="lot-valider">' + ic('soleil') + 'Valider le lot</button></div>';
  const inp = $('#saisie');
  inp.addEventListener('input', majSuggestions);
  inp.addEventListener('keydown', function (e) {
    const items = $$('#suggestions .sugg'), i = items.findIndex(function (x) { return x.classList.contains('actif'); });
    if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); marquerSugg(items, Math.min(items.length - 1, i + 1)); }
    else if (e.key === 'ArrowUp' && items.length) { e.preventDefault(); marquerSugg(items, Math.max(0, i - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); const s = items[Math.max(0, i)]; if (s) ajouterAuLot(+s.dataset.i); }
    else if (e.key === 'Escape') { inp.value = ''; majSuggestions(); }
  });
  majLot();
  // La caméra dépose dans le même lot que la saisie.
  KB.lecteur.brancher({
    ajouter: function (c) { return ajouterAuLot(c.index) ? undefined : 'plein'; },
    retirer: function (c) {
      const l = etat.lot, j = l.findIndex(function (x) { return x.index === c.index; });
      if (j < 0) return;
      l[j].n--; if (!l[j].n) l.splice(j, 1);
      majLot();
    },
    ligne: function (c) { return etat.lot.find(function (x) { return x.index === c.index; }); },
    valider: validerLot
  });
}
function marquerSugg(items, i) { items.forEach(function (x, k) { x.classList.toggle('actif', k === i); x.setAttribute('aria-selected', String(k === i)); }); }
function chercher(txt) {
  const q = norm(txt).trim();
  if (!q) return [];
  const m = q.match(/^0*(\d+)\s*(?:\/\s*(\d*))?$/);
  if (m) {
    const n = +m[1], exact = parIndex.get(n);
    const autres = cartes.filter(function (c) { return c.index !== n && String(c.index).indexOf(m[1]) === 0; });
    return (exact ? [exact] : []).concat(autres).slice(0, 5);
  }
  const deb = [], dedans = [];
  cartes.forEach(function (c) { const nn = norm(c.name); if (nn.indexOf(q) === 0) deb.push(c); else if (nn.indexOf(q) > 0) dedans.push(c); });
  return deb.concat(dedans).slice(0, 5);
}
export function majSuggestions() {
  const inp = $('#saisie'), box = $('#suggestions'), l = chercher(inp.value);
  $('[data-action="vider-saisie"]').hidden = !inp.value;
  const aide = $('.aide');
  if (!inp.value.trim()) { box.hidden = true; inp.setAttribute('aria-expanded', 'false'); aide.style.visibility = ''; return; }
  box.hidden = false; inp.setAttribute('aria-expanded', 'true'); aide.style.visibility = 'hidden';
  box.innerHTML = l.length ? l.map(function (c, k) {
    return '<button type="button" class="sugg' + (k === 0 ? ' actif' : '') + '" role="option" aria-selected="' + (k === 0) + '" data-action="sugg" data-i="' + c.index + '">' +
      '<img src="' + src(c) + '" alt="" width="63" height="88"><span class="sugg-txt"><b>' + esc(c.name) + '</b><span>' + c.number + ' · ' + (c.qty ? 'déjà ×' + c.qty : 'manquante') + '</span></span>' +
      '<span class="sugg-plus" aria-hidden="true">' + ic('plus') + '</span></button>';
  }).join('') : '<p class="sugg" style="font-family:var(--f-serif);font-style:italic;font-size:18px;color:var(--encre-2)">Aucune carte sous ce nom.</p>';
}
export function ajouterAuLot(i) {
  const l = etat.lot, k = l.findIndex(function (x) { return x.index === i; });
  if (!KB.booster.accepte(l, 'n', k < 0)) { annonce(KB.booster.refus()); return false; }
  let ligne;
  if (k >= 0) { ligne = l.splice(k, 1)[0]; ligne.n++; } else ligne = { index: i, n: 1 };
  l.unshift(ligne);
  etat.lotValide = null;
  KB.effet('ajout');
  const inp = $('#saisie'); inp.value = ''; majSuggestions();
  if (!KB.lecteur.actif()) inp.focus({ preventScroll: true });
  majLot(true);
  return true;
}
export function validerLot() {
  if (!etat.lot.length) return;
  let tot = 0;
  const auj = aujourdhui();
  KB.ajouterLot(etat.lot.map(function (x) { return { index: x.index, qty: x.n, tirages: x.tirages }; }));
  etat.lot.forEach(function (x) { const c2 = parIndex.get(x.index); c2.qty += x.n; c2.lastAt = auj; if (!c2.firstAt) c2.firstAt = auj; tot += x.n; });
  etat.lot = []; etat.lotValide = tot; majLot();
  const rv = $('.valide svg'); if (rv) { rv.classList.add('sceau', 'frappe'); const rr = rv.getBoundingClientRect(); setTimeout(function () { poussiere(rr.left + rr.width / 2, rr.top + rr.height / 2, 50); }, 250); }
  annonce('Lot validé : ' + pluriel(tot, 'exemplaire ajouté', 'exemplaires ajoutés') + '.');
}
export function majLot(neuve) {
  const l = etat.lot, box = $('#lot');
  if (!box) return;
  const total = l.reduce(function (s, x) { return s + x.n; }, 0);
  const charge = KB.booster.charge(l, 'n'), max = KB.booster.max();
  const nj = Math.min(10, max), pj = charge ? Math.max(1, Math.round(charge / max * nj)) : 0;
  $('#lot-compte').textContent = charge + ' / ' + max + ' ' + KB.booster.unite(max) + ' · ' + pluriel(total, 'exemplaire', 'exemplaires');
  $('#lot-jauge').innerHTML = Array.from({ length: nj }, function (_, k) { return '<i class="' + (k < pj ? 'plein' : '') + '"></i>'; }).join('');
  $('#lot-valider').disabled = !l.length; $('#lot-vider').disabled = !l.length;
  if (!l.length) {
    box.innerHTML = etat.lotValide ? '<div class="valide">' + sceauHTML('') + '<p>Lot validé : ' + pluriel(etat.lotValide, 'exemplaire ajouté', 'exemplaires ajoutés') + '.</p></div>' :
      '<div class="vide-lot"><svg viewBox="0 0 168 92" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">' +
      '<circle cx="118" cy="40" r="15"/><path d="M118 14v-6M118 72v-6M92 40h-6M150 40h-6M100 22l-4-4M140 62l-4-4M100 58l-4 4M140 18l-4 4"/>' +
      '<path d="M4 78c22-14 44-14 66 0s44 14 66 0 22-8 28-6"/><path d="M20 88c18-8 36-8 54 0s36 8 54 0"/>' +
      '<circle cx="40" cy="44" r="3.2"/><path d="M40 47.5v13M33 52l7 4 7-4M40 60.5l-5 10M40 60.5l5 10"/></svg>' +
      '<p>Le lot est vide.<br>Tapez un numéro ou un nom.</p>' +
      '<div class="essais">' + [K.exemple, K.exempleIndex, K.exempleNom].filter(Boolean).map(function (x) { return '<button type="button" class="galet" data-action="essai" data-v="' + esc(x) + '">« ' + esc(x) + ' »</button>'; }).join('') + '</div></div>';
    return;
  }
  box.innerHTML = l.map(function (x, k) {
    const c = parIndex.get(x.index);
    return '<div class="ligne' + (k === 0 && neuve ? ' neuve' : '') + '"><img src="' + src(c) + '" alt="" width="63" height="88">' +
      '<div class="ligne-txt"><b>' + esc(c.name) + '</b><span>' + c.number + '</span>' + (k === 0 ? '<em class="tete-lot">dernière saisie</em>' : '') + KB.lot.puce(x) + '</div>' +
      '<div class="compteur"><button type="button" data-action="lot-moins" data-i="' + c.index + '" aria-label="Un de moins : ' + esc(c.name) + '">' + ic('moins') + '</button>' +
      '<output aria-label="Quantité">' + x.n + '</output>' +
      '<button type="button" data-action="lot-plus" data-i="' + c.index + '" aria-label="Un de plus : ' + esc(c.name) + '">' + ic('plus') + '</button></div></div>';
  }).join('');
}
