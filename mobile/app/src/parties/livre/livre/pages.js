/** Une page du grand classeur : ses pochettes, l'intérieur de sa couverture, son envers. */
const KB = window.KB, C = KB.classeur, esc = KB.esc;

function retenue(c, filtre) {
  if (filtre === 'manquantes') return KB.objectifs.aTrouver(c);
  if (filtre === 'doubles') return enTrop(c) > 0;
  return true;
}
/** Ce qu'on peut céder, quel que soit le classeur qu'on regarde. */
export function enTrop(c) { return KB.objectifs.enTrop(c); }

/** `vue` : { filtre, tenue(pochette) } — ce qu'on met en avant, et la carte qu'on range. */
function htmlPoche(poche, vue) {
  const c = C.carteEn(poche), filtre = vue.filtre;
  let cls = 'po' + (vue.tenue(poche) ? ' po--tenue' : '');
  const attr = ' data-poche="' + poche + '"';
  if (!c) return '<button type="button" class="' + cls + ' po--rien"' + attr + ' aria-label="Pochette vide">' + C.htmlAuTravers(poche) + '</button>';
  const n = c.qty, trop = enTrop(c), m = KB.objectifs.manque(c), tirage = c.tirage ? '<i class="po__tirage">' + esc(c.tirage.split(' (')[0]) + '</i>' : '';
  cls += n > 0 ? ' po--la' : ' po--manque';
  if (!retenue(c, filtre)) cls += ' po--efface';
  const dit = esc(c.name) + ', n° ' + esc(c.number || c.index) + (c.tirage ? ', ' + esc(c.tirage) : '') + (n > 0 ? ', ' + n + (n > 1 ? ' exemplaires' : ' exemplaire') : ', manquante') + (m.length ? ', il manque : ' + esc(m.join(', ')) : '');
  const badge = filtre === 'doubles' && trop ? '<b class="po__n po__n--trop">+' + trop + '</b>' : n > 1 ? '<b class="po__n">×' + n + '</b>' : '';
  return '<button type="button" class="' + cls + '"' + attr + ' data-carte="' + c.index + '" aria-label="' + dit + '">' +
    (n > 0 ? '<img src="' + esc(c.image) + '" alt="" draggable="false" decoding="async">' : C.htmlAuTravers(poche) + '<span class="po__num">' + esc(String(c.number || c.index).split('/')[0]) + '</span><span class="po__nom">' + esc(c.name) + '</span>') +
    tirage + (m.length ? '<i class="po__reste" aria-hidden="true">+<span> ' + esc(m.length > 1 ? m.length : m[0].split(' (')[0]) + '</span></i>' : '') + badge + '</button>';
}

export function elPage(p, cote, vue) {
  const b = C.reglages(), taille = b.rows * b.cols, e = C.etat(p);
  let h = '';
  for (let i = 0; i < taille; i += 1) h += htmlPoche((p - 1) * taille + i, vue);
  return KB.el('<section class="page page--' + cote + (e.statut === 'complete' ? ' page--complete' : '') + '" data-page="' + p + '" aria-label="' + esc(C.etiquette(p)) + ' : ' + e.garnies + ' cartes sur ' + e.cartes.length + '">' +
    '<div class="page__poches">' + h + '</div><span class="page__pied"><i>' + C.tome(p).page + '</i></span></section>');
}
/** L'intérieur de la couverture, face à la première page, ou le dos après la dernière. */
export function elCarton(v, cote) {
  const s = window.KIBOTOS.series[0], t = v.tome, e = KB.objectifs.actif(), place = C.reglages().place;
  return KB.el('<section class="page page--carton page--' + cote + '" aria-hidden="true">' + (cote === 'g'
    ? '<p class="carton__code">' + esc(s.code || '') + '</p><h2>' + esc(titre()) + '</h2><p>' + (C.tomes() > 1 ? 'Tome ' + t.tome + ' sur ' + C.tomes() + '<br>' : '') +
      e.owned + ' sur ' + e.total + (e.cle ? '<br>' + esc(e.nom) : '') + '</p>' + (place ? '<p class="carton__lieu">' + esc(place) + '</p>' : '')
    : '') + '</section>');
}
export function titre() {
  const K = window.KIBOTOS, m = K.mesClasseurs.find(function (c) { return c.id === K.series[0].id && c.niveau === (K.niveau || 1); });
  return m ? m.titre : K.series[0].name;
}
/** Le verso d'une page seule : son envers, sans carte. */
export function elEnvers() { return KB.el('<section class="page page--envers" aria-hidden="true"></section>'); }
