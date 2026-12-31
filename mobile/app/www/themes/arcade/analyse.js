/* Kibôtos · Arcade — l'écran d'analyse du lecteur de cartes (kb/lecteur.js, « Le rideau »).
   La machine à pince. La carte est attrapée : les griffes se referment, le cadre du joueur claque
   autour d'elle ; un trait la relit alors ligne à ligne et la change en pixels, pendant que la barre
   de chargement suit les images lues (--lu). Reconnue, elle se retourne et la pince repart ; sinon,
   la pince la lâche dans le tas. */
(function () {
  'use strict';

  // Tout est compté en pixels du dessin : --u px à l'écran.
  var CARTE_L = 33, CARTE_H = 45, SOL_L = 104, SOL_H = 30, CRANS = 12;

  var COFFRE = [
    '...###########...',
    '..#+++++++++++#..',
    '.#+++++++++++++#.',
    '#+++++++++++++++#',
    '#+++++#####+++++#',
    '#######***#######',
    '#+++++#*#*#+++++#',
    '#+++++#***#+++++#',
    '#++++++###++++++#',
    '#+++++++++++++++#',
    '#+++++++++++++++#',
    '#################'];
  // Un côté de la pince, le droit : l'épaule, qui coulisse sous la tête, le bras, la griffe qui passe devant la carte.
  var GRIFFE = [
    '##########..........',
    '+++++++++##.........',
    '#######++++##.......',
    '.......##++++##.....',
    '.........##++++##...',
    '...........##+++##..',
    '.............##++##.',
    '...............#++#.',
    '...............#+*#.',
    '...............#+*#.',
    '...............#+*#.',
    '...............#+*#.',
    '...............#+*#.',
    '...............#+*#.',
    '...............#+*#.',
    '..............##+*#.',
    '............##++*#..',
    '..........##++*##...',
    '..........#++##.....',
    '..........###.......'];
  var TETE = [
    '......######......',
    '.....#++++++#.....',
    '.################.',
    '#++++++++++++++++#',
    '#+++*++++++++*+++#',
    '#++++++++++++++++#',
    '#****************#',
    '.################.',
    '...#++#....#++#...',
    '...####....####...'];
  // Les lots du tas : une capsule, un jeton, une cartouche, une carte.
  var LOTS = {
    capsule: ['...######...', '.##++++++##.', '.#++++++++#.', '#++##++++++#', '#++#+++++++#', '############', '#**********#', '#**********#', '.#********#.', '.##******##.', '...######...'],
    jeton: ['..#####..', '.#+++++#.', '#++###++#', '#++#++++#', '#++###++#', '#++++#++#', '#++###++#', '.#+++++#.', '..#####..'],
    cartouche: ['.############.', '#++++++++++++#', '#+##########+#', '#+#********#+#', '#+#********#+#', '#+#********#+#', '#+##########+#', '#++++++++++++#', '#++++++++++++#', '##+#+#++#+#+##'],
    carte: ['##########', '#++++++++#', '#+******+#', '#+******+#', '#+******+#', '#+******+#', '#++++++++#', '#+####+++#', '#+######+#', '#++++++++#', '#+#####++#', '#++++++++#', '##########']
  };
  var TAS = [
    // au fond
    ['capsule', 3, 8, 'v'], ['carte', 17, 7, 'b'], ['capsule', 29, 10, 'r'], ['jeton', 43, 13, 'j'], ['cartouche', 53, 10, 'v'], ['capsule', 69, 9, 'b'], ['carte', 82, 6, 'r'], ['capsule', 92, 8, 'j'],
    // devant
    ['cartouche', -4, 19, 'r'], ['jeton', 11, 18, 'j'], ['capsule', 21, 18, 'b'], ['cartouche', 34, 19, 'v'], ['capsule', 49, 18, 'r'], ['carte', 62, 19, 'j'], ['jeton', 73, 20, 'v'], ['cartouche', 83, 19, 'b'], ['capsule', 96, 18, 'v']
  ];

  /** Les pixels `signe` d'un dessin, en un seul tracé. */
  function trace(rangees, signe, x, y) {
    var d = '';
    x = x || 0; y = y || 0;
    rangees.forEach(function (rangee, j) {
      rangee.replace(new RegExp('\\' + signe + '+', 'g'), function (suite, i) {
        d += 'M' + (x + i) + ' ' + (y + j) + 'h' + suite.length + 'v1h-' + suite.length + 'z';
      });
    });
    return d;
  }
  /** Un dessin en trois encres : # le trait, + la matière, * l'accent. */
  function dessin(rangees, x, y, classe) {
    return '<g class="' + (classe || '') + '"><path class="t" d="' + trace(rangees, '#', x, y) + '"/><path class="m" d="' + trace(rangees, '+', x, y) + '"/><path class="a" d="' + trace(rangees, '*', x, y) + '"/></g>';
  }
  function image(classe, l, h, contenu) {
    return '<svg class="' + classe + '" viewBox="0 0 ' + l + ' ' + h + '" style="width:calc(var(--u)*' + l + ');height:calc(var(--u)*' + h + ')">' + contenu + '</svg>';
  }

  function bras() { return '<div class="bras">' + image('', 20, 20, dessin(GRIFFE)) + '</div>'; }

  /** Le dos de la carte : un coffre (κιβωτός) entre deux rangs de trame. Il se dessine deux fois, vu puis lu. */
  function dos(classe) {
    var trame = '';
    for (var y = 5; y < 40; y += 1) {
      if (y > 13 && y < 31) continue;
      for (var x = 5 + y % 2; x < 28; x += 2) trame += 'M' + x + ' ' + y + 'h1v1h-1z';
    }
    return image('dos ' + classe, CARTE_L, CARTE_H,
      '<path class="bord" d="M1 0h31v1h1v43h-1v1H1v-1H0V1h1z"/><path class="fond" d="M2 2h29v41H2z"/>' +
      '<path class="filet" d="M3 3h27v39H3zM4 4v37h25V4z" fill-rule="evenodd"/><path class="trame" d="' + trame + '"/>' +
      dessin(COFFRE, 8, 16, 'coffre'));
  }

  window.KBAnalyse = {
    html:
      '<div class="borne"><div class="vitrine">' +
        '<div class="rayons"></div>' +
        '<div class="ampoules"></div><div class="ampoules droite"></div>' +
        '<div class="scene">' +
          '<div class="cable"></div>' +
          '<div class="carte">' + dos('vu') + '<div class="lecture"><div>' + dos('lu') + '</div></div></div>' +
          '<div class="trait"></div>' +
          '<div class="pince">' + bras() + '<div class="cote">' + bras() + '</div>' + image('tete', 18, 10, dessin(TETE)) + '</div>' +
          '<div class="cadre"><i></i><i></i><i></i><i></i></div>' +
          '<div class="choc"></div>' +
        '</div>' +
        image('tas', SOL_L, SOL_H, TAS.map(function (l) { return dessin(LOTS[l[0]], l[1], l[2], 'lot ' + l[3]); }).join('')) +
      '</div>' +
      '<div class="pupitre"><strong data-mot="relachez"></strong><span data-mot="analyse"></span><div class="barre"><b></b><i></i></div></div></div>',

    style:
      ':host{--u:4px;background:#070912;color:var(--ink,#f4f0ff);text-align:center}' +
      '@media (min-width:380px) and (min-height:780px){:host{--u:5px}}' +
      '.borne{position:absolute;inset:0;overflow:hidden;display:grid;grid-template-rows:minmax(0,1fr) auto}' +
      'svg{position:absolute;display:block;overflow:visible;shape-rendering:crispEdges}' +
      '.t{fill:#07080f}' +

      /* La vitrine : un mur quadrillé, des rayons de néon derrière le lot, les ampoules du caisson. */
      '.vitrine{position:relative;overflow:hidden;background:linear-gradient(rgba(82,229,255,.05) 1px,transparent 1px) 0 0/100% calc(var(--u)*4),linear-gradient(90deg,rgba(82,229,255,.05) 1px,transparent 1px) 50% 0/calc(var(--u)*4) 100%,linear-gradient(#0b0a1c,#1a1038)}' +
      '.rayons{position:absolute;left:50%;top:calc(50% - var(--u)*4);width:calc(var(--u)*128);height:calc(var(--u)*128);margin:calc(var(--u)*-64);background:repeating-conic-gradient(rgba(255,92,207,.13) 0 10deg,transparent 0 20deg);-webkit-mask:radial-gradient(circle,#000 calc(var(--u)*18),transparent calc(var(--u)*62));mask:radial-gradient(circle,#000 calc(var(--u)*18),transparent calc(var(--u)*62));animation:rayons 1s steps(2) infinite}' +
      '@keyframes rayons{to{transform:rotate(20deg)}}' +
      '.ampoules{position:absolute;left:0;top:calc(var(--u)*-6);bottom:0;width:calc(var(--u)*3);background:#2c1240;box-shadow:0 0 0 1px #ff5ccf}' +
      '.ampoules::before{content:"";position:absolute;inset:0 var(--u);background:repeating-linear-gradient(#ffd23f 0 var(--u),#5c2a54 0 calc(var(--u)*2),transparent 0 calc(var(--u)*6));animation:ampoules .8s steps(2) infinite}' +
      '.droite{left:auto;right:0}' +
      '@keyframes ampoules{to{transform:translateY(calc(var(--u)*6))}}' +
      '.tas{left:50%;bottom:0;margin-left:calc(var(--u)*' + -SOL_L / 2 + ')}' +
      '.lot .t{fill:#0a0816}.v .m{fill:#4b3a86}.v .a{fill:#2d2358}.b .m{fill:#1f5a7c}.b .a{fill:#153c58}.r .m{fill:#8a2f72}.r .a{fill:#561d4a}.j .m{fill:#8a6a1c}.j .a{fill:#56400f}' +

      /* La scène : la carte au centre, et ce qui la tient. */
      '.scene{position:absolute;left:50%;top:calc(50% - var(--u)*27);width:calc(var(--u)*' + CARTE_L + ');height:calc(var(--u)*' + CARTE_H + ');margin-left:calc(var(--u)*' + -CARTE_L / 2 + ')}' +
      '.scene>div{position:absolute}' +
      '.carte{inset:0;overflow:hidden}.dos{inset:0}' +
      '.vu .bord{fill:#f4f0ff}.vu .fond{fill:#2c2152}.vu .filet{fill:#6d72b4}.vu .trame{fill:#4b3a86}.vu .m{fill:#ffd23f}.vu .a{fill:#ff5ccf}.vu .t{fill:#160d2e}' +
      '.lu .bord{fill:#52e5ff}.lu .fond{fill:#042a38}.lu .filet{fill:#1b8aa6}.lu .trame{fill:#1b8aa6}.lu .m{fill:#52e5ff}.lu .a{fill:#f4f0ff}.lu .t{fill:#042a38}' +

      /* La lecture : la fenêtre descend, son contenu remonte d'autant ; la carte lue ne bouge pas, elle se découvre. */
      '.lecture{position:absolute;inset:0;overflow:hidden}.lecture>div{position:absolute;inset:0}' +
      '.trait{left:calc(var(--u)*-5);right:calc(var(--u)*-5);top:calc(var(--u)*-1);height:calc(var(--u)*2);background:linear-gradient(#f4f0ff 50%,#52e5ff 0);box-shadow:0 0 0 var(--u) rgba(82,229,255,.28)}' +
      '.lecture,.lecture>div,.trait{animation:1.35s .3s steps(15) infinite backwards}' +
      '.lecture{animation-name:fenetre}.lecture>div{animation-name:contenu}.trait{animation-name:trait}' +
      '@keyframes fenetre{from{transform:translateY(-100%)}}' +
      '@keyframes contenu{from{transform:translateY(100%)}}' +
      '@keyframes trait{to{transform:translateY(calc(var(--u)*' + CARTE_H + '))}}' +

      /* La pince : elle est déjà ouverte autour de la carte quand le rideau tombe, et se referme en trois images. */
      '.cable{left:calc(50% - var(--u));bottom:calc(100% + var(--u)*16);width:calc(var(--u)*2);height:100vh;background:repeating-linear-gradient(#8d91cc 0 calc(var(--u)*2),#4a4f8a 0 calc(var(--u)*3))}' +
      '.pince{left:50%;top:calc(var(--u)*-17);width:0;height:0}' +
      '.tete{left:calc(var(--u)*-9)}.tete .m{fill:#ff5ccf}.tete .a{fill:#a8268a}' +
      '.bras{position:absolute;left:0;top:calc(var(--u)*7);animation:serre .27s .06s steps(3) backwards}.bras .m{fill:#c9ccf5}.bras .a{fill:#6d72b4}' +
      '.cote{position:absolute;transform:scaleX(-1)}' +
      '@keyframes serre{from{transform:translate(calc(var(--u)*6),calc(var(--u)*-3))}}' +

      /* Le cadre du joueur : quatre coins qui claquent, puis battent. */
      '.cadre{inset:calc(var(--u)*-5) calc(var(--u)*-8);animation:claque .24s .12s steps(3) backwards,bat .9s .4s steps(1) infinite}' +
      '.cadre i{position:absolute;left:0;top:0;width:calc(var(--u)*6);height:calc(var(--u)*6);border:solid #ffd23f;border-width:var(--u) 0 0 var(--u)}' +
      '.cadre i:nth-child(2n){left:auto;right:0;border-width:var(--u) var(--u) 0 0}.cadre i:nth-child(n+3){top:auto;bottom:0;border-width:0 0 var(--u) var(--u)}.cadre i:nth-child(4){border-width:0 var(--u) var(--u) 0}' +
      '@keyframes claque{from{transform:scale(1.5);opacity:0}}' +
      '@keyframes bat{50%{transform:scale(1.045,1.033)}}' +
      /* L'éclat de la prise : huit pixels qui sautent, une fois. */
      '.choc{left:50%;top:0;width:var(--u);height:var(--u);opacity:0;color:#ffd23f;box-shadow:' +
        [[-30, 2], [-33, 8], [-31, 14], [-28, -4], [29, 2], [32, 8], [30, 14], [27, -4]].map(function (p) { return 'calc(var(--u)*' + p[0] + ') calc(var(--u)*' + p[1] + ')'; }).join() + ';animation:choc .3s .3s steps(3)}' +
      '@keyframes choc{from{opacity:1}to{opacity:1;transform:scale(1.35)}}' +

      /* Le pupitre : les mots, et la barre de chargement. Ni gras ni ligature : la police en pixels n'en a pas. */
      '.pupitre{position:relative;display:grid;justify-items:center;padding:18px 8px max(26px,3.4svh);background:linear-gradient(#ff5ccf 0 3px,#07080f 0 6px,#2c2152 0,#1c1533 60%,#100c20);font-family:var(--f-ui,monospace);font-weight:400;font-synthesis:none;font-variant-ligatures:none}' +
      'strong{font-weight:400;font-size:32px;line-height:38px;color:#ffd23f;white-space:nowrap}' +
      'span{margin-top:4px;font-size:18px;line-height:24px;color:var(--ink,#f4f0ff)}' +
      '@media (min-width:380px){strong{font-size:36px;line-height:42px}}' +
      '.barre{position:relative;width:calc(var(--u)*' + (CRANS * 5 + 1) + ');height:calc(var(--u)*5);margin:14px 0 4px;overflow:hidden;background:#07080f;box-shadow:0 -2px #c3bde6,0 2px #c3bde6,-2px 0 #c3bde6,2px 0 #c3bde6}' +
      '.barre>*{position:absolute;top:var(--u);bottom:var(--u);left:var(--u)}' +
      '.barre b{width:calc(var(--u)*' + CRANS * 5 + ');background:repeating-linear-gradient(90deg,#52e5ff 0 calc(var(--u)*4),transparent 0 calc(var(--u)*5));clip-path:inset(0 calc(100% - var(--lu,0)*100%) 0 0)}' +
      '@supports (width:round(1px,1px)){.barre b{clip-path:inset(0 calc(100% - round(var(--lu,0)*' + CRANS + ',1)*' + (100 / CRANS).toFixed(4) + '%) 0 0)}}' +
      '.barre i{width:calc(var(--u)*4);background:#f4f0ff;animation:court 1.08s steps(' + CRANS + ') infinite}' +
      '@keyframes court{to{transform:translateX(calc(var(--u)*' + CRANS * 5 + '))}}' +

      /* Reconnue : la carte se retourne — la vraie arrive par-dessus —, la pince remonte, les mots s'éteignent. */
      ':host([data-phase="trouvee"]) *,:host([data-phase="trouvee"]) *::before{animation:none}' +
      ':host([data-phase="trouvee"]) .carte{transform:scaleX(0);transition:transform .16s steps(4)}' +
      ':host([data-phase="trouvee"]) :is(.pince,.cable){transform:translateY(-70vh);transition:transform .24s steps(6)}' +
      ':host([data-phase="trouvee"]) .bras{transform:translate(calc(var(--u)*6),calc(var(--u)*-3));transition:transform .08s steps(2)}' +
      ':host([data-phase="trouvee"]) :is(strong,span,.barre){opacity:0;transition:opacity .2s steps(3)}' +
      ':host([data-phase="trouvee"]) :is(.trait,.cadre,.barre i){opacity:0}' +

      /* Rien : la pince s'ouvre, la carte tombe derrière les lots, la pince fait non. */
      ':host([data-phase="rien"]) :is(.trait,.lecture,.cadre,.choc,.barre i){opacity:0;animation:none}' +
      ':host([data-phase="rien"]) .bras{transform:translate(calc(var(--u)*6),calc(var(--u)*-3));animation:none;transition:transform .09s steps(3)}' +
      ':host([data-phase="rien"]) .carte{animation:lache .3s .07s steps(7) forwards}' +
      ':host([data-phase="rien"]) .pince{animation:non .4s steps(1)}' +
      ':host([data-phase="rien"]) .barre b{background:repeating-linear-gradient(90deg,#ff5470 0 calc(var(--u)*4),transparent 0 calc(var(--u)*5))}' +
      '@keyframes lache{to{transform:translateY(100vh)}}' +
      '@keyframes non{20%,60%{transform:translateX(calc(var(--u)*-3))}40%,80%{transform:translateX(calc(var(--u)*3))}100%{transform:none}}' +

      '@media (prefers-reduced-motion:reduce){*,*::before{animation:none!important;transition:none!important}.lecture{transform:translateY(-46.667%)}.lecture>div{transform:translateY(46.667%)}.trait{transform:translateY(calc(var(--u)*24))}.barre i{opacity:0}:host([data-phase="rien"]) .carte{opacity:0}}'
  };
})();
