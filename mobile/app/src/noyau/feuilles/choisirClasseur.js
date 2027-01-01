/** Choisir le classeur affiché, et celui de l'accueil. */
import { el } from '../systeme.js';
import { LISTE_COURTE, LISTE_MAX, boutonMur } from './classeurs.js';
import { repondBiblio } from '../bibliotheque.js';
import { apercuCouverture } from './couvertures.js';
import { esc } from '../format.js';
import { ICONE_ETOILE } from '../icones.js';
import { fermerFeuille, ouvrirFeuille } from '../feuille.js';
import { ouvrirClasseur } from '../passer.js';
import { requete } from '../requete.js';
import { toast } from '../messages.js';
import { reglages } from './reglages.js';

/** `vers` : l'écran où montrer le classeur choisi (l'accueil si rien n'est dit). */
export function choisirClasseur(vers) {
  vers = vers || '#/accueil';
  const K = window.KIBOTOS;
  if (!K) return;
  const corps = el('<div class="reglages"></div>');
  const sListe = el('<section class="section"><p class="discret">Touchez un classeur pour l’afficher. L’étoile en fait votre classeur d’accueil, ouvert au lancement.</p></section>');
  const liste = el('<div class="series"></div>');
  const tous = (K.mesClasseurs || []).filter(function (c) { return !c.demo; }).sort(function (a, b) { return (b.courant - a.courant) || (b.favori - a.favori) || (b.ouvert - a.ouvert); });
  const champ = el('<label class="champ"><input type="search" autocomplete="off" enterkeyhint="search" placeholder="Nom ou code" aria-label="Chercher un classeur"></label>');
  champ.hidden = tous.length <= LISTE_COURTE;
  champ.addEventListener('input', dessiner);
  sListe.appendChild(champ);
  function dessiner() {
    const trouves = tous.filter(function (c) { return repondBiblio(c, champ.querySelector('input').value.trim()); });
    liste.innerHTML = '';
    trouves.slice(0, LISTE_MAX).forEach(function (c) {
      const s = (K.series || []).find(function (x) { return x.id === c.id; });
      const n = c.niveau || 1;
      const prefere = !!s && s.accueil === n;
      const ligne = el('<div class="serie serie--double' + (c.courant ? ' serie--courante' : '') + '">' +
        '<button type="button" class="serie__ouvrir">' + apercuCouverture(c) +
        '<span class="serie__texte"><span class="serie__nom">' + esc(c.titre) + (c.courant ? '<span class="pastille pastille--ligne">Affiché</span>' : '') + '</span>' +
        '<span class="serie__meta">' + (c.runs > 1 ? 'Classeur ' + n + ' sur ' + c.runs + ' · ' : '') + (c.titre !== c.serieNom ? esc(c.serieNom) + ' · ' : '') +
        c.owned + ' / ' + c.total + (c.objectif ? ' · ' + esc(c.objectif.court) : '') + '</span></span></button>' +
        '<button type="button" class="etoile-seule" aria-pressed="' + prefere + '" aria-label="' + (prefere ? 'Classeur d’accueil' : 'En faire le classeur d’accueil') + ' : ' + esc(c.titre) + '">' + ICONE_ETOILE + '</button></div>');
      ligne.querySelector('.serie__ouvrir').addEventListener('click', function () {
        fermerFeuille(true);
        if (c.courant) { location.hash = vers; return; }
        ouvrirClasseur(c.id, n, vers);
      });
      ligne.querySelector('.etoile-seule').addEventListener('click', function (e) {
        const bt = e.currentTarget;
        bt.disabled = true;
        requete('/series/' + c.id, { methode: 'PATCH', corps: { accueil: prefere ? null : n } }).then(function () {
          (K.series || []).forEach(function (x) { if (!prefere) x.accueil = null; });
          if (s) s.accueil = prefere ? null : n;
          toast(prefere ? 'Plus de classeur d’accueil' : '« ' + c.titre + ' » s’ouvrira à l’accueil');
          dessiner();
        }, function (err) { bt.disabled = false; toast(err.message, 'erreur'); });
      });
      liste.appendChild(ligne);
    });
    if (trouves.length > LISTE_MAX) liste.appendChild(boutonMur(trouves.length));
  }
  dessiner();
  sListe.appendChild(liste);
  corps.appendChild(sListe);
  const pied = el('<section class="section"><button type="button" class="bouton bouton--large">Suivre d’autres séries</button></section>');
  pied.querySelector('button').addEventListener('click', function () { reglages('catalogue'); });
  corps.appendChild(pied);
  ouvrirFeuille('Choisir le classeur', corps);
}
