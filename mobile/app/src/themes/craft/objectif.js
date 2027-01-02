/** Ce qu'un objectif change sur une carte : ruban, languette, tirages à trouver. */
import { esc, pct } from './outils.js';

/** L'objectif sur un mètre ruban, tiré jusqu'à son pourcentage ; rien si la série n'en a pas. */
export function rubanObjectif(avecPct) {
  if (!KB.objectifs.liste().length) return '';
  const a = KB.objectifs.actif();
  return '<button class="objectif" type="button" data-kb="objectifs" aria-haspopup="dialog" aria-label="Objectif : ' + esc(a.nom) + ', ' + pct(a.pct) + '. En changer">' +
    '<span class="objectif-ruban" style="--p:' + Math.floor(a.pct) + '%"><span class="but-long">' + esc(a.nom) + '</span><span class="but-court">' + esc(a.court) + '</span>' + (avecPct ? ' · ' + pct(a.pct) : '') + '<i class="metre"></i></span></button>';
}
/** « Tampon (Professor Program) » : la parenthèse ne tient pas sur une pochette. */
function tirageCourt(nom) { return nom.split(' (')[0]; }
/** La languette d'une carte qu'on a, mais pas dans tous les tirages que l'objectif demande. */
export function languette(c) {
  const m = KB.objectifs.manque(c);
  return m.length ? '<span class="languette" data-kb-manque="' + c.index + '">+ ' + (m.length > 1 ? m.length + ' tirages' : esc(tirageCourt(m[0]))) + '</span>' : '';
}
export function ditManque(c) {
  const m = KB.objectifs.manque(c);
  return m.length ? ', il manque : ' + esc(m.join(', ')) : '';
}
