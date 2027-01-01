/** Les lots et les sorties, annulables. */
import { esc, eur, quand } from '../format.js';
import { requete } from '../requete.js';
import { el } from '../systeme.js';
import { toast } from '../messages.js';
import { ouvrirFeuille } from '../feuille.js';
import { NOMS_MOUVEMENT, tiragesDe } from './ceder.js';

export function historique(onglet) {
  const corps = el('<div class="reglages"></div>');
  const onglets = el('<div class="puces" role="tablist" aria-label="Historique"><button type="button" class="puce" role="tab" data-v="ajouts">Ajouts</button><button type="button" class="puce" role="tab" data-v="mouvements">Échanges et sorties</button></div>');
  const zone = el('<div class="historique" aria-live="polite"></div>');
  const tete = el('<section class="section"></section>');
  tete.appendChild(onglets);
  corps.appendChild(tete);
  corps.appendChild(zone);
  let actif = onglet === 'mouvements' ? 'mouvements' : 'ajouts';
  [].forEach.call(onglets.children, function (o) { o.addEventListener('click', function () { actif = o.dataset.v; charger(); }); });

  function annuler(bouton, url, question, fait) {
    if (bouton.dataset.sur !== '1') { bouton.dataset.sur = '1'; bouton.textContent = question; bouton.classList.add('bouton--confirmer'); return; }
    bouton.disabled = true;
    requete(url, { methode: 'DELETE' }).then(function () {
      toast(fait);
      setTimeout(function () { location.reload(); }, 700);
    }, function (err) { bouton.disabled = false; toast(err.message, 'erreur'); });
  }

  function charger() {
    [].forEach.call(onglets.children, function (o) { o.setAttribute('aria-selected', String(o.dataset.v === actif)); });
    zone.innerHTML = '<section class="section"><p class="discret">Chargement…</p></section>';
    if (actif === 'ajouts') {
      requete('/collection/batches?limit=30').then(function (r) {
        zone.innerHTML = '';
        const s = el('<section class="section"><p class="discret">Chaque lot validé, du plus récent au plus ancien. Annuler un lot retire ses exemplaires.</p><div class="series"></div></section>');
        const l = s.querySelector('.series');
        if (!r.data.length) l.appendChild(el('<p class="discret">Aucun lot pour l’instant.</p>'));
        r.data.forEach(function (b) {
          const noms = (b.lines || []).slice(0, 4).map(function (x) { return (x.card && x.card.name) || ''; }).filter(Boolean).join(', ');
          const t = b.totals || {};
          const ligne = el('<div class="serie serie--fixe serie--colonne"><span class="serie__texte"><span class="serie__nom">' + esc(quand(b.createdAt)) + '</span>' +
            '<span class="serie__meta">' + (t.lines || 0) + ' carte' + (t.lines > 1 ? 's' : '') + ' · ' + (t.copies || 0) + ' exemplaire' + (t.copies > 1 ? 's' : '') +
            (t.newCards ? ' · ' + t.newCards + ' nouvelle' + (t.newCards > 1 ? 's' : '') : '') + ' · ' + eur(t.valueEur) + '</span>' +
            (noms ? '<span class="serie__meta">' + esc(noms) + ((b.lines || []).length > 4 ? '…' : '') + '</span>' : '') + '</span>' +
            '<button type="button" class="bouton bouton--petit">Annuler le lot</button></div>');
          const bt = ligne.querySelector('button');
          bt.addEventListener('click', function () { annuler(bt, '/collection/batches/' + b._id, 'Retirer ses ' + (t.copies || 0) + ' exemplaires ?', 'Lot annulé'); });
          l.appendChild(ligne);
        });
        zone.appendChild(s);
      }, function (err) { zone.innerHTML = '<section class="section"><p class="discret">' + esc(err.message) + '</p></section>'; });
    } else {
      requete('/movements?limit=50').then(function (r) {
        zone.innerHTML = '';
        const tot = (r.totals || []).map(function (t) { return t.label + ' : ' + t.cartes + (t.kind === 'sale' ? ' (' + eur(t.encaisseEur) + ')' : ''); }).join(' · ');
        const s = el('<section class="section"><p class="discret">' + (tot ? esc(tot) : 'Échanges, dons, ventes et pertes.') + ' Annuler remet la collection comme avant.</p><div class="series"></div></section>');
        const l = s.querySelector('.series');
        if (!r.data.length) l.appendChild(el('<p class="discret">Aucun mouvement pour l’instant. Ouvrez une carte, puis « Céder ».</p>'));
        r.data.forEach(function (m) {
          const sortie = m.out && m.out.card ? m.out.card : {};
          const entree = m.in && m.in.card ? m.in.card : null;
          const texte = (NOMS_MOUVEMENT[m.kind] || m.kind) + ' · ' + (m.out ? m.out.quantity : 1) + ' × ' + (sortie.name || '') + ' (n° ' + (sortie.number || '') + tiragesDe(m.out) + ')' +
            (entree ? ' contre ' + entree.name + ' (n° ' + entree.number + tiragesDe(m.in) + ')' : '');
          const meta = [quand(m.at), m.person, m.place, m.kind === 'sale' && m.priceEur !== null ? eur(m.priceEur) + ' l’exemplaire' : null, m.note].filter(Boolean).join(' · ');
          const ligne = el('<div class="serie serie--fixe serie--colonne' + (m.cancelled ? ' serie--annulee' : '') + '"><span class="serie__texte"><span class="serie__nom">' + esc(texte) + '</span>' +
            '<span class="serie__meta">' + esc(meta) + (m.cancelled ? ' · annulé' : '') + '</span></span>' +
            (m.cancelled ? '' : '<button type="button" class="bouton bouton--petit">Annuler</button>') + '</div>');
          const bt = ligne.querySelector('button');
          if (bt) bt.addEventListener('click', function () { annuler(bt, '/movements/' + m._id, 'Remettre comme avant ?', 'Mouvement annulé'); });
          l.appendChild(ligne);
        });
        zone.appendChild(s);
      }, function (err) { zone.innerHTML = '<section class="section"><p class="discret">' + esc(err.message) + '</p></section>'; });
    }
  }
  charger();
  ouvrirFeuille('Historique', corps);
}
