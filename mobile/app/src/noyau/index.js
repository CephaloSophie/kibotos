/** Le noyau partagé par les sept thèmes : ce que window.KB leur offre (mobile/README.md). */
import { CLE, RACINE, THEMES, VERSION, ecrire, natif, normaliserServeur, script, serveur, themeCourant, themeInfo, urlTheme } from './config.js';
import './couvertures.js';
import { esc, eur, fmtNb } from './format.js';
import './icones.js';
import { requete } from './requete.js';
import { connecter, deconnecter, inscrire, mettreAJourCompte, moi, oublierSession, utilisateur } from './compte.js';
import { chargerPartie } from './parties.js';
import { urlImage } from './serie.js';
import { BOOSTER_MAX, binderAuNiveau, couvertureParCle } from './niveaux.js';
import './etageres.js';
import { bibliotheque, texteClasseurs } from './bibliotheque.js';
import { rayon } from './rayon.js';
import './tirages.js';
import { objectifs, surObjectif } from './objectifs.js';
import './totaux.js';
import { couche, el } from './systeme.js';
import './voile.js';
import { toast } from './messages.js';
import { fermerFeuille, feuilleOuverte, ouvrirFeuille } from './feuille.js';
import './chargement.js';
import { lotTirages } from './lot.js';
import { KB_ACTIONS } from './ecritures.js';
import { boutique, economie, nouvelleOperation, retenirEconomie } from './economie.js';
import { aller, indisponible } from './navigation.js';
import { carnet, classeursRegles, livre, mur } from './espaces.js';
import { barres, tournerSysteme } from './barres.js';
import { caler } from './caler.js';
import { repartition } from './repartition.js';
import { sons } from './sons.js';
import { retourFiche } from './parcours.js';
import './balayage.js';
import { lecteur } from './lecteur.js';
import { apercuCouverture, habiller, reglagesClasseur, teintes } from './feuilles/couvertures.js';
import { boutonAccueil, boutonFavori } from './feuilles/classeurs.js';
import './feuilles/objectifs.js';
import './feuilles/tirages.js';
import { ceder } from './feuilles/ceder.js';
import { historique } from './feuilles/historique.js';
import './feuilles/catalogue.js';
import './feuilles/sons.js';
import { blocThemes, reglages } from './feuilles/reglages.js';
import { demarrerTheme } from './demarrer.js';
import './clics.js';
import { allerSerie, changerTheme, marquerPerime, ouvrirClasseur, ouvrirSerie, rattraper } from './passer.js';
import { choisirClasseur } from './feuilles/choisirClasseur.js';

window.KB = {
  version: VERSION,
  natif: natif,
  themes: THEMES,
  themeCourant: themeCourant,
  themeInfo: themeInfo,
  urlTheme: urlTheme,
  serveur: serveur,
  normaliserServeur: normaliserServeur,
  definirServeur: function (url) { ecrire(CLE.serveur, url); },
  requete: requete,
  urlImage: urlImage,
  /** Charge `kb/<nom>.js` une fois. */
  partie: chargerPartie,
  /** À qui sont les données gardées sur ce téléphone ; null tant que le compte n'est pas connu. */
  compte: function () { return utilisateur ? serveur() + '|' + utilisateur._id : null; },
  connecter: connecter,
  inscrire: inscrire,
  moi: moi,
  deconnecter: deconnecter,
  oublierSession: oublierSession,
  mettreAJourCompte: mettreAJourCompte,
  changerTheme: changerTheme,
  demarrerTheme: demarrerTheme,
  ouvrirSerie: ouvrirSerie,
  ouvrirClasseur: ouvrirClasseur,
  allerSerie: allerSerie,
  aRattraper: marquerPerime,
  rattraper: rattraper,
  couverture: couvertureParCle,
  /** D'où vient la fiche affichée : { hash, nom, libelle, vers }. Le lien porte data-kb="retour". */
  retourFiche: retourFiche,
  /** Ouvre l'éditeur de couverture du classeur n d'une série suivie. */
  habiller: habiller,
  /** Le classeur affiché comme le vrai : pochettes, feuilles, couleur, tirages (data-kb="reglages-classeur"). */
  reglagesClasseur: reglagesClasseur,
  apercuCouverture: apercuCouverture,
  teintes: teintes,
  /** L'étoile (classeur de l'accueil) et le cœur (favori) d'un classeur. */
  boutonsClasseur: function (s, n) { return [boutonAccueil(s, n), boutonFavori(s, n)]; },
  /** Le classeur affiché à l'accueil, et l'étoile du classeur d'accueil (data-kb="choisir-classeur"). */
  choisirClasseur: choisirClasseur,
  /** Le grand classeur, plein écran : une ou deux pages selon la pose du téléphone (data-kb="livre"). */
  livre: livre,
  barres: barres,
  /** Le classeur du thème prend toute la place entre son en-tête et ses commandes (data-kb-cadre, -suite, -sol). */
  caler: caler,
  tourner: tournerSysteme,
  /** Le thème se redessine à cette page (KB.objectifs.quandChange). */
  redessinerTheme: function (raison, page) {
    if (surObjectif.length) surObjectif.forEach(function (fn) { fn({ raison: raison, page: page }); });
    else location.reload();
  },
  feuilleOuverte: function () { return !!feuilleOuverte; },
  /** Échanger, donner, vendre ou déclarer perdue une carte (data-kb="ceder:<index>"). */
  ceder: function (ref) { ceder(ref); },
  historique: historique,
  /** Diamants et boutique : l'état du compte tel que le serveur l'a dit, ou null. */
  boutique: boutique,
  economie: function () { return economie; },
  retenirEconomie: retenirEconomie,
  nouvelleOperation: nouvelleOperation,
  /** « Mes classeurs » : filtres, recherche, tri, favoris ; et le rayon qui défile. */
  bibliotheque: bibliotheque,
  rayon: rayon,
  /** Set principal, master set, master ultra set : où on en est, quelles cartes, ce qui manque. */
  objectifs: objectifs,
  /** « 2 classeurs sur 3 · encore 1 libre », ou '' face à un serveur qui ne le dit pas. */
  texteClasseurs: function () { return texteClasseurs(window.KIBOTOS); },
  /**
   * Le booster de la série affichée (KIBOTOS.lot) appliqué au lot d'un thème :
   * `lignes` est son lot, `cle` le nom de la quantité dans une ligne.
   * Sans répétitions comptées, la charge est le nombre de cartes différentes.
   */
  booster: {
    max: function () { const K = window.KIBOTOS; return K && K.lot ? K.lot.max : BOOSTER_MAX; },
    repetitions: function () { const K = window.KIBOTOS; return !!(K && K.lot && K.lot.compteRepetitions); },
    charge: function (lignes, cle) {
      if (!KB.booster.repetitions()) return lignes.length;
      return lignes.reduce(function (t, l) { return t + (Number(l[cle]) || 0); }, 0);
    },
    plein: function (lignes, cle) { return KB.booster.charge(lignes, cle) >= KB.booster.max(); },
    /** Une carte de plus (nouvelle ligne, ou exemplaire de plus d'une ligne) tient-elle ? */
    accepte: function (lignes, cle, nouvelle) {
      if (!nouvelle && !KB.booster.repetitions()) return true;
      return !KB.booster.plein(lignes, cle);
    },
    unite: function (n) {
      const r = KB.booster.repetitions();
      return n > 1 ? (r ? 'exemplaires' : 'cartes différentes') : (r ? 'exemplaire' : 'carte différente');
    },
    refus: function () {
      sons.jouer('refus');
      return 'Booster plein : ' + KB.booster.max() + ' ' + KB.booster.unite(KB.booster.max()) + ' au plus. Validez d’abord.';
    }
  },
  /** Ce qu'un lecteur d'écran dit d'un classeur de l'étagère (KIBOTOS.mesSeries, KIBOTOS.mesClasseurs). */
  libelleClasseur: function (c) {
    const pct = c.total ? Math.floor(c.owned / c.total * 100) : 0;
    return c.titre + (c.serieNom && c.titre !== c.serieNom ? ', série ' + c.serieNom : '') + ', ' + c.code + ', ' + (c.objectif ? c.objectif.nom + ', ' : '') + c.owned + ' sur ' + c.total + ', ' + pct + ' %' +
      (c.niveau ? (c.runs > 1 ? ', classeur ' + c.niveau + ' sur ' + c.runs : '') : (c.runs > 1 ? ', faite ' + c.runs + ' fois' : '')) +
      (c.favori ? ', favori' : '') + (c.demo ? ', série d’exemple' : '') + ' : ouvrir le classeur';
  },
  /** Cartes détenues par nombre d'exemplaires, groupées au-delà de 8 : [{ min, max, n, court, long }]. */
  repartition: repartition,
  /**
   * Le son (et la vibration) d'un moment, s'il est activé dans les Réglages :
   * 'page' (page du classeur tournée), 'ajout' (carte mise dans le lot), 'lot', 'prise' (le déclic du lecteur), 'refus'.
   * Le noyau joue lui-même 'ecran', 'lot', 'refus' et le +1 d'une fiche.
   */
  effet: function (moment) { sons.jouer(moment); },
  /** Vibrer sans son (un motif de navigator.vibrate) ; rien si les vibrations sont coupées. */
  vibrer: function (motif) { sons.secouer(motif); },
  /** L'adresse de `www/`, d'où que la page ait été ouverte. */
  racine: RACINE,
  reglages: reglages,
  indisponible: indisponible,
  toast: toast,
  eur: eur,
  esc: esc,
  nb: function (n) { return fmtNb.format(n); },
  ajouterLot: KB_ACTIONS.ajouterLot,
  ajouterExemplaire: KB_ACTIONS.ajouterExemplaire,
  favori: KB_ACTIONS.favori,
  aller: function (v) { aller(v); },
  lecteur: lecteur,
  carnet: carnet,
  mur: mur,
  /** Où est rangé le classeur n d'une série (« Salon, étagère 2 »), ou une chaîne vide. */
  lieuClasseur: function (id, n) { const s = window.KIBOTOS.series.find(function (x) { return x.id === id; }); return (s && binderAuNiveau(s, n).place) || ''; },
  classeursRegles: classeursRegles,
  lot: { puce: lotTirages.puce, ligne: lotTirages.ligne, dernier: lotTirages.dernier },
  peutFavori: KB_ACTIONS.peutFavori,
  fermerFeuille: fermerFeuille,
  ouvrirFeuille: ouvrirFeuille,
  blocThemes: blocThemes,
  couche: couche,
  el: el
};

const themeDeLaPage = script && script.dataset.theme;
if (themeDeLaPage) {
  if (document.body) demarrerTheme(themeDeLaPage);
  else document.addEventListener('DOMContentLoaded', function () { demarrerTheme(themeDeLaPage); });
}
