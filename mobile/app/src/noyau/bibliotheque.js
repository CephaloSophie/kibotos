/** Chercher, filtrer, trier les classeurs, et garder ce choix. */
import { ecrire, lire } from './config.js';
import { sansAccent } from './format.js';
import { requete } from './requete.js';
import { majEtageres, serieAffichee } from './objectifs.js';
import { echec } from './ecritures.js';
import { sons } from './sons.js';

const FILTRES = [
  { cle: 'tous', nom: 'Tous', garde: function () { return true; }, vide: 'Aucun classeur pour l’instant.' },
  { cle: 'favoris', nom: 'Favoris', garde: function (c) { return c.favori; }, vide: 'Aucun favori : touchez le cœur d’un classeur.' },
  { cle: 'encours', nom: 'En cours', garde: function (c) { return c.owned > 0 && c.owned < c.total; }, vide: 'Aucun classeur en cours.' },
  { cle: 'complets', nom: 'Complets', garde: function (c) { return c.total > 0 && c.owned >= c.total; }, vide: 'Aucun classeur complet pour l’instant.' },
  { cle: 'vides', nom: 'À commencer', garde: function (c) { return !c.owned; }, vide: 'Tous vos classeurs sont commencés.' }
];
const TRIS = [
  { cle: 'recents', nom: 'Récents', ordre: function (a, b) { return b.ouvert - a.ouvert; } },
  { cle: 'avancement', nom: 'Avancement', ordre: function (a, b) { return b.owned / (b.total || 1) - a.owned / (a.total || 1); } },
  { cle: 'nom', nom: 'De A à Z', ordre: function (a, b) { return a.titre.localeCompare(b.titre, 'fr', { numeric: true }); } },
  { cle: 'valeur', nom: 'Valeur', ordre: function (a, b) { return b.valueEur - a.valueEur; } }
];
const CLE_BIBLIO = 'kb.biblio';
let biblio = null;
const surBiblio = [];
function etatBiblio() {
  if (biblio) return biblio;
  try { biblio = JSON.parse(lire(CLE_BIBLIO)) || {}; } catch (e) { biblio = {}; }
  if (!FILTRES.some(function (f) { return f.cle === biblio.filtre; })) biblio.filtre = 'tous';
  if (!TRIS.some(function (t) { return t.cle === biblio.tri; })) biblio.tri = 'recents';
  biblio.q = '';
  return biblio;
}
/* Un rayon se parcourt du doigt : au-delà, on ne fait que défiler, et le téléphone saccade. Le mur montre tout. */
const RAYON_MAX = 60;
function filtreBiblio(cle) { return FILTRES.find(function (f) { return f.cle === cle; }) || FILTRES[0]; }
export function repondBiblio(c, q) {
  const texte = sansAccent([c.titre, c.serieNom, c.code, c.setNumber].join(' '));
  return sansAccent(q).split(/\s+/).every(function (m) { return texte.indexOf(m) >= 0; });
}
function mesLivres(quoi) { const K = window.KIBOTOS; return (K && (quoi === 'series' ? K.mesSeries : K.mesClasseurs)) || []; }
export const bibliotheque = {
  /** { filtre, tri, q } : le filtre et le tri sont retenus d'une fois sur l'autre, pas la recherche. */
  etat: function () { const e = etatBiblio(); return { filtre: e.filtre, tri: e.tri, q: e.q }; },
  /** Les filtres utiles, avec leur compte : [{ cle, nom, n, actif }]. « Favoris » est toujours là. */
  filtres: function (quoi) {
    const e = etatBiblio(), livres = mesLivres(quoi);
    return FILTRES.map(function (f) {
      return { cle: f.cle, nom: f.nom, n: livres.filter(f.garde).length, actif: f.cle === e.filtre };
    }).filter(function (f) { return f.n || f.actif || f.cle === 'favoris'; });
  },
  tris: function () { const e = etatBiblio(); return TRIS.map(function (t) { return { cle: t.cle, nom: t.nom, actif: t.cle === e.tri }; }); },
  /** regler({ filtre, tri, q }) : ce qu'on ne donne pas ne change pas. Rend la liste. */
  regler: function (choix, quoi) {
    Object.assign(etatBiblio(), choix || {});
    ecrire(CLE_BIBLIO, JSON.stringify({ filtre: biblio.filtre, tri: biblio.tri }));
    return bibliotheque.liste(quoi);
  },
  /** Toute l'étagère, à jour, sans filtre ni limite. */
  tous: function (quoi) {
    if (serieAffichee()) majEtageres(serieAffichee());
    return mesLivres(quoi);
  },
  garde: function (cle) { return filtreBiblio(cle).garde; },
  repond: repondBiblio,
  videDe: function (cle) { return filtreBiblio(cle).vide; },
  /**
   * Les livres à montrer (entrées de KIBOTOS.mesClasseurs ou mesSeries), favoris en tête, dans l'ordre
   * choisi : les soixante premiers. Les autres se retrouvent par la recherche, ou sur le mur.
   */
  liste: function (quoi) {
    bibliotheque.tous(quoi);
    // Un seul livre : les thèmes n'offrent plus de filtre, celui d'avant le cacherait sans recours.
    if (mesLivres(quoi).length < 2) Object.assign(etatBiblio(), { filtre: 'tous', q: '' });
    const e = etatBiblio(), garde = filtreBiblio(e.filtre).garde;
    const ordre = TRIS.find(function (t) { return t.cle === e.tri; }).ordre;
    const gardes = mesLivres(quoi).filter(garde).filter(function (c) { return repondBiblio(c, e.q); })
      .sort(function (a, b) { return (b.favori - a.favori) || ordre(a, b); });
    bibliotheque.caches = Math.max(0, gardes.length - RAYON_MAX);
    return gardes.slice(0, RAYON_MAX);
  },
  /** Combien de livres la dernière liste a laissés au mur. */
  caches: 0,
  /** La phrase à montrer quand la liste est vide. */
  vide: function () {
    const e = etatBiblio();
    return e.q ? 'Aucun classeur pour « ' + e.q + ' ».' : filtreBiblio(e.filtre).vide;
  },
  /** Marque un classeur (sa cle « <série>:<niveau> »), ou retire son cœur. data-kb="favori:<cle>" le fait seul. */
  favori: function (cle) {
    const p = String(cle).split(':'), n = Number(p[1]) || 1;
    const s = ((window.KIBOTOS && window.KIBOTOS.series) || []).find(function (x) { return x.id === p[0]; });
    if (!s) return false;
    const oui = s.favoris.indexOf(n) < 0;
    s.favoris = oui ? s.favoris.concat(n) : s.favoris.filter(function (x) { return x !== n; });
    window.KIBOTOS.mesSeries.concat(window.KIBOTOS.mesClasseurs).forEach(function (c) { if (c.cle === cle) c.favori = oui; });
    [].forEach.call(document.querySelectorAll('[data-kb="favori:' + cle + '"]'), function (b) { b.setAttribute('aria-pressed', String(oui)); });
    sons.jouer(oui ? 'ajout' : 'ecran');
    requete('/series/' + s.id, { methode: 'PATCH', corps: { starred: s.favoris } }).catch(echec);
    surBiblio.forEach(function (fn) { fn(cle, oui); });
    return oui;
  },
  /** fn(cle, favori), après chaque cœur posé ou retiré. */
  quandChange: function (fn) { surBiblio.push(fn); }
};

export function texteClasseurs(K) {
  const l = K && K.limiteClasseurs;
  if (!l) return '';
  return l.used + ' classeur' + (l.used > 1 ? 's' : '') + ' sur ' + l.max +
    (l.remaining ? ' · encore ' + l.remaining + ' libre' + (l.remaining > 1 ? 's' : '') : ' : limite atteinte');
}
