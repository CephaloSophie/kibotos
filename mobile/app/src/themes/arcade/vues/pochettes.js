/** Les pochettes d'une page, et ce qu'en dit l'en-tête. */
import { $, cogner, esc, nums, pad, src } from '../outils.js';
import { direManque, legendeTirage, marqueTirage } from '../objectif.js';
import { ic } from '../sprites.js';
import { OBJ, pageCards, pageInfo, pages, state } from '../donnees.js';
import { layer } from '../pieces.js';
import { toast } from '../toast.js';
import { paintMap } from './carteDesPages.js';

function pocketsHTML(n) {
  const cs = KB.classeur.pochettes(n);
  let out = '';
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    if (!c) { out += '<span class="pk void" aria-hidden="true"' + KB.classeur.poche(n, i) + '></span>'; continue; }
    if (c.qty > 0) {
      out += '<a class="pk own" href="#/carte/' + c.index + '" aria-label="' + esc(c.name) + ', n° ' + c.index + (c.qty > 1 ? ', ' + c.qty + ' exemplaires' : '') + esc(direManque(c)) + '">' +
        '<img src="' + src(c) + '" alt="" width="63" height="88">' + marqueTirage(c) +
        (c.qty > 1 ? '<span class="qty">×' + c.qty + '</span>' : '') + KB.classeur.marque(c) + '</a>';
    } else {
      out += '<a class="pk miss" href="#/carte/' + c.index + '"' + KB.classeur.poche(n, i) + ' aria-label="Pochette vide : n° ' + c.index + ', ' + esc(c.name) + ' (manquante)">' +
        ic('question', 'pk-q') + '<span class="pk-no">' + pad(c.index) + '</span>' + KB.classeur.marque(c) + '</a>';
    }
  }
  return out;
}

export function paintBinder(n, celebrate) {
  const info = pageInfo(n), total = pages();
  const clear = state.mark && info.status === 'complete';
  const pk = $('#pockets');
  pk.innerHTML = pocketsHTML(n);
  pk.classList.toggle('clear', clear);
  const old = $('.plaque', $('#bStage'));
  if (old) old.remove();
  if (clear) {
    pk.insertAdjacentHTML('beforeend', '<p class="plaque' + (celebrate ? ' play' : '') + '">' + ic('etoile', 'pl-st') + '<span>Page complète</span>' + ic('etoile', 'pl-st') + '</p>');
  }
  $('#stageNo').innerHTML = 'Page ' + pad(n, 2);
  $('#pgLbl').innerHTML = nums(KB.classeur.etiquette(n) + ' sur ' + KB.classeur.tome(total).page) + '<span class="pg-st">' + (info.owned + '/' + info.slots) + '</span>';
  let dots = '';
  for (let p = 1; p <= total; p++) {
    dots += '<i class="' + pageInfo(p).status + (p === n ? ' now' : '') + '"></i>';
  }
  $('#pgDots').innerHTML = dots;
  // La ligne garde sa place d'une page à l'autre : les repères ne sautent pas quand on feuillette.
  const legende = legendeTirage(pageCards(n)), leg = $('#pgLegende');
  leg.innerHTML = legende || legendeTirage(OBJ.cartes());
  leg.classList.toggle('muette', !legende);
  if (layer.querySelector('.sheet')) paintMap();
}

export function bump(delta) {
  cogner($('#pockets'), delta);
  toast(delta > 0 ? 'Dernière page du classeur' : 'Première page du classeur');
}
