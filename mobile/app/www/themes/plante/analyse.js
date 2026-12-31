/* L'écran d'analyse du lecteur de cartes, pour le thème plante : la carte vient d'être posée sur
   une planche d'herbier. Des tiges poussent et la fixent par les coins, et la sève monte dans la
   feuille de son dos à mesure de la lecture (--lu). Le noyau le charge à l'ouverture de la caméra. */
(function () {
  'use strict';

  /* ---------- le dessin : la carte mesure 200 × 280, tout le reste se place autour ---------- */

  function n(x) { return Math.round(x * 10) / 10; }

  // Le point à la part u (0 à 1) d'une courbe lisse passant par pts, et l'angle de la tige à cet endroit.
  function surTige(pts, u) {
    var x = Math.min(u, .999) * (pts.length - 1);
    var i = Math.floor(x);
    var t = x - i;
    var a = pts[Math.max(i - 1, 0)], b = pts[i], c = pts[i + 1], d = pts[Math.min(i + 2, pts.length - 1)];
    function place(k) {
      return .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
    }
    function pente(k) {
      return .5 * (c[k] - a[k] + 2 * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t + 3 * (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t);
    }
    return { x: place(0), y: place(1), angle: Math.atan2(pente(1), pente(0)) * 180 / Math.PI };
  }

  function trait(pts) {
    var d = '';
    for (var i = 0; i <= pts.length * 5; i++) {
      var p = surTige(pts, i / (pts.length * 5));
      d += (i ? 'L' : 'M') + n(p.x) + ' ' + n(p.y);
    }
    return d;
  }

  // Une feuille attachée en 0,0 et couchée vers la droite : c'est de là qu'elle se déplie.
  function feuille(p, ecart, l, retard) {
    var h = l * .36;
    return '<g transform="translate(' + n(p.x) + ' ' + n(p.y) + ') rotate(' + n(p.angle + ecart) + ')">' +
      '<path class="feuille" style="--t:' + retard.toFixed(2) + 's" d="M0 0C' + n(l * .2) + ' ' + n(-h) + ' ' + n(l * .62) + ' ' + n(-h) + ' ' + n(l) + ' 0C' +
      n(l * .62) + ' ' + n(h) + ' ' + n(l * .2) + ' ' + n(h) + ' 0 0ZM' + n(l * .16) + ' 0H' + n(l * .74) + '"/></g>';
  }

  // Une tige et ses feuilles, plus petites vers le bout ; chacune s'ouvre quand la tige l'a atteinte.
  function tige(cote, pts, parts, bout) {
    return '<svg class="tige ' + cote + '" viewBox="0 0 200 280" aria-hidden="true"><path class="bois" d="' + trait(pts) + '"/>' +
      parts.map(function (u, i) {
        return feuille(surTige(pts, u), i % 2 ? 48 : -48, 31 - 13 * u, .1 + .46 * u);
      }).join('') + (bout || '') + '</svg>';
  }

  function fleur(x, y) {
    var petales = '';
    for (var a = 0; a < 360; a += 72) petales += '<path transform="rotate(' + a + ')" d="M0 0C-9 -5 -9 -17 0 -20C9 -17 9 -5 0 0Z"/>';
    return '<g transform="translate(' + x + ' ' + y + ') rotate(14)"><g class="fleur">' + petales + '<circle r="4.6"/></g></g>';
  }

  // Une fronde de fougère, en ombre chinoise au premier plan de la serre.
  function fronde(cote) {
    var pts = [[0, 300], [26, 214], [72, 128], [138, 62], [214, 34]];
    var folioles = '';
    for (var i = 1; i < 17; i++) {
      var p = surTige(pts, i / 17);
      var l = 74 * Math.pow(1 - i / 18, .8);
      folioles += feuille(p, 64, l, 0) + feuille(p, -64, l, 0);
    }
    return '<svg class="fronde ' + cote + '" viewBox="0 0 220 300" aria-hidden="true"><path class="rachis" d="' + trait(pts) + '"/>' + folioles + '</svg>';
  }

  var LIMBE = 'M100 206C62 200 40 160 50 118C58 86 84 70 100 46C116 70 142 86 150 118C160 160 138 200 100 206Z';

  // Les nervures : la principale, puis six paires qui montent vers le bord du limbe.
  function nervures() {
    var d = 'M97 236C99 226 100 216 100 204V60';
    [[192, 172, 37], [170, 146, 45], [148, 123, 44], [126, 102, 37], [105, 85, 27], [86, 70, 15]].forEach(function (v) {
      [-1, 1].forEach(function (s) {
        d += 'M100 ' + v[0] + 'Q' + n(100 + s * v[2] * .62) + ' ' + (v[0] - 5) + ' ' + (100 + s * v[2]) + ' ' + v[1];
      });
    });
    return d;
  }

  // Le dos d'une carte de cette maison-ci : un cuir vert, deux filets, une feuille.
  function feuilleDuDos(classe) {
    return '<svg class="' + classe + '" viewBox="0 0 200 280" aria-hidden="true">' +
      (classe === 'eteinte' ? '<rect class="filet" x="9" y="9" width="182" height="262" rx="6"/><rect class="filet fin" x="14" y="14" width="172" height="252" rx="3"/>' : '') +
      '<path class="limbe" d="' + LIMBE + '"/><path class="nervures" d="' + nervures() + '"/></svg>';
  }

  var html =
    fronde('loin') +
    '<div class="planche">' +
      '<div class="specimen">' +
        '<i class="ombre"></i>' +
        '<div class="carte">' + feuilleDuDos('eteinte') + '<div class="seve">' + feuilleDuDos('vive') + '</div><i class="goutte"></i><i class="goutte"></i><i class="lueur"></i></div>' +
        tige('g', [[80, 344], [62, 314], [38, 286], [4, 250], [-15, 212], [-19, 160], [-17, 104], [-5, 50], [20, 16], [52, -12], [80, -22], [92, -13], [84, -5]], [.1, .2, .29, .36, .44, .52, .6, .7, .78]) +
        tige('d', [[122, 344], [140, 316], [164, 288], [198, 252], [216, 214], [219, 162], [217, 108], [206, 52], [184, 20], [156, -8]], [.11, .22, .33, .43, .52, .62, .73, .86], fleur(154, -11)) +
      '</div>' +
      '<div class="etiquette"><b data-mot="relachez"></b><span data-mot="analyse"></span></div>' +
    '</div>' +
    fronde('gauche') + fronde('droite');

  var style = [
    ':host {',
    '  --l: min(68vw, (100dvh - 296px) * .714);', // la carte, ses tiges et l'étiquette tiennent dans 640 px
    '  background: radial-gradient(120% 70% at 50% 34%, #35573A, #1B3320 58%, #10210F);',
    '  color: var(--ink, #2F2418); overflow: hidden;',
    '}',
    'svg { display: block; overflow: visible; }',
    'path, circle, rect { stroke-linecap: round; stroke-linejoin: round; }',

    /* La planche : le haut de l'écran reste à la croix de fermeture. */
    '.planche {',
    '  position: absolute; inset: 72px 14px 18px; display: flex; flex-direction: column; align-items: center; justify-content: center;',
    '  gap: calc(var(--l) * .13); padding-top: calc(var(--l) * .12);',
    '  background: var(--fibres, none), var(--sheet, #FBF8EE); border-radius: 3px;',
    '  box-shadow: 0 0 0 1px rgba(47, 36, 24, .5), 0 18px 40px rgba(6, 14, 6, .5);',
    '  animation: poser .3s cubic-bezier(.2, .85, .25, 1) backwards;',
    '}',
    '.specimen { position: relative; flex: none; width: var(--l); height: calc(var(--l) * 1.4); }',
    '.ombre, .carte, .tige { position: absolute; inset: 0; width: 100%; height: 100%; }',
    '.ombre { border-radius: 5%/3.6%; box-shadow: 0 5px 12px rgba(47, 36, 24, .5); }',
    '.carte {',
    '  overflow: hidden; border-radius: 5%/3.6%; box-shadow: inset 0 0 0 1.5px #14260F;',
    '  background: radial-gradient(90% 64% at 50% 45%, #3B6238, #22401F 78%);',
    '  animation: tomber .28s cubic-bezier(.3, 1.3, .5, 1) backwards; transition: transform .26s ease-in, opacity .24s;',
    '}',
    '.eteinte, .vive { width: 100%; height: 100%; fill: none; }',
    '.filet { stroke: #D8BE7A; stroke-width: 1.6; }',
    '.filet.fin { stroke-width: .7; }',
    '.eteinte .limbe { fill: #1A3318; stroke: #8FAE74; stroke-width: 1.4; }',
    '.eteinte .nervures { stroke: #8FAE74; stroke-width: 1; opacity: .5; }',
    '.vive .limbe { fill: #7DA653; stroke: #EDF3D2; stroke-width: 2.2; }',
    '.vive .nervures { stroke: #FBF8EE; stroke-width: 2.4; }',

    /* La sève monte : une fenêtre qui se lève, et la feuille vive immobile derrière elle. */
    '.seve { position: absolute; inset: 0; overflow: hidden; --bas: calc(70% - 54.5% * var(--lu, 0)); transform: translateY(var(--bas)); }',
    '.seve .vive { transform: translateY(calc(-1 * var(--bas))); }',
    '.seve, .seve .vive { transition: transform .4s cubic-bezier(.3, .6, .3, 1); }',
    '.goutte {',
    '  position: absolute; left: calc(50% - 4px); top: 78%; width: 8px; height: 8px; border-radius: 50% 0 50% 50%; rotate: -45deg;',
    '  background: var(--pollen, #E2AC34); opacity: 0; animation: monter 1.5s .3s linear infinite;',
    '}',
    '.goutte + .goutte { animation-delay: 1.05s; }',
    '.lueur {',
    '  position: absolute; left: -10%; right: -10%; top: 0; height: 34%; opacity: 0;',
    '  background: linear-gradient(transparent, rgba(251, 248, 238, .3) 86%, rgba(251, 248, 238, .75) 98%, transparent);',
    '  animation: balayer 1.5s .3s cubic-bezier(.45, 0, .55, 1) infinite;',
    '}',

    /* Les tiges : la pousse les découvre de bas en haut, puis elles respirent. */
    '.tige {',
    '  transform-origin: 50% 122%; clip-path: inset(-30%);',
    '  animation: pousser .6s .1s cubic-bezier(.3, .6, .3, 1) backwards, respirer 2.6s .8s ease-in-out infinite alternate;',
    '  transition: transform .26s ease-in, opacity .24s, clip-path .34s ease-in;',
    '}',
    '.tige.d { animation-delay: .16s, 1.1s; }',
    '.bois { fill: none; stroke: var(--fern, #3E6837); stroke-width: 3.6; }',
    '.feuille { fill: #A9C08A; stroke: var(--fern-deep, #2D4D29); stroke-width: 1.3; }',
    '.tige .feuille { animation: deplier .3s var(--t) cubic-bezier(.2, 1.3, .4, 1) backwards; }',
    '.fleur { fill: var(--petal, #B95B33); stroke: #6F2F14; stroke-width: 1.4; animation: deplier .34s .58s cubic-bezier(.2, 1.4, .4, 1) backwards; }',
    '.fleur circle { fill: var(--pollen, #E2AC34); }',

    '.etiquette {',
    '  position: relative; flex: none; padding: 13px 22px 14px; text-align: center; white-space: nowrap;',
    '  background: var(--sheet, #FBF8EE); border: 1px solid var(--ink, #2F2418); outline: 1px solid var(--ink, #2F2418); outline-offset: -5px;',
    '  transform: rotate(-.7deg);',
    '}',
    '[data-mot] { display: block; transition: opacity .16s; }',
    '[data-mot="relachez"] { font: italic 600 26px/1.15 var(--serif, Georgia, serif); font-variation-settings: "SOFT" 100, "WONK" 1; letter-spacing: -.015em; }',
    '[data-mot="analyse"] { margin-top: 4px; font: 600 15.5px/1.3 var(--sans, sans-serif); color: var(--ink-2, #5C4835); }',

    /* La serre, en ombres : une fronde derrière la planche, deux devant ses coins. */
    '.fronde { position: absolute; width: 210px; height: 286px; pointer-events: none; }',
    '.fronde .rachis { fill: none; stroke: #0E1D0E; stroke-width: 3; }',
    '.fronde .feuille { fill: #1D3A20; stroke: #0E1D0E; stroke-width: 1; }',
    '.fronde.loin { right: -34px; top: -66px; transform: rotate(150deg); }',
    '.fronde.loin .feuille { fill: #2B4D2E; }',
    '.fronde.gauche { left: -46px; bottom: -96px; transform: scale(.62) rotate(-16deg); transform-origin: 0 100%; }',
    '.fronde.droite { right: -50px; bottom: -84px; transform: scaleX(-1) scale(.7) rotate(-8deg); transform-origin: 100% 100%; }',

    /* Chaque élément se dessine dans son état d'arrivée : les animations ne disent que d'où il vient. */
    '@keyframes poser { from { transform: scale(1.03); } }',
    '@keyframes tomber { from { transform: scale(1.2) rotate(-6deg); } }',
    '@keyframes pousser { from { clip-path: inset(120% -30% -30%); } to { clip-path: inset(-30%); } }',
    '@keyframes deplier { from { transform: scale(0); } }',
    '@keyframes respirer { to { transform: rotate(.7deg); } }',
    '@keyframes monter { 12%, 70% { opacity: 1; } to { opacity: 0; transform: translate(var(--h), calc(var(--h) * -1)); } }',
    '@keyframes balayer { from { transform: translateY(-100%); } 14%, 80% { opacity: 1; } to { opacity: 0; transform: translateY(300%); } }',
    '.goutte { --h: calc(var(--l) * .56); }',

    /* Trouvée : la carte s'envole et les tiges s'écartent pour laisser le milieu à la vraie. */
    ':host([data-phase="trouvee"]) *, :host([data-phase="rien"]) * { animation: none; }',
    ':host([data-phase="trouvee"]) .carte { transform: scale(1.14); opacity: 0; }',
    ':host([data-phase="trouvee"]) .tige.g { transform: translateX(-34%) rotate(-9deg); opacity: 0; }',
    ':host([data-phase="trouvee"]) .tige.d { transform: translateX(34%) rotate(9deg); opacity: 0; }',
    ':host([data-phase="trouvee"]) [data-mot], :host([data-phase="rien"]) [data-mot] { opacity: 0; }',

    /* Rien : la planche fait non, les tiges se retirent, la carte glisse. */
    ':host([data-phase="rien"]) .planche { animation: non .4s ease-in-out; }',
    ':host([data-phase="rien"]) .tige { clip-path: inset(120% -30% -30%); }',
    ':host([data-phase="rien"]) .carte { transform: translateY(9%) rotate(7deg); }',
    '@keyframes non { 20%, 60% { transform: translateX(-11px); } 40%, 80% { transform: translateX(11px); } }',

    '@media (prefers-reduced-motion: reduce) { :host *, :host([data-phase]) * { animation: none !important; transition: none !important; } }'
  ].join('\n');

  window.KBAnalyse = { style: style, html: html };
})();
