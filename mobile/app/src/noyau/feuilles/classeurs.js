/** Un classeur dans une liste : sa ligne, son étoile (l'accueil), son cœur (les favoris). */
import { BINDER_THEMES } from '../couvertures.js';
import { esc, fmtNb } from '../format.js';
import { ICONE_COEUR, ICONE_ETOILE } from '../icones.js';
import { requete } from '../requete.js';
import { avancement } from '../niveaux.js';
import { bibliotheque, texteClasseurs } from '../bibliotheque.js';
import { el } from '../systeme.js';
import { toast } from '../messages.js';
import { fermerFeuille } from '../feuille.js';
import { mur } from '../espaces.js';
import { habiller } from './couvertures.js';
import { ouvrirSerie } from '../passer.js';

export function ligneSerie(s, courante) {
  const bt = BINDER_THEMES.find(function (x) { return x.key === s.theme; }) || BINDER_THEMES[0];
  const av = avancement(s, 1);
  const pct = av.total ? Math.floor(av.owned / av.total * 100) : 0;
  const l = el('<button type="button" class="serie' + (courante ? ' serie--courante' : '') + '" aria-current="' + (courante ? 'true' : 'false') + '">' +
    '<span class="serie__dos" style="background:linear-gradient(160deg,' + bt.from + ',' + bt.to + ');color:' + bt.ink + '">' + esc(s.code || '') + '</span>' +
    '<span class="serie__texte"><span class="serie__nom">' + esc(s.name) + '</span>' +
    '<span class="serie__meta">' + av.owned + ' / ' + av.total + ' · ' + pct + ' %' + (av.but ? ' · ' + esc(av.but.short) : '') + (s.alias ? ' · « ' + esc(s.alias) + ' »' : '') + '</span></span>' +
    (courante ? '<span class="pastille">Affichée</span>' : '') + '</button>');
  l.addEventListener('click', function () { fermerFeuille(true); ouvrirSerie(s.id, '#/accueil'); });
  return l;
}

export function blocClasseurs(K) {
  const b = el('<div class="classeurs"></div>');
  const texte = texteClasseurs(K);
  b.appendChild(el('<p class="discret">' + (texte ? esc(texte) + '. ' : '') +
    'Une série faite trois fois tient dans trois classeurs. Touchez-en un pour choisir sa couverture.</p>'));
  const liste = el('<div class="series"></div>');
  const tous = (K.mesClasseurs || []).filter(function (c) { return !c.demo; });
  tous.slice(0, LISTE_MAX).forEach(function (c) {
    const t = c.couverture;
    const l = el('<button type="button" class="serie">' +
      '<span class="serie__dos" style="background:' + c.fond + ';color:' + t.ink + '">' + esc(c.code || '') + '</span>' +
      '<span class="serie__texte"><span class="serie__nom">' + esc(c.titre) + '</span>' +
      '<span class="serie__meta">' + (c.runs > 1 ? 'Classeur ' + c.niveau + ' sur ' + c.runs + ' · ' : '') +
      (c.titre !== c.serieNom ? esc(c.serieNom) + ' · ' : '') + esc(t.label) + '</span></span>' +
      '<span class="pastille">Couverture</span></button>');
    l.addEventListener('click', function () { habiller(c.id, c.niveau || 1); });
    liste.appendChild(l);
  });
  if (tous.length > LISTE_MAX) liste.appendChild(boutonMur(tous.length));
  b.appendChild(liste);
  return b;
}

/** L'étoile : ce classeur s'ouvre à l'accueil, au lancement de l'application. */
export function boutonAccueil(s, n) {
  const b = el('<button type="button" class="choix-ligne etoile"><span class="etoile__ico" aria-hidden="true">' + ICONE_ETOILE + '</span>' +
    '<span class="serie__texte"><span class="serie__nom"></span><span class="serie__meta">Il s’ouvre à l’accueil chaque fois que vous lancez Kibôtos. Un seul par collection.</span></span></button>');
  function dire() {
    const oui = s.accueil === n;
    b.setAttribute('aria-pressed', String(oui));
    b.querySelector('.serie__nom').textContent = oui ? 'Classeur d’accueil' : 'En faire mon classeur d’accueil';
  }
  b.addEventListener('click', function () {
    const oui = s.accueil === n;
    b.disabled = true;
    requete('/series/' + s.id, { methode: 'PATCH', corps: { accueil: oui ? null : n } }).then(function () {
      const K = window.KIBOTOS;
      (K.series || []).forEach(function (x) { if (x !== s && !oui) x.accueil = null; });
      s.accueil = oui ? null : n;
      b.disabled = false;
      dire();
      toast(oui ? 'Plus de classeur d’accueil' : 'Classeur d’accueil choisi');
    }, function (err) { b.disabled = false; toast(err.message, 'erreur'); });
  });
  dire();
  return b;
}

/** Le cœur : ce classeur se range en tête de la bibliothèque, et sous le filtre « Favoris ». */
export function boutonFavori(s, n) {
  const b = el('<button type="button" class="choix-ligne etoile"><span class="etoile__ico" aria-hidden="true">' + ICONE_COEUR + '</span>' +
    '<span class="serie__texte"><span class="serie__nom">Classeur favori</span><span class="serie__meta">Il se range en tête de « Mes classeurs ».</span></span></button>');
  b.setAttribute('aria-pressed', String(s.favoris.indexOf(n) >= 0));
  b.addEventListener('click', function () { b.setAttribute('aria-pressed', String(bibliotheque.favori(s.id + ':' + n))); });
  return b;
}

/* Dans une feuille, une longue liste ne se lit pas : elle se cherche, ou se voit sur le mur. */
export const LISTE_COURTE = 8, LISTE_MAX = 30;
export function boutonMur(n) {
  const b = el('<button type="button" class="bouton bouton--large">Voir les ' + fmtNb.format(n) + ' classeurs</button>');
  b.addEventListener('click', function () { fermerFeuille(true); mur.ouvrir(); });
  return b;
}
