/** Échanger, donner, vendre, déclarer perdue. */
import { esc, eur } from '../format.js';
import { requete } from '../requete.js';
import { objectifs } from '../objectifs.js';
import { el } from '../systeme.js';
import { toast } from '../messages.js';
import { ouvrirFeuille } from '../feuille.js';
import { carte } from '../lot.js';
import { sons } from '../sons.js';

/* Céder une carte : échange, don, vente, perte.
   Mêmes règles que le web (section 12) : confirmé avant écriture, annulable
   dans l'historique ; les exemplaires qui partent sont les plus récents. */
const MOUVEMENTS = [
  { cle: 'trade', nom: 'Échanger', verbe: 'Échanger', aide: 'Elle part, une autre arrive.' },
  { cle: 'gift', nom: 'Donner', verbe: 'Donner', aide: 'Elle part, sans contrepartie.' },
  { cle: 'sale', nom: 'Vendre', verbe: 'Vendre', aide: 'Elle part contre un prix (0,10 € par défaut).' },
  { cle: 'loss', nom: 'Perdue', verbe: 'Déclarer perdue', aide: 'Elle n’est plus dans vos cartes.' }
];
export const NOMS_MOUVEMENT = { trade: 'Échange', gift: 'Don', sale: 'Vente', loss: 'Perte' };

export function ceder(ref) {
  const c = carte(ref);
  if (!c) return;
  if (!c.qtyTotale) { toast('Vous n’avez pas encore cette carte : rien à céder.'); return; }
  const tenus = objectifs.tirages(c).filter(function (t) { return t.n; });
  const etat = { kind: 'trade', quantity: 1, part: '', recue: null, arrive: '', prix: '', person: '', place: '', note: '' };
  /** Combien peuvent partir : tous, ou ceux du tirage choisi. */
  function cedables() {
    const t = tenus.find(function (x) { return x.nom === etat.part; });
    return Math.min(99, t ? t.n : c.qtyTotale);
  }
  const corps = el('<div class="reglages"></div>');
  const tete = el('<section class="section"><div class="serie serie--fixe">' + (c.image ? '<img class="mini-carte" src="' + esc(c.image) + '" alt="">' : '') +
    '<span class="serie__texte"><span class="serie__nom">' + esc(c.name) + '</span><span class="serie__meta">n° ' + esc(c.number) +
    ' · ' + c.qtyTotale + ' exemplaire' + (c.qtyTotale > 1 ? 's' : '') + '</span></span></div></section>');
  corps.appendChild(tete);

  const sGenre = el('<section class="section"><h3>Ce que devient la carte</h3></section>');
  const genres = el('<div class="choix-liste" role="radiogroup" aria-label="Type de mouvement"></div>');
  MOUVEMENTS.forEach(function (m) {
    const l = el('<button type="button" class="choix-ligne" role="radio" aria-checked="false"><span class="choix-ligne__rond" aria-hidden="true"></span>' +
      '<span class="serie__texte"><span class="serie__nom">' + m.nom + '</span><span class="serie__meta">' + m.aide + '</span></span></button>');
    l.dataset.v = m.cle;
    l.addEventListener('click', function () { etat.kind = m.cle; dessiner(); });
    genres.appendChild(l);
  });
  sGenre.appendChild(genres);
  corps.appendChild(sGenre);

  const details = el('<section class="section"></section>');
  corps.appendChild(details);
  const recap = el('<section class="section recap" aria-live="polite"></section>');
  corps.appendChild(recap);

  // Les champs gardent ce qu'on a tapé d'un type à l'autre : seuls ceux du type changent.
  const champQte = el('<label class="champ"><span>Combien d’exemplaires</span><input type="number" inputmode="numeric" min="1" max="' + cedables() + '" value="1"></label>');
  champQte.querySelector('input').addEventListener('input', function (e) { etat.quantity = Math.max(1, Math.min(cedables(), Number(e.target.value) || 1)); majRecap(); });
  /** Un tirage à choisir, en puces ; `surChoix` reçoit son nom. */
  function choixTirage(titre, options, choisi, surChoix) {
    const b = el('<div class="champ"><span>' + titre + '</span><div class="puces" role="radiogroup" aria-label="' + titre + '"></div></div>');
    options.forEach(function (o) {
      const p = el('<button type="button" class="puce" role="radio" aria-checked="' + (o.nom === choisi) + '">' + esc(o.texte) + '</button>');
      p.addEventListener('click', function () { surChoix(o.nom); });
      b.lastElementChild.appendChild(p);
    });
    return b;
  }
  const champPrix = el('<label class="champ"><span>Prix de vente, par exemplaire (€)</span><input type="text" inputmode="decimal" placeholder="0,10" autocomplete="off"></label>');
  champPrix.querySelector('input').addEventListener('input', function (e) { etat.prix = e.target.value; majRecap(); });
  const recherche = el('<div class="catalogue"><label class="champ"><span>La carte reçue en échange</span><input type="search" inputmode="search" autocomplete="off" placeholder="Nom ou numéro"></label><div class="catalogue__liste" aria-live="polite"></div></div>');
  const libres = el('<div class="champs-libres">' +
    '<label class="champ"><span>Avec qui (facultatif)</span><input type="text" maxlength="120" autocomplete="off" data-cle="person"></label>' +
    '<label class="champ"><span>Où (facultatif)</span><input type="text" maxlength="120" autocomplete="off" data-cle="place"></label>' +
    '<label class="champ"><span>Commentaire (facultatif)</span><input type="text" maxlength="600" autocomplete="off" data-cle="note"></label></div>');
  [].forEach.call(libres.querySelectorAll('input'), function (i) { i.addEventListener('input', function () { etat[i.dataset.cle] = i.value; }); });

  let minuteur = null;
  const champRecherche = recherche.querySelector('input');
  const resultats = recherche.querySelector('.catalogue__liste');
  champRecherche.addEventListener('input', function () {
    clearTimeout(minuteur);
    minuteur = setTimeout(chercher, 280);
  });
  function chercher() {
    const q = champRecherche.value.trim();
    if (q.length < 2) { resultats.innerHTML = ''; return; }
    resultats.innerHTML = '<p class="discret">Recherche…</p>';
    requete('/series/cards/search?limit=10&q=' + encodeURIComponent(q)).then(function (r) {
      resultats.innerHTML = '';
      if (!r.data.length) { resultats.innerHTML = '<p class="discret">Aucune carte pour « ' + esc(q) + ' ».</p>'; return; }
      r.data.forEach(function (x) {
        if (String(x._id) === c.id) return;
        const choisie = etat.recue && etat.recue._id === String(x._id);
        const l = el('<button type="button" class="choix-ligne" role="radio" aria-checked="' + choisie + '"><span class="choix-ligne__rond" aria-hidden="true"></span>' +
          '<span class="serie__texte"><span class="serie__nom">' + esc(x.name) + '</span><span class="serie__meta">n° ' + esc(x.number) + ' · ' + esc(x.seriesName || x.setNumber || '') +
          (x.quantity ? ' · déjà ×' + x.quantity : '') + '</span></span></button>');
        l.addEventListener('click', function () {
          etat.recue = { _id: String(x._id), name: x.name, number: x.number, versions: x.versions || [] };
          etat.arrive = '';
          [].forEach.call(resultats.children, function (y) { y.setAttribute('aria-checked', String(y === l)); });
          dessiner();
        });
        resultats.appendChild(l);
      });
    }, function (err) { resultats.innerHTML = '<p class="discret">' + esc(err.message) + '</p>'; });
  }

  const bouton = el('<button type="button" class="bouton bouton--large bouton--plein"></button>');
  let confirmer = false;
  bouton.addEventListener('click', function () {
    if (etat.kind === 'trade' && !etat.recue) { toast('Choisissez la carte reçue en échange.', 'erreur'); champRecherche.focus(); return; }
    const prix = etat.prix.trim() ? Number(etat.prix.replace(',', '.')) : null;
    if (etat.kind === 'sale' && prix !== null && (!isFinite(prix) || prix < 0)) { toast('Prix de vente invalide.', 'erreur'); return; }
    // Premier toucher : relire ; le second écrit.
    if (!confirmer) { confirmer = true; majRecap(); recap.scrollIntoView({ block: 'nearest' }); return; }
    bouton.disabled = true;
    requete('/movements', {
      methode: 'POST',
      corps: {
        kind: etat.kind, outCardId: c.id, inCardId: etat.recue ? etat.recue._id : undefined, quantity: etat.quantity,
        outVersion: etat.part || undefined, inVersion: (etat.kind === 'trade' && etat.arrive) || undefined,
        priceEur: etat.kind === 'sale' ? prix : undefined,
        person: etat.person || undefined, place: etat.place || undefined, note: etat.note || undefined
      }
    }).then(function () {
      sons.jouer('lot');
      toast(NOMS_MOUVEMENT[etat.kind] + ' enregistré' + (etat.kind === 'sale' || etat.kind === 'loss' ? 'e' : '') + ' · annulable dans l’historique');
      setTimeout(function () { location.reload(); }, 700);
    }, function (err) { bouton.disabled = false; confirmer = false; majRecap(); toast(err.message, 'erreur'); });
  });

  function majRecap() {
    const m = MOUVEMENTS.find(function (x) { return x.cle === etat.kind; });
    const q = etat.quantity, ex = q + ' exemplaire' + (q > 1 ? 's' : '');
    let phrase = m.verbe + ' ' + ex + ' de « ' + c.name + ' »' + (etat.part ? ' en ' + etat.part : '');
    if (etat.kind === 'trade') phrase += etat.recue ? ' contre « ' + etat.recue.name + ' »' + (etat.arrive ? ' en ' + etat.arrive : '') + ' (n° ' + etat.recue.number + ')' : ' contre une carte à choisir';
    if (etat.kind === 'sale') {
      const p = etat.prix.trim() ? Number(etat.prix.replace(',', '.')) : 0.1;
      phrase += ' à ' + (isFinite(p) ? eur(p) : '—') + ' l’exemplaire';
    }
    const reste = c.qtyTotale - q;
    recap.innerHTML = '<p>' + esc(phrase) + '.</p><p class="discret">Il vous en restera ' + reste + '.' + (confirmer ? ' Touchez encore pour confirmer.' : '') + '</p>';
    bouton.textContent = confirmer ? 'Confirmer' : 'Vérifier';
    bouton.classList.toggle('bouton--confirmer', confirmer);
  }

  function dessiner() {
    confirmer = false;
    [].forEach.call(genres.children, function (o) { o.setAttribute('aria-checked', String(o.dataset.v === etat.kind)); });
    details.innerHTML = '';
    if (tenus.length > 1) {
      details.appendChild(choixTirage('Quel tirage part', [{ nom: '', texte: 'Un double d’abord' }].concat(tenus.map(function (t) { return { nom: t.nom, texte: t.nom + ' ×' + t.n }; })), etat.part, function (nom) {
        etat.part = nom;
        etat.quantity = 1;
        dessiner();
      }));
    }
    champQte.querySelector('input').max = cedables();
    champQte.querySelector('input').value = etat.quantity;
    if (cedables() > 1) details.appendChild(champQte);
    if (etat.kind === 'trade') {
      details.appendChild(recherche);
      const arrivees = etat.recue ? etat.recue.versions : [];
      if (arrivees.length > 1) {
        details.appendChild(choixTirage('Quel tirage arrive', arrivees.map(function (v) { return { nom: v, texte: v }; }), etat.arrive || arrivees[0], function (nom) { etat.arrive = nom; dessiner(); }));
      }
    }
    if (etat.kind === 'sale') details.appendChild(champPrix);
    details.appendChild(libres);
    majRecap();
  }
  corps.appendChild(el('<section class="section"></section>')).appendChild(bouton);
  dessiner();
  ouvrirFeuille('Céder cette carte', corps);
}

/** « , Reverse » : les tirages d'un côté du mouvement, s'ils ont été dits. */
export function tiragesDe(cote) {
  const noms = ((cote && cote.versions) || []).filter(function (v, i, tous) { return v && tous.indexOf(v) === i; });
  return noms.length ? ', ' + noms.join(', ') : '';
}
