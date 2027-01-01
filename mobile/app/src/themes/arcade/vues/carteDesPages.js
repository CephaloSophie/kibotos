/** La carte des pages : où en est chacune, et la prochaine à trouver. */
import { OBJ, nextMissing, pageInfo, pageStats, pages } from '../donnees.js';
import { $, pad } from '../outils.js';
import { ic } from '../sprites.js';
import { cur } from '../adresse.js';

export function paintMap() {
  const s = pageStats();
  const plur = function (n, one, many) { return '<b>' + n + '</b> ' + (n > 1 ? many : one); };
  $('#mapSum').innerHTML = plur(s.complete, 'complète', 'complètes') + ' · ' + plur(s.partial, 'incomplète', 'incomplètes') + ' · ' + plur(s.empty, 'vide', 'vides');
  let html = '';
  for (let p = 1; p <= pages(); p++) {
    const info = pageInfo(p);
    const gauge = KB.classeur.pochettes(p).map(function (c) { return !c ? '<i style="visibility:hidden"></i>' : '<i class="' + (!OBJ.aTrouver(c) ? 'on' : c.qty > 0 ? 'mi' : '') + '"></i>'; }).join('');
    const st = info.status === 'complete' ? ic('etoile', 'mp-star') : '<span class="mp-f">' + info.owned + '/' + info.slots + '</span>';
    const lbl = { complete: 'complète', partial: 'incomplète', empty: 'vide' }[info.status];
    html += '<button type="button" class="mp ' + info.status + (p === cur.page ? ' here' : '') + '" data-page="' + p + '" aria-label="Page ' + p + ' : ' + info.owned + ' sur ' + info.slots + ', ' + lbl + '"' + (p === cur.page ? ' aria-current="page"' : '') + '>' +
      '<span class="mp-top"><span class="mp-n">' + pad(p, 2) + '</span>' + st + '</span><span class="mp-g">' + gauge + '</span></button>';
  }
  $('#map').innerHTML = html;
  const nm = nextMissing(cur.page, 1);
  const b = $('#nextMiss');
  b.innerHTML = ic('question') + '<span>Aller à la prochaine manquante</span>' + (nm ? '<small>Page ' + nm + '</small>' : '');
  b.disabled = !nm;
}
