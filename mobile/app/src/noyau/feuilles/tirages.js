/** La feuille des tirages d'une carte. */
import { esc } from '../format.js';
import { requete } from '../requete.js';
import { relireTirages } from '../tirages.js';
import { objectifs, pageAffichee, redessiner } from '../objectifs.js';
import { el } from '../systeme.js';
import { toast } from '../messages.js';
import { ouvrirFeuille } from '../feuille.js';
import { carte } from '../lot.js';
import { sons } from '../sons.js';

/** Les tirages d'une carte : en ajouter un, ou dire que l'un des miens est une reverse (data-kb="tirages:<index>"). */
export function feuilleTirages(ref) {
  const c = carte(ref);
  if (!c || (c.versions || []).length < 2) return;
  const corps = el('<div class="reglages"></div>');
  function ecrire(chemin, methode, corpsEnvoye) {
    const avant = pageAffichee();
    return requete('/collection/cards/' + c.id + chemin, { methode: methode, corps: corpsEnvoye }).then(function (item) {
      const ajoutes = (item.quantity || 0) - (c.qtyTotale || 0);
      relireTirages(c, item);
      c.qtyTotale = item.quantity || 0;
      c.qty = Math.max(0, c.qtyTotale - ((window.KIBOTOS.niveau || 1) - 1));
      if (ajoutes > 0) sons.jouer('ajout');
      dessiner();
      redessiner('tirage', avant, Promise.resolve());
    }, function (err) { toast(err.message, 'erreur'); dessiner(); });
  }
  function dessiner() {
    const tirages = objectifs.tirages(c), premier = tirages[0];
    corps.innerHTML = '';
    corps.appendChild(el('<section class="section"><div class="serie serie--fixe"><img class="mini-carte" src="' + esc(c.image) + '" alt="">' +
      '<span class="serie__texte"><span class="serie__nom">' + esc(c.name) + '</span><span class="serie__meta">n° ' + esc(c.number) + ' · ' + (c.qtyTotale || 0) + ' exemplaire' + (c.qtyTotale > 1 ? 's' : '') + '</span></span></div></section>'));
    const s = el('<section class="section"><p class="discret">Un exemplaire dont vous ne dites rien compte comme « ' + esc(premier.nom) + ' ».</p></section>');
    tirages.forEach(function (t, i) {
      const l = el('<div class="tirage' + (t.n ? ' tirage--la' : '') + '"><div class="tirage__tete"><span class="serie__nom">' + esc(t.nom) + '</span><b>' + (t.n ? '×' + t.n : t.manque ? 'à trouver' : 'aucun') + '</b></div>' +
        '<div class="tirage__gestes"><button type="button" class="bouton bouton--petit bouton--plein" data-geste="plus">J’en ai un de plus</button>' +
        (i > 0 && premier.n ? '<button type="button" class="bouton bouton--petit" data-geste="est">C’est l’un de mes ' + premier.n + ' « ' + esc(premier.nom) + ' »</button>' : '') +
        (i > 0 && t.n ? '<button type="button" class="bouton bouton--petit" data-geste="non">Je me suis trompé</button>' : '') + '</div></div>');
      l.addEventListener('click', function (e) {
        const b = e.target.closest('[data-geste]');
        if (!b) return;
        [].forEach.call(corps.querySelectorAll('button'), function (x) { x.disabled = true; });
        const v = {};
        v[t.nom] = b.dataset.geste === 'est' ? t.n + 1 : t.n - 1;
        if (b.dataset.geste === 'plus') ecrire('/increment', 'POST', { delta: 1, version: t.nom });
        else ecrire('', 'PATCH', { versions: v });
      });
      s.appendChild(l);
    });
    corps.appendChild(s);
  }
  dessiner();
  ouvrirFeuille('Tirages', corps);
}
