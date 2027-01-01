/** La caméra du navigateur : en choisir une qui fait la mise au point. */
import { CLE_CAMERA, KB } from './reglages.js';
import { etat, lireRetenu, retenir, signaler } from './etat.js';

export function erreurCamera(err) {
  if (err && err.name === 'NonSecurise') {
    return 'La caméra n’est disponible que dans l’application Android, ou sur une adresse sécurisée (HTTPS). Ici, tapez le numéro de la carte.';
  }
  if (err && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) {
    return KB.natif
      ? 'Kibôtos n’a pas accès à la caméra. Autorisez-la dans les réglages d’Android (Applications, Kibôtos, Autorisations), puis réessayez.'
      : 'Le navigateur refuse l’accès à la caméra. Autorisez-la pour cette page, puis réessayez.';
  }
  if (err && err.name === 'NotFoundError') return 'Aucune caméra n’a été trouvée sur cet appareil.';
  if (err && err.name === 'NotReadableError') return 'La caméra est déjà utilisée par une autre application.';
  return 'La caméra n’a pas pu démarrer' + (err && err.message ? ' : ' + err.message : '.');
}

export function demarrerCamera(e) {
  const ui = e.ui;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject({ name: 'NonSecurise' });
  // 3 840 × 2 160 quand la caméra le donne : le numéro de la carte n'a que 1,2 mm de haut.
  // Ne pas y ajouter « zoom: true » : sur Android, il fait préférer la caméra avant.
  const video = function (choix) { return Object.assign({ width: { ideal: 3840 }, height: { ideal: 2160 } }, choix); };
  const demander = function (v) { return navigator.mediaDevices.getUserMedia({ audio: false, video: v }); };
  const parDefaut = function () {
    return demander(video({ facingMode: { exact: 'environment' } })).catch(function (err) {
      if (err && (err.name === 'OverconstrainedError' || err.name === 'NotFoundError')) return demander(video({ facingMode: { ideal: 'environment' } }));
      throw err;
    });
  };
  const retenue = lireRetenu(CLE_CAMERA);
  const ouverture = retenue
    ? demander(video({ deviceId: { exact: retenue } })).catch(function (err) {
      if (err && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) throw err;
      return parDefaut();
    })
    : parDefaut();
  return ouverture.then(function (flux) {
    return cameraQuiFaitLePoint(flux, function (id) { return demander(video({ deviceId: { exact: id } })); });
  }).then(function (flux) {
    if (etat !== e) { arreterFlux(flux); return; }
    e.flux = flux;
    const piste = flux.getVideoTracks()[0];
    const reglages = piste && piste.getSettings ? piste.getSettings() : {};
    if (reglages.deviceId && miseAuPoint(piste)) retenir(CLE_CAMERA, reglages.deviceId);
    e.piste = piste;
    const cap = piste && piste.getCapabilities ? piste.getCapabilities() : {};
    if (cap.focusMode && cap.focusMode.indexOf('continuous') >= 0) piste.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(function () {});
    e.lampeDispo = !!cap.torch;
    ui.video.srcObject = flux;
    return ui.video.play().then(function () { signaler('camera', { largeur: ui.video.videoWidth, hauteur: ui.video.videoHeight }); }, function () {});
  });
}

function arreterFlux(flux) { flux.getTracks().forEach(function (p) { p.stop(); }); }
/** Vrai si la caméra fait la mise au point ; sans getCapabilities (Firefox), on n'en sait rien : vrai. */
function miseAuPoint(piste) {
  const cap = piste && piste.getCapabilities ? piste.getCapabilities() : null;
  if (!cap || !cap.focusMode) return true;
  return cap.focusMode.indexOf('continuous') >= 0 || cap.focusMode.indexOf('single-shot') >= 0;
}
function numeroCamera(label) { const m = /(\d+)/.exec(label || ''); return m ? Number(m[1]) : 99; }
/**
 * Pour « environment », le WebView d'Android ouvre une caméra arrière qui n'est pas toujours
 * la principale : sur le Galaxy de l'essai (20 décembre 2026), « camera 2 », sans mise au
 * point ; la référence y restait floue à toute distance. On cherche donc une caméra arrière
 * qui fait la mise au point, la principale d'abord ; à défaut, on revient à la première.
 * Le choix est retenu (CLE_CAMERA) : la recherche ne se fait qu'une fois.
 */
function cameraQuiFaitLePoint(flux, ouvrir) {
  const piste = flux.getVideoTracks()[0];
  if (miseAuPoint(piste) || !navigator.mediaDevices.enumerateDevices) return Promise.resolve(flux);
  const premiere = piste.getSettings ? piste.getSettings().deviceId : null;
  return navigator.mediaDevices.enumerateDevices().then(function (liste) {
    const autres = liste.filter(function (d) {
      return d.kind === 'videoinput' && d.deviceId && d.deviceId !== premiere && /back|rear|arri[eè]re|environment/i.test(d.label);
    }).sort(function (a, b) { return numeroCamera(a.label) - numeroCamera(b.label); });
    if (!autres.length || !premiere) return flux;
    // Android n'ouvre pas deux caméras arrière à la fois.
    arreterFlux(flux);
    const essayer = function (k) {
      if (k >= autres.length) return ouvrir(premiere);
      return ouvrir(autres[k].deviceId).then(function (f) {
        if (miseAuPoint(f.getVideoTracks()[0])) return f;
        arreterFlux(f);
        return essayer(k + 1);
      }, function () { return essayer(k + 1); });
    };
    return essayer(0);
  }, function () { return flux; });
}

export function arreterCamera(e) {
  clearTimeout(e.minuteur);
  clearTimeout(e.veille);
  e.veille = null;
  if (e.flux) arreterFlux(e.flux);
  e.flux = null; e.piste = null;
  if (e.ui.video) e.ui.video.srcObject = null;
}
