/** Les cartes prises, en bas de l'écran. */
import { BULLE_MS, KB } from './reglages.js';
import { etat, signaler } from './etat.js';
import { montrerConfirmation } from './grande.js';

/** La bulle : « +1 Giratina », en vert ; une nouvelle remplace l'ancienne. */
export function bulle(nombre, texte, neutre) {
  const e = etat;
  const ancienne = e.ui.ombre.querySelector('.bulle');
  if (ancienne) ancienne.remove();
  clearTimeout(e.minuteurBulle);
  const b = document.createElement('div');
  b.className = 'bulle' + (neutre ? ' neutre' : '');
  b.setAttribute('role', 'status');
  b.innerHTML = '<b></b><span></span>';
  b.firstChild.textContent = nombre;
  b.lastChild.textContent = texte;
  e.ui.viseur.appendChild(b);
  e.minuteurBulle = setTimeout(function () {
    b.classList.add('sortante');
    setTimeout(function () { b.remove(); }, 320);
  }, BULLE_MS);
}

/** Le plateau : les cartes prises depuis l'ouverture du viseur, la plus récente à gauche. */
export function rendrePlateau(nouvelle) {
  const e = etat, boite = e.ui.vignettes;
  boite.textContent = '';
  if (!e.prises.length) {
    const vide = document.createElement('span');
    vide.className = 'vide';
    vide.textContent = 'Aucune carte prise';
    boite.appendChild(vide);
  }
  e.prises.forEach(function (p) {
    const v = document.createElement('button');
    v.type = 'button';
    v.className = 'vignette' + (nouvelle && p.carte === nouvelle ? ' nouvelle' : '');
    v.setAttribute('aria-label', p.carte.name + ' ' + p.carte.number + ', ' + p.n + ' prise' + (p.n > 1 ? 's' : '') + ' : revoir');
    v.innerHTML = '<img alt=""><i></i>';
    v.firstChild.src = p.carte.image || '';
    v.lastChild.textContent = '×' + p.n;
    v.addEventListener('click', function () { revoir(p.carte); });
    boite.appendChild(v);
  });
  boite.scrollLeft = 0;
  const total = e.prises.reduce(function (t, p) { return t + p.n; }, 0);
  e.ui.compte.innerHTML = '';
  const max = KB.booster.max();
  e.ui.compte.appendChild(document.createTextNode(total + (total > 1 ? ' prises' : ' prise')));
  const s = document.createElement('small');
  s.textContent = 'lot de ' + max + ' au plus';
  e.ui.compte.appendChild(s);
  e.ui.validerLot.disabled = !total;
}
export function prise(carte) { return etat.prises.find(function (p) { return p.carte === carte; }); }

/** Revoir une carte prise (plateau) : la garder, ou en retirer une. */
function revoir(carte) {
  const e = etat;
  if (!e || !e.ui.confirmation.hidden) return;
  const p = prise(carte);
  if (!p) return;
  e.attente = null;
  montrerConfirmation(carte, p.n, true);
}

export function retirerUne(carte) {
  const e = etat, r = KB.lecteur.rappels();
  if (r && r.retirer) r.retirer(carte);
  const p = prise(carte);
  if (p) {
    p.n--;
    if (p.n <= 0) e.prises = e.prises.filter(function (x) { return x !== p; });
  }
  bulle('−1', carte.name + ' retirée', true);
  rendrePlateau(null);
  signaler('annule', { carte: carte.id, numero: carte.number });
}
