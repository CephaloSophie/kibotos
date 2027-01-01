/** Le compte connecté : entrer, sortir, se souvenir. */
import { CLE, RACINE, ecrire, lire, natif } from './config.js';
import { choisirCategorie, requete } from './requete.js';
import { chargerPartie } from './parties.js';

export let utilisateur = null;

export function connecter(identifiant, motDePasse) {
  const corps = { username: identifiant, password: motDePasse };
  if (natif) corps.client = 'mobile';
  return requete('/auth/login', { methode: 'POST', corps: corps }).then(function (r) {
    if (natif) ecrire(CLE.jeton, r.token);
    utilisateur = r.user;
    choisirCategorie(r.user.activeCategoryId);
    return r.user;
  });
}
export function inscrire(champs) {
  const corps = Object.assign({}, champs);
  if (natif) corps.client = 'mobile';
  return requete('/auth/register', { methode: 'POST', corps: corps }).then(function (r) {
    if (natif) ecrire(CLE.jeton, r.token);
    utilisateur = r.user;
    return r.user;
  });
}
export function moi() {
  return requete('/auth/me').then(function (r) {
    utilisateur = r.user;
    choisirCategorie(r.user.activeCategoryId);
    return r.user;
  });
}
export function deconnecter() {
  return Promise.all([requete('/auth/logout', { methode: 'POST' }).catch(function () { /* déjà fermée */ }), oublierCarnet()]).then(function () {
    ecrire(CLE.jeton, null);
    location.replace(RACINE + 'index.html');
  });
}
/** Le compte n'existe plus : rien de lui ne reste sur ce téléphone. Le thème et les sons sont à l'appareil. */
export function oublierSession() {
  try {
    Object.keys(localStorage).forEach(function (cle) {
      if (cle === CLE.jeton || cle === CLE.accord || [CLE.serie, CLE.niveau, 'kb.vus.'].some(function (debut) { return cle.indexOf(debut) === 0; })) localStorage.removeItem(cle);
    });
    sessionStorage.clear();
  } catch (e) { /* mode privé */ }
  return oublierCarnet().then(function () { location.replace(RACINE + 'index.html'); });
}
/** Le carnet gardé pour les salons (kb/carnet/monde.js) s'en va avec la session. */
function oublierCarnet() {
  if (!lire('kb.carnet') && !window.KBMonde) return Promise.resolve();
  return chargerPartie('carnet/monde', '').then(function () { return window.KBMonde.oublier(); }).catch(function () { /* rien de gardé */ });
}
export function mettreAJourCompte(champs) {
  return requete('/auth/me', { methode: 'PATCH', corps: champs }).then(function (r) {
    utilisateur = r.user;
    choisirCategorie(r.user.activeCategoryId);
    return r.user;
  });
}
