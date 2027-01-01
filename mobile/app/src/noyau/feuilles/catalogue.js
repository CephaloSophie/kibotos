/** Le catalogue des séries et le choix des collections. */
import { esc } from '../format.js';
import { categorieActive, requete } from '../requete.js';
import { mettreAJourCompte, utilisateur } from '../compte.js';
import { el } from '../systeme.js';
import { toast } from '../messages.js';

export function blocCatalogue(onSuivie) {
  const b = el('<div class="catalogue"><label class="champ"><span>Chercher une série</span>' +
    '<input type="search" inputmode="search" autocomplete="off" placeholder="Nom, code ou numéro"></label><div class="catalogue__liste" aria-live="polite"></div></div>');
  const champ = b.querySelector('input');
  const liste = b.querySelector('.catalogue__liste');
  let minuteur = null;
  function charger() {
    liste.innerHTML = '<p class="discret">Chargement…</p>';
    const q = champ.value.trim();
    requete('/series?limit=30' + (q ? '&q=' + encodeURIComponent(q) : '')).then(function (r) {
      if (!r.data.length) { liste.innerHTML = '<p class="discret">Aucune série' + (q ? ' pour « ' + esc(q) + ' »' : ' dans cette collection') + '.</p>'; return; }
      liste.innerHTML = '';
      r.data.forEach(function (s) {
        const ligne = el('<div class="catalogue__ligne"><span class="serie__texte"><span class="serie__nom">' + esc(s.name) + '</span>' +
          '<span class="serie__meta">' + esc(s.code || s.setNumber) + ' · ' + (s.totalCards || 0) + ' cartes' + (s.custom ? ' · privée' : '') + '</span></span>' +
          '<button type="button" class="bouton bouton--petit' + (s.tracked ? '' : ' bouton--plein') + '">' + (s.tracked ? 'Suivie' : 'Suivre') + '</button></div>');
        const bouton = ligne.querySelector('button');
        bouton.setAttribute('aria-pressed', String(!!s.tracked));
        bouton.addEventListener('click', function () {
          bouton.disabled = true;
          requete('/series/' + s._id, { methode: 'PATCH', corps: { tracked: !s.tracked } }).then(function () {
            s.tracked = !s.tracked;
            bouton.textContent = s.tracked ? 'Suivie' : 'Suivre';
            bouton.classList.toggle('bouton--plein', !s.tracked);
            bouton.setAttribute('aria-pressed', String(s.tracked));
            bouton.disabled = false;
            toast(s.tracked ? '« ' + s.name + ' » rejoint vos séries' : '« ' + s.name + ' » n’est plus suivie');
            if (onSuivie) onSuivie(s);
          }, function (err) { bouton.disabled = false; toast(err.message, 'erreur'); });
        });
        liste.appendChild(ligne);
      });
    }, function (err) { liste.innerHTML = '<p class="discret">' + esc(err.message) + '</p>'; });
  }
  champ.addEventListener('input', function () { clearTimeout(minuteur); minuteur = setTimeout(charger, 280); });
  charger();
  return b;
}

export function blocCollections(categories) {
  const b = el('<div class="collections"></div>');
  const suivies = categories.filter(function (c) { return c.followed; });
  const autres = categories.filter(function (c) { return !c.followed; });
  const puces = el('<div class="puces" role="radiogroup" aria-label="Collection affichée"></div>');
  suivies.forEach(function (c) {
    const actif = String(c._id) === String(categorieActive);
    const p = el('<button type="button" class="puce" role="radio" aria-checked="' + actif + '">' + esc(c.icon ? c.icon + ' ' : '') + esc(c.name) +
      (c.publisher ? '<small class="puce__editeur">' + esc(c.publisher) + '</small>' : '') + '</button>');
    p.addEventListener('click', function () {
      if (actif) return;
      mettreAJourCompte({ activeCategoryId: String(c._id) }).then(function () { location.replace(location.pathname + '#/accueil'); location.reload(); }, function (e) { toast(e.message, 'erreur'); });
    });
    puces.appendChild(p);
  });
  b.appendChild(puces);
  if (autres.length) {
    const titre = el('<p class="sous-titre">Ajouter une collection</p>');
    b.appendChild(titre);
    autres.forEach(function (c) {
      const l = el('<div class="catalogue__ligne"><span class="serie__texte"><span class="serie__nom">' + esc(c.icon ? c.icon + ' ' : '') + esc(c.name) + '</span>' +
        '<span class="serie__meta">' + (c.publisher ? esc(c.publisher) + ' · ' : '') + (c.series ? c.series + ' série' + (c.series > 1 ? 's' : '') : 'bientôt des séries') + '</span></span><button type="button" class="bouton bouton--petit bouton--plein">Ajouter</button></div>');
      l.querySelector('button').addEventListener('click', function () {
        const ids = (utilisateur.categoryIds || []).map(String).concat(String(c._id));
        mettreAJourCompte({ categoryIds: ids, activeCategoryId: String(c._id) }).then(function () {
          location.replace(location.pathname + '#/accueil'); location.reload();
        }, function (e) { toast(e.message, 'erreur'); });
      });
      b.appendChild(l);
    });
  }
  return b;
}
