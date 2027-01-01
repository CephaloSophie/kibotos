/** Les Réglages. */
import { RACINE, THEMES, THEME_PAR_DEFAUT, VERSION, natif, serveur, themeCourant } from '../config.js';
import { esc, fmtNb } from '../format.js';
import { requete } from '../requete.js';
import { deconnecter, utilisateur } from '../compte.js';
import { chargerPartie } from '../parties.js';
import { el } from '../systeme.js';
import { toast } from '../messages.js';
import { fermerFeuille, ouvrirFeuille } from '../feuille.js';
import { boutique, boutiqueOuverte, economie } from '../economie.js';
import { lecteur } from '../lecteur.js';
import { blocClasseurs, ligneSerie } from './classeurs.js';
import { historique } from './historique.js';
import { blocCatalogue, blocCollections } from './catalogue.js';
import { blocSons } from './sons.js';
import { changerTheme } from '../passer.js';

export function blocThemes(actif) {
  const b = el('<div class="themes" role="list"></div>');
  THEMES.forEach(function (t) {
    const tuile = el('<button type="button" class="theme" role="listitem" aria-pressed="' + (t.id === actif) + '" style="--fond:' + t.fond + ';--encre:' + t.encre + ';--accent:' + t.accent + '">' +
      '<img src="' + RACINE + 'themes/' + t.id + '/favicon.svg" alt="" width="40" height="40">' +
      '<span class="theme__nom">' + esc(t.nom) + '</span><span class="theme__matiere">' + esc(t.matiere) + '</span>' +
      (t.id === actif ? '<span class="theme__actif">Actif</span>' : '') + '</button>');
    tuile.addEventListener('click', function () { if (t.id !== actif) changerTheme(t.id); else fermerFeuille(); });
    b.appendChild(tuile);
  });
  return b;
}

export function reglages(section) {
  const themeActif = themeCourant() || THEME_PAR_DEFAUT;
  const K = window.KIBOTOS;
  const corps = el('<div class="reglages"></div>');

  if (boutiqueOuverte()) {
    const sEco = el('<section class="section" id="kb-boutique"><h3>Diamants et boutique</h3><p class="discret">' + fmtNb.format(economie.diamonds) + (economie.diamonds > 1 ? ' diamants' : ' diamant') +
      (economie.vip.active ? ' · VIP' : '') + '. Classeurs, jours VIP et scans.</p><button type="button" class="bouton bouton--large">Ouvrir la boutique</button></section>');
    sEco.querySelector('button').addEventListener('click', boutique);
    corps.appendChild(sEco);
  }

  const sThemes = el('<section class="section" id="kb-themes"><h3>Thème</h3><p class="discret">Sept façons de tenir la même collection. Le changement est immédiat ; vos cartes ne bougent pas.</p></section>');
  sThemes.appendChild(blocThemes(themeActif));
  corps.appendChild(sThemes);

  const sSons = el('<section class="section" id="kb-sons"><h3>Sons et vibrations</h3><p class="discret">Chaque thème a ses sons. 0 % : silence.</p></section>');
  sSons.appendChild(blocSons());
  corps.appendChild(sSons);

  const sPose = el('<section class="section"><h3>Quand je tourne le téléphone</h3><p class="discret">Devant un classeur : couché, deux pages ; debout, une page. L’icône du classeur passe de l’un à l’autre à tout moment.</p><div class="puces" role="radiogroup" aria-label="Quand je tourne le téléphone"></div></section>');
  [['auto', 'Suivre le téléphone'], ['couche', 'Toujours deux pages'], ['debout', 'Toujours une page']].forEach(function (o) {
    const p = el('<button type="button" class="puce" role="radio">' + o[1] + '</button>');
    p.addEventListener('click', function () { window.KB.pose.preferer(o[0]); majPose(); });
    sPose.lastChild.appendChild(p);
    p.dataset.v = o[0];
  });
  function majPose() { [].forEach.call(sPose.lastChild.children, function (p) { p.setAttribute('aria-checked', String(p.dataset.v === window.KB.pose.preference())); }); }
  if (window.KB.pose) { majPose(); corps.appendChild(sPose); }

  if (lecteur.natif()) {
    const sLecteur = el('<section class="section" id="kb-lecteur"><h3>Lecteur de cartes</h3></section>');
    corps.appendChild(sLecteur);
    chargerPartie('accord', '').then(function () { sLecteur.appendChild(window.KBAccord.bloc()); }, function () { sLecteur.remove(); });
  }

  const sSeries = el('<section class="section" id="kb-series"><h3>Série affichée</h3></section>');
  if (K && K.series && K.series.length) {
    const listeSeries = el('<div class="series"></div>');
    K.series.forEach(function (s) { listeSeries.appendChild(ligneSerie(s, s.id === K.currentSeriesId)); });
    sSeries.appendChild(listeSeries);
  }
  const deplier = el('<details class="deplier"' + (section === 'catalogue' ? ' open' : '') + '><summary>Suivre d’autres séries</summary></details>');
  let catalogueCharge = false;
  function chargerCatalogue() {
    if (catalogueCharge) return;
    catalogueCharge = true;
    deplier.appendChild(blocCatalogue(function () { deplier.dataset.change = '1'; }));
  }
  deplier.addEventListener('toggle', function () { if (deplier.open) chargerCatalogue(); });
  if (section === 'catalogue') chargerCatalogue();
  sSeries.appendChild(deplier);
  corps.appendChild(sSeries);

  if (K && K.mesClasseurs && K.mesClasseurs.length) {
    const sClasseurs = el('<section class="section" id="kb-classeurs"><h3>Couvertures des classeurs</h3></section>');
    sClasseurs.appendChild(blocClasseurs(K));
    corps.appendChild(sClasseurs);
  }

  const sColl = el('<section class="section" id="kb-collections"><h3>Collection</h3><p class="discret">Chargement…</p></section>');
  corps.appendChild(sColl);
  requete('/categories').then(function (r) {
    sColl.querySelector('.discret').remove();
    sColl.appendChild(blocCollections(r.data));
  }, function (e) { sColl.querySelector('.discret').textContent = e.message; });

  const sHisto = el('<section class="section" id="kb-historique"><h3>Historique</h3><p class="discret">Vos lots d’ajout, vos échanges, dons, ventes et pertes : chacun s’annule.</p>' +
    '<button type="button" class="bouton bouton--large">Ouvrir l’historique</button></section>');
  sHisto.querySelector('button').addEventListener('click', function () { historique(); });
  corps.appendChild(sHisto);

  const sCompte = el('<section class="section"><h3>Compte</h3>' +
    '<div class="compte"><span class="avatar" aria-hidden="true">' + esc((utilisateur.displayName || utilisateur.username).slice(0, 1).toUpperCase()) + '</span>' +
    '<span class="serie__texte"><span class="serie__nom">' + esc(utilisateur.displayName) + '</span><span class="serie__meta">@' + esc(utilisateur.username) + '</span></span></div>' +
    '<button type="button" class="bouton bouton--large">Se déconnecter</button>' +
    '<button type="button" class="bouton bouton--large bouton--effacer">Supprimer mon compte</button></section>');
  sCompte.querySelector('button').addEventListener('click', deconnecter);
  sCompte.querySelector('.bouton--effacer').addEventListener('click', function () {
    chargerPartie('compte', 'Cette page n’a pas pu se charger').then(function () { window.KBCompte.supprimer(utilisateur); }, function (e) { toast(e.message, 'erreur'); });
  });
  corps.appendChild(sCompte);

  const sApropos = el('<section class="section"><h3>À propos</h3>' +
    '<p class="discret">Kibôtos mobile ' + VERSION + (natif ? ' · serveur ' + esc(serveur()) : '') + '</p>' +
    '<p class="discret kb-version-serveur" hidden></p>' +
    '<p class="discret">L’inventaire, l’import et les sauvegardes sont dans la version complète, sur ordinateur.</p>' +
    '<button type="button" class="bouton bouton--large bouton--licences">Licences des logiciels et des polices</button></section>');
  corps.appendChild(sApropos);
  sApropos.querySelector('.bouton--licences').addEventListener('click', function () {
    chargerPartie('licences', 'Les licences n’ont pas pu se charger').then(function () { return window.KBLicences.ouvrir(); }).catch(function (e) { toast(e.message, 'erreur'); });
  });
  // Une application plus récente que son serveur (ou l'inverse) se voit ici.
  requete('/health').then(function (r) {
    if (!r || !r.version) return;
    const p = sApropos.querySelector('.kb-version-serveur');
    p.textContent = 'Serveur Kibôtos ' + r.version + (r.version === VERSION ? '' : ' — différente de l’application');
    p.hidden = false;
  }, function () {});

  // Une série suivie ou retirée change l'étagère : on la recharge à la fermeture.
  ouvrirFeuille('Réglages', corps, { aLaFermeture: function () { if (deplier.dataset.change) location.reload(); } });
  // Venu de « Catalogue des séries » : la liste est sous les thèmes, on y descend.
  if (section === 'catalogue') requestAnimationFrame(function () { deplier.scrollIntoView({ block: 'start' }); });
  if (section && section !== 'catalogue') {
    const cible = corps.querySelector('#kb-' + section);
    if (cible) setTimeout(function () { cible.scrollIntoView({ block: 'start' }); }, 50);
  }
}
