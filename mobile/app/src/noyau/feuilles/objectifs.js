/** La feuille des objectifs de la série. */
import { esc, fmtNb } from '../format.js';
import { tiragesManquants } from '../tirages.js';
import { objectifs, serieAffichee } from '../objectifs.js';
import { el } from '../systeme.js';
import { toast } from '../messages.js';
import { fermerFeuille, ouvrirFeuille } from '../feuille.js';

const LISTE_PAS = 40;

/** Choisir son objectif, et voir ce qui manque pour le finir (data-kb="objectifs"). */
export function feuilleObjectifs() {
  const K = window.KIBOTOS, s = serieAffichee();
  if (!s) return;
  if (!s.buts.length) { toast('Cette série n’a pas d’objectif : elle se suit en entier.'); return; }
  const corps = el('<div class="reglages"></div>');
  let montrees = LISTE_PAS;
  const sChoix = el('<section class="section"><div class="choix-liste" role="radiogroup" aria-label="Mon objectif"></div></section>');
  const sListe = el('<section class="section"></section>');
  corps.appendChild(sChoix);
  corps.appendChild(sListe);

  function dessiner() {
    const choix = sChoix.firstChild;
    choix.innerHTML = '';
    objectifs.liste().forEach(function (o) {
      const l = el('<button type="button" class="choix-ligne but" role="radio" aria-checked="' + o.actif + '"><span class="choix-ligne__rond" aria-hidden="true"></span>' +
        '<span class="serie__texte"><span class="but__tete"><span class="serie__nom">' + esc(o.nom) + '</span><b>' + Math.floor(o.pct) + ' %</b></span>' +
        '<span class="but__barre" aria-hidden="true"><i style="width:' + o.pct + '%"></i></span>' +
        '<span class="serie__meta">' + fmtNb.format(o.owned) + ' / ' + fmtNb.format(o.total) + (o.manque ? ' · ' + fmtNb.format(o.manque) + ' à trouver' : ' · complet') +
        (o.note ? '<br>' + esc(o.note) : '') + '</span></span></button>');
      l.addEventListener('click', function () { objectifs.choisir(o.cle); montrees = LISTE_PAS; dessiner(); });
      choix.appendChild(l);
    });
    const a = objectifs.actif();
    const manquantes = objectifs.cartes().filter(objectifs.aTrouver);
    sListe.innerHTML = '<h3>À trouver' + (K.niveau > 1 ? ' · classeur ' + K.niveau : '') + '</h3>';
    if (!manquantes.length) { sListe.appendChild(el('<p class="discret">Rien : « ' + esc(a.nom) + ' » est complet.</p>')); return; }
    const liste = el('<div class="series"></div>');
    manquantes.slice(0, montrees).forEach(function (c) {
      const t = tiragesManquants(c, a.cle);
      const l = el('<button type="button" class="serie manquante"><img class="mini-carte" src="' + esc(c.image) + '" alt="" loading="lazy" decoding="async">' +
        '<span class="serie__texte"><span class="serie__nom">' + esc(c.name) + '</span><span class="serie__meta">n° ' + esc(c.number) + ' · ' + esc(c.rarity) + '</span></span>' +
        (t.length ? '<span class="pastille pastille--creuse">' + esc(t.join(', ')) + '</span>' : '') + '</button>');
      l.addEventListener('click', function () { fermerFeuille(true); location.hash = '#/carte/' + c.index; });
      liste.appendChild(l);
    });
    sListe.appendChild(liste);
    if (manquantes.length > montrees) {
      const plus = el('<button type="button" class="bouton bouton--large">Voir plus (' + (manquantes.length - montrees) + ')</button>');
      plus.addEventListener('click', function () { montrees += LISTE_PAS * 3; dessiner(); });
      sListe.appendChild(plus);
    }
  }
  dessiner();
  ouvrirFeuille('Mon objectif', corps);
}
