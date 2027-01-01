/** Les niches d'une page, son folio et son sceau. */
import { BUT, cartesDePage, etat, nbPages, statutPage } from '../donnees.js';
import { $, ent, esc, ic, mod, n3, pluriel, reduit, src } from '../outils.js';
import { sceauHTML } from '../sceau.js';
import { poussiere } from '../grains.js';

/** Une carte qu'on a, mais pas dans tous les tirages que l'objectif demande : une empreinte en creux, au coin. */
export function marqueManque(c) {
  const m = BUT.manque(c);
  return m.length ? '<span class="empreinte" data-kb-manque="' + c.index + '" title="À trouver : ' + esc(m.join(', ')) + '">' + ic('empreinte') + '</span>' : '';
}
export function ditManque(c) { const m = BUT.manque(c); return m.length ? ', à trouver en ' + esc(m.join(', ')) : ''; }
export function htmlNiches(p) {
  let h = '';
  const cs = KB.classeur.pochettes(p);
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    if (!c) { h += '<span class="niche niche-muree" aria-hidden="true"' + KB.classeur.poche(p, i) + '><span class="creux"></span></span>'; continue; }
    if (c.qty > 0) {
      h += '<a class="niche" href="#/carte/' + c.index + '" data-i="' + c.index + '" aria-label="' + n3(c) + ', ' + esc(c.name) + (c.qty > 1 ? ', ' + c.qty + ' exemplaires' : '') + ditManque(c) + '">' +
        '<img src="' + src(c) + '" alt="" width="63" height="88" draggable="false">' + (c.qty > 1 ? '<span class="qte">×' + c.qty + '</span>' : '') + marqueManque(c) + KB.classeur.marque(c) + '</a>';
    } else {
      h += '<a class="niche niche-vide" href="#/carte/' + c.index + '" data-i="' + c.index + '"' + KB.classeur.poche(p, i) + ' aria-label="' + n3(c) + ', ' + esc(c.name) + ', manquante">' +
        '<span class="creux"><span class="grave">' + n3(c) + '</span><span class="creux-nom">' + esc(c.name) + '</span></span>' + KB.classeur.marque(c) + '</a>';
    }
  }
  return h;
}
export function majFolio() {
  const p = etat.page, pages = nbPages(), f = $('#folio');
  if (!f) return;
  f.innerHTML = KB.classeur.repere(p);
  const plage = KB.classeur.plage(p);
  $('#plage').textContent = plage ? 'cartes ' + plage.de + ' à ' + plage.a : 'page vide';
  $('#points').innerHTML = Array.from({ length: pages }, function (_, i) {
    const s = statutPage(i + 1).statut;
    return '<li class="' + (s === 'complete' ? 'c' : s === 'partielle' ? 'p' : '') + (i + 1 === p ? ' ici' : '') + '"></li>';
  }).join('');
  const bp = $('#btn-prec'), bs = $('#btn-suiv');
  bp.disabled = p <= 1; bs.disabled = p >= pages;
  bp.innerHTML = ic('prec') + '<span><b>' + (p > 1 ? p - 1 : '·') + '</b><small>' + (p > 1 ? 'préc.' : 'début') + '</small></span>';
  bs.innerHTML = '<span><b>' + (p < pages ? p + 1 : '·') + '</b><small>' + (p < pages ? 'suiv.' : 'fin') + '</small></span>' + ic('suiv');
  majSocle();
  bp.setAttribute('aria-label', 'Page précédente' + (p > 1 ? ' : ' + (p - 1) : ''));
  bs.setAttribute('aria-label', 'Page suivante' + (p < pages ? ' : ' + (p + 1) : ''));
}
function majSocle() {
  const el = $('#socle'), s = statutPage(etat.page), cs = cartesDePage(etat.page);
  if (!el) return;
  // Un tirage qui manque se lit déjà sur sa pochette : le socle ne nomme que les cartes qu'on n'a pas.
  const manque = cs.filter(function (c) { return !c.qty; }), reste = cs.filter(BUT.aTrouver).length;
  const bilanPage = !cs.length ? 'rien n’y est rangé' : !reste ? 'page complète' : BUT.actif().cle ? ent.format(reste) + ' à trouver' : pluriel(reste, 'manquante', 'manquantes');
  el.innerHTML = '<p class="socle-compte"><b>' + s.owned + '<i>/</i>' + s.slots + '</b><span>pochettes garnies<br><em>' + bilanPage + '</em></span></p>' +
    (manque.length ? '<div class="socle-manques">' + manque.slice(0, 6).map(function (c) {
      return '<a class="grain-manque" href="#/carte/' + c.index + '" aria-label="Manquante : ' + n3(c) + ', ' + esc(c.name) + '">' + n3(c) + '</a>';
    }).join('') + (manque.length > 6 ? '<span class="grain-plus">+' + (manque.length - 6) + '</span>' : '') + '</div>'
      : '<p class="socle-plein">' + (reste ? 'restent des tirages' : !cs.length ? '' : etat.marquer ? 'le sceau est frappé' : 'tout est garni') + '</p>');
}
export function majSceau(anime) {
  const t = $('#tablette'), place = $('#sceau-place');
  if (!t || !place) return;
  const complete = statutPage(etat.page).statut === 'complete';
  const on = etat.marquer && complete;
  t.classList.toggle('complete', on);
  if (!on) { place.innerHTML = ''; return; }
  place.innerHTML = '<span class="vh">Page complète</span>' + sceauHTML('sceau' + (anime && !reduit.matches ? ' frappe' : ''));
  if (anime && !reduit.matches) {
    setTimeout(function () {
      const r = place.getBoundingClientRect();
      poussiere(r.left + r.width / 2, r.top + r.height / 2, 46);
    }, 260);
  }
}
export function prochaineManquante() {
  for (let k = 1, pages = nbPages(); k <= pages; k++) {
    const p = mod(etat.page - 1 + k, pages) + 1;
    const m = cartesDePage(p).filter(BUT.aTrouver)[0];
    if (m) return { page: p, carte: m };
  }
  return null;
}

// « Manquantes » devient « À trouver » dès qu'on poursuit un objectif : une carte qu'on a peut l'être encore en reverse.
export function voirNom(v) {
  if (v === 'manquantes' && BUT.actif().cle) return 'À trouver';
  return { toutes: 'Toutes', possedees: 'Possédées', manquantes: 'Manquantes', double: 'En double' }[v];
}
