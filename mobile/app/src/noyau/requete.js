/** Parler au serveur : adresse, jeton, catégorie, erreurs lisibles. */
import { CLE, lire, natif, serveur } from './config.js';

export let categorieActive = null;
export function choisirCategorie(id) { categorieActive = id || null; }

export function requete(chemin, options) {
  options = options || {};
  const base = serveur();
  if (!base) return Promise.reject(erreur('Aucun serveur choisi', 0));
  const entetes = { Accept: 'application/json' };
  if (options.corps !== undefined) entetes['Content-Type'] = 'application/json';
  const jeton = lire(CLE.jeton);
  if (natif && jeton) entetes.Authorization = 'Bearer ' + jeton;
  if (categorieActive && !options.toutes) entetes['X-Kibotos-Category'] = categorieActive;
  return fetch(base + '/api/v1' + chemin, {
    method: options.methode || 'GET',
    headers: entetes,
    body: options.corps !== undefined ? JSON.stringify(options.corps) : undefined,
    credentials: natif ? 'omit' : 'same-origin',
    cache: 'no-store'
  }).then(function (res) {
    return res.json().catch(function () { return {}; }).then(function (data) {
      if (!res.ok) throw Object.assign(erreur(data.error || ('Erreur ' + res.status), res.status), { code: data.code });
      return data;
    });
  }, function () {
    throw erreur(natif ? 'Serveur injoignable : vérifiez son adresse et votre réseau' : 'Serveur injoignable', 0);
  });
}
export function erreur(message, statut) { const e = new Error(message); e.statut = statut; return e; }
