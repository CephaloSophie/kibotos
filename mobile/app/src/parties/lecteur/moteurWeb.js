/** Tesseract, le moteur du navigateur, chargé depuis nos propres fichiers. */
import { VENDOR } from './reglages.js';

let moteur = null;
function simd() {
  try {
    return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));
  } catch (e) { return false; }
}
function chargerScript(src) {
  return new Promise(function (ok, ko) {
    if (window.Tesseract) { ok(); return; }
    const s = document.createElement('script');
    s.src = src;
    s.onload = function () { ok(); };
    s.onerror = function () { ko(new Error('Moteur de lecture introuvable')); };
    document.head.appendChild(s);
  });
}
export function preparerMoteur() {
  if (moteur) return moteur;
  moteur = chargerScript(VENDOR + 'tesseract.min.js').then(function () {
    return window.Tesseract.createWorker('eng', 1, {
      workerPath: VENDOR + 'worker.min.js',
      corePath: VENDOR + (simd() ? 'tesseract-core-simd-lstm.js' : 'tesseract-core-lstm.js'),
      langPath: VENDOR.replace(/\/$/, ''),
      workerBlobURL: false,
      // Les données sont livrées décompressées : l'APK retire l'extension « .gz » (tools/vendor.mjs).
      gzip: false
    });
  }).then(function (w) {
    return w.setParameters({
      tessedit_pageseg_mode: '6',
      tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/',
      user_defined_dpi: '300'
    }).then(function () { return w; });
  });
  moteur.catch(function () { moteur = null; });
  return moteur;
}
