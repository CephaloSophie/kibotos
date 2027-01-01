/** Le réglage des sons et des vibrations. */
import { ecrire } from '../config.js';
import { esc } from '../format.js';
import { el } from '../systeme.js';
import { CLE_QUAND, CLE_VIBRER, CLE_VOLUME, MOMENTS, sons } from '../sons.js';

/** Le réglage des sons et vibrations, dans les Réglages. */
export function blocSons() {
  const q = sons.quand();
  const b = el('<div class="sons">' +
    '<label class="son-volume"><span>Volume</span><input type="range" min="0" max="100" step="5" value="' + sons.volume() + '" aria-describedby="kb-volume-val"><output id="kb-volume-val"></output></label>' +
    '<div class="choix">' + MOMENTS.map(function (m) {
      return '<label><input type="checkbox" data-moment="' + m.cle + '"' + (q[m.cle] ? ' checked' : '') + '><span>' + esc(m.nom) + '</span></label>';
    }).join('') + '</div>' +
    '<div class="choix"><label><input type="checkbox" data-vibrer' + (sons.vibrer() ? ' checked' : '') + '><span>Vibrer en même temps</span></label></div>' +
    '<button type="button" class="bouton bouton--large" data-ecouter>Écouter les sons du thème</button>' +
    '</div>');
  const curseur = b.querySelector('input[type=range]'), sortie = b.querySelector('output');
  function dire() { sortie.textContent = curseur.value === '0' ? 'muet' : curseur.value + ' %'; }
  dire();
  curseur.addEventListener('input', function () { ecrire(CLE_VOLUME, curseur.value); dire(); });
  curseur.addEventListener('change', function () { sons.jouer('ajout', true); });
  b.querySelectorAll('[data-moment]').forEach(function (x) {
    x.addEventListener('change', function () {
      const choix = {};
      b.querySelectorAll('[data-moment]').forEach(function (y) { choix[y.dataset.moment] = y.checked; });
      ecrire(CLE_QUAND, JSON.stringify(choix));
      if (x.checked) sons.jouer(x.dataset.moment, true);
    });
  });
  b.querySelector('[data-vibrer]').addEventListener('change', function (e) {
    ecrire(CLE_VIBRER, e.target.checked ? '1' : '0');
    if (e.target.checked && navigator.vibrate) navigator.vibrate(30);
  });
  b.querySelector('[data-ecouter]').addEventListener('click', function () {
    ['page', 'ajout', 'prise', 'lot'].forEach(function (m, i) { setTimeout(function () { sons.jouer(m, true); }, i * 650); });
  });
  return b;
}
