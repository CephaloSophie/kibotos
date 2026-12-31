/* Kibôtos · Craft — l'écran d'analyse du lecteur de cartes (kb/lecteur.js, « Le rideau »).
   La carte est posée sur la table de coupe ; un tampon s'abat : prise, on peut relâcher. Une loupe
   de laiton la parcourt et grossit vraiment sa broderie ; à côté, le crayon coche la fiche à mesure
   que les images se lisent (--lu). Reconnue, elle s'envole du tapis ; sinon, tout s'efface. */
(function () {
  'use strict';

  var CASES = 6, GROSSI = 1.75;

  /* Le dos de la carte, au point de croix : un coffre, κιβωτός. b : fil bleu, r : rouge, m : moutarde. */
  var BRODERIE = [
    'bbbbbbbbbbbbbbbbbbb',
    'b.................b',
    'b..r.....r.....r..b',
    'b.rmr.b.rmr.b.rmr.b',
    'b..r.....r.....r..b',
    'b.................b',
    'b.b.b.b.b.b.b.b.b.b',
    'b.................b',
    'b.................b',
    'b....bbbbbbbbb....b',
    'b...bmmmmmmmmmb...b',
    'b..bmmmmmmmmmmmb..b',
    'b..bbbbbrrrbbbbb..b',
    'b..bmmmbrmrbmmmb..b',
    'b..bmmmbrrrbmmmb..b',
    'b..bmmmmbbbmmmmb..b',
    'b..bmmmmmmmmmmmb..b',
    'b..bbbbbbbbbbbbb..b',
    'b.................b',
    'b.................b',
    'b.b.b.b.b.b.b.b.b.b',
    'b.................b',
    'b..r.....r.....r..b',
    'b.rmr.b.rmr.b.rmr.b',
    'b..r.....r.....r..b',
    'b.................b',
    'bbbbbbbbbbbbbbbbbbb'
  ];
  function points(fil) {
    var d = '';
    BRODERIE.forEach(function (rang, y) {
      for (var x = 0; x < rang.length; x += 1) if (rang[x] === fil) d += 'M' + (3.5 + x * 3) + ' ' + (4 + y * 3) + 'l2 2m0-2l-2 2';
    });
    return '<path class="fil-' + fil + '" d="' + d + '"/>';
  }
  /** Le dos, marque du tampon comprise. Dessiné deux fois : sur la table, et sous le verre de la loupe. */
  function dos() {
    return '<svg class="dos" viewBox="0 0 63 88">' + points('b') + points('m') + points('r') +
      '<g class="marque"><g transform="translate(43 66) rotate(-14)" filter="url(#bave)"><circle r="13.4"/><circle class="fin" r="10.8"/><path d="M-5.6.4-1.6 4.8 6.2-4.6"/></g></g></svg>';
  }
  function cases() {
    var h = '';
    for (var i = 0; i < CASES; i += 1) h += '<i style="--i:' + i + '"><svg viewBox="0 0 20 20"><path d="M3.5 10.5 8.4 16 18.5 1.5"/></svg></i>';
    return h;
  }
  var TAMPON = '<svg class="tampon" viewBox="0 0 80 104">' +
    '<path class="bois" d="M40 2c11 0 18 7 18 16 0 8-7 12-8 20-1 9 1 17 9 24H21c8-7 10-15 9-24-1-8-8-12-8-20C22 9 29 2 40 2z"/>' +
    '<path class="reflet" d="M31 11c-3 4-2 9 1 13M35 42c0 7-1 12-4 16"/>' +
    '<path class="bois" d="M10 62h60a5 5 0 0 1 5 5v19H5V67a5 5 0 0 1 5-5z"/><path class="reflet" d="M11 68h58"/>' +
    '<path class="laiton" d="M5 84h70v6H5z"/><path class="gomme" d="M8 90h64v9a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z"/></svg>';
  /** Il est couché vers la droite, sa mine à l'origine : c'est elle qui suit les cases. */
  var CRAYON = '<svg class="crayon" viewBox="0 0 150 30"><path class="taille" d="M0 15 24 4v22z"/><path class="mine" d="m0 15 8-3.7v7.4z"/>' +
    '<path class="vernis" d="M24 4h126v22H24l4-5.5-4-5.5 4-5.5z"/><path class="arete" d="M26 11h124M26 19h124"/></svg>';

  window.KBAnalyse = {
    html:
      '<svg width="0" height="0"><filter id="bave" x="-10%" y="-10%" width="120%" height="120%">' +
        '<feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="g"/><feDisplacementMap in="SourceGraphic" in2="g" scale="1.1"/></filter></svg>' +
      '<div class="tapis">' +
        '<i class="chute chute-1"></i><i class="chute chute-2"></i><i class="chute chute-3"></i>' +
        '<div class="scene">' +
          '<div class="coupe"></div>' +
          '<div class="fiche">' + cases() + '<div class="main-droite">' + CRAYON + '</div></div>' +
          '<div class="carte">' + dos() + '</div>' +
          TAMPON +
          '<div class="loupe"><div class="course"><i class="manche"></i><div class="verre"><div class="vue">' + dos() + '</div></div><i class="cercle"></i></div></div>' +
        '</div>' +
        '<p class="mots"><strong data-mot="relachez"></strong><br><span data-mot="analyse"></span></p>' +
      '</div>',

    style:
      ':host{--c:min(50vw,29svh,224px);background:#3E6350;color:var(--encre);text-align:center}' +
      /* La table de coupe : un carreau, un trait plus fort tous les cinq. */
      '.tapis{--u:calc(var(--c)/8);--trait:rgba(246,239,224,.13);--fort:rgba(246,239,224,.3);position:absolute;inset:0;overflow:hidden;display:grid;grid-template-rows:1fr auto;justify-items:center;' +
        'background:linear-gradient(90deg,var(--fort) 1.5px,transparent 1.5px) 50% 0/calc(var(--u)*5) 100%,linear-gradient(var(--fort) 1.5px,transparent 1.5px) 0 50%/100% calc(var(--u)*5),' +
        'linear-gradient(90deg,var(--trait) 1px,transparent 1px) 50% 0/var(--u) 100%,linear-gradient(var(--trait) 1px,transparent 1px) 0 50%/100% var(--u),' +
        'radial-gradient(90% 60% at 50% 38%,#4C7660,#34564A)}' +
      'svg{display:block;overflow:visible;fill:none;stroke-linecap:round;stroke-linejoin:round}' +

      '.scene{position:relative;align-self:center;width:var(--c);aspect-ratio:63/88;margin-top:52px;left:calc(var(--c)*-.13);transform:rotate(-3deg)}' +
      '.scene>*{position:absolute}' +
      '.coupe{inset:-9px;border:1.5px dashed rgba(246,239,224,.7);border-radius:10px}' +
      '.carte{inset:0}' +
      '.dos{width:100%;height:100%;border-radius:calc(var(--c)*.045);background:var(--grain-papier),#FBF4E4;box-shadow:inset 0 0 0 1px rgba(34,26,20,.3)}' +
      '.carte .dos{box-shadow:inset 0 0 0 1px rgba(34,26,20,.3),0 1px 0 #cdbfa2,2px 9px 16px rgba(10,28,20,.5)}' +
      '.dos path{stroke-width:.95}.fil-b{stroke:#3E6587}.fil-m{stroke:#D49B2C}.fil-r{stroke:#C24B36}' +
      '.marque{stroke:var(--tampon)}.marque circle{stroke-width:1.9}.marque .fin{stroke-width:.7}.marque path{stroke-width:3.6}' +

      /* Le tampon frappe quand le rideau finit de tomber, avec le déclic ; la carte plie sous le coup. */
      '.carte{animation:pose .56s ease-out backwards}.marque{animation:encre .01s .34s backwards}' +
      '@keyframes pose{0%{transform:translateY(-4%) rotate(2deg) scale(1.05)}40%,60%{transform:none}68%{transform:rotate(.8deg) scale(.965)}}' +
      '@keyframes encre{from{opacity:0}}' +
      '.tampon{width:52%;left:42.5%;top:33%;opacity:0;transform-origin:50% 100%;animation:frappe .8s linear}' +
      '@keyframes frappe{0%{opacity:1;transform:translate(22%,-78%) rotate(16deg);animation-timing-function:cubic-bezier(.6,0,.9,.5)}42%{opacity:1;transform:none}48%{transform:scale(1.05,.93)}56%{opacity:1;transform:none;animation-timing-function:cubic-bezier(.4,0,.8,.6)}100%{opacity:0;transform:translate(46%,-96%) rotate(20deg)}}' +
      '.bois{fill:#A9703F;stroke:#4A2D16;stroke-width:2.2}.reflet{stroke:#DDAE78;stroke-width:3}.laiton{fill:#D9A93F;stroke:#4A2D16;stroke-width:2}.gomme{fill:var(--tampon);stroke:#4A1610;stroke-width:2}' +

      /* La loupe : le verre et la vue qu'il contient avancent en sens contraires, l'un de x, l'autre de
         GROSSI fois x. Ce qui passe sous le verre est donc toujours ce que la carte porte à cet endroit. */
      '.loupe{--l:calc(var(--c)*.6);left:50%;top:50%;width:var(--l);height:var(--l);margin:calc(var(--l)*-.5) 0 0 calc(var(--l)*-.5);animation:entre .34s .56s cubic-bezier(.2,.8,.3,1) backwards}' +
      '@keyframes entre{from{opacity:0;transform:translate(-70%,46%) rotate(-14deg)}}' +
      '.course,.vue{--x:-.2;--y:-.3}' +
      '.course{position:absolute;inset:0;transform:translate(calc(var(--c)*var(--x)),calc(var(--c)*var(--y)));animation:course 3.6s .56s ease-in-out infinite backwards}' +
      '.vue{position:absolute;width:var(--c);aspect-ratio:63/88;left:50%;top:50%;margin:calc(var(--c)*-.698) 0 0 calc(var(--c)*-.5);transform:translate(calc(var(--c)*var(--x)*-' + GROSSI + '),calc(var(--c)*var(--y)*-' + GROSSI + ')) scale(' + GROSSI + ');animation:vue 3.6s .56s ease-in-out infinite backwards}' +
      parcours() +
      '.verre{position:absolute;inset:0;border-radius:50%;overflow:hidden;background:#4C7660}' +
      '.cercle{position:absolute;inset:-2px;border-radius:50%;border:calc(var(--c)*.04) solid #D9A93F;' +
        'background:radial-gradient(circle at 32% 26%,rgba(255,255,255,.75),rgba(255,255,255,0) 24%),radial-gradient(circle,transparent 58%,rgba(20,40,30,.3) 72%);' +
        'box-shadow:0 0 0 1.5px #4A2D16,inset 0 0 0 1.5px #4A2D16,inset 3px 5px 9px rgba(20,30,20,.4),4px 12px 16px rgba(10,28,20,.42)}' +
      '.manche{position:absolute;left:50%;top:50%;width:calc(var(--c)*.095);height:calc(var(--l)*1.36);margin-left:calc(var(--c)*-.0475);border-radius:3px 3px 8px 8px;transform-origin:50% 0;transform:rotate(42deg);' +
        'background:linear-gradient(90deg,rgba(255,226,180,.5) 18%,transparent 42%,rgba(40,20,5,.35)),linear-gradient(#D9A93F 0 66%,#4A2D16 66% 67.5%,#A9703F 67.5%);box-shadow:0 0 0 1.5px #4A2D16,6px 6px 12px rgba(10,28,20,.35)}' +

      /* La fiche glissée sous la carte : une case cochée par sixième lu. La mine attend devant la suivante. */
      '.fiche{left:88%;top:9%;width:36%;height:80%;padding:7% 0;border-radius:2px;transform:rotate(4deg);display:grid;justify-items:center;padding-left:9%;background:var(--grain-papier),repeating-linear-gradient(transparent 0 calc(100%/7 - 1px),rgba(62,101,135,.4) 0 calc(100%/7)),var(--bristol);box-shadow:0 0 0 1px rgba(34,26,20,.25),2px 7px 12px rgba(10,28,20,.42)}' +
      '.fiche i{position:relative;align-self:center;width:calc(var(--c)*.105);aspect-ratio:1;border:1.6px solid var(--encre);border-radius:2px;background:var(--bristol)}' +
      '.fiche i svg{position:absolute;left:4%;top:-34%;width:130%;stroke:#3B3632;stroke-width:3.4;opacity:clamp(0,calc((var(--lu,0)*' + CASES + ' - var(--i) - .5)*99),1);transition:opacity .12s}' +
      '.main-droite{position:absolute;left:0;top:0;width:100%;height:100%;transform:translateY(calc(var(--lu,0)*82%));transition:transform .25s cubic-bezier(.3,.7,.3,1)}' +
      '.crayon{position:absolute;left:78%;top:4%;width:calc(var(--c)*.92);transform-origin:0 50%;transform:rotate(24deg);filter:drop-shadow(3px 7px 4px rgba(10,28,20,.4))}' +
      '.taille{fill:#EBCB98;stroke:#4A2D16;stroke-width:1.5}.mine{fill:#3B3632}.vernis{fill:var(--corail);stroke:#4A2D16;stroke-width:1.5}.arete{stroke:rgba(74,45,22,.4);stroke-width:1.5}' +

      /* Des chutes de papier, au bord : le tapis d'un atelier qui sert. */
      '.chute{position:absolute;box-shadow:1px 3px 6px rgba(10,28,20,.35)}' +
      '.chute-1{right:-22px;top:26px;width:104px;height:58px;background:var(--grain-papier),var(--ciel);transform:rotate(24deg)}' +
      '.chute-2{right:34px;top:-26px;width:64px;height:64px;background:var(--grain-papier),var(--moutarde);transform:rotate(-12deg)}' +
      '.chute-3{left:-34px;bottom:-14px;width:96px;height:64px;background:var(--grain-papier),var(--lilas);transform:rotate(-20deg)}' +

      '.mots{position:relative;margin:0;padding:0 12px clamp(34px,9svh,104px)}.mots br{display:none}' +
      'strong,span{display:block;width:max-content;margin:0 auto}' +
      'strong{padding:9px 20px 10px;font:800 clamp(26px,7.8vw,33px)/1.1 var(--f-texte);letter-spacing:-.02em;background:var(--grain-papier),var(--moutarde);clip-path:var(--dechire);transform:rotate(-1.5deg)}' +
      'span{margin-top:10px;padding:8px 14px 5px;font:400 16.5px/1.2 var(--f-machine);background:var(--bristol);box-shadow:0 0 0 1.5px var(--encre)}' +

      /* Trouvée : la carte s'envole, chacun range ses outils ; il reste le trait de coupe. */
      ':host([data-phase="trouvee"]) :is(.course,.vue),:host([data-phase="rien"]) :is(.course,.vue){animation-play-state:paused}' +
      ':host([data-phase="trouvee"]) .tampon,:host([data-phase="rien"]) .tampon{animation:none}' +
      ':host([data-phase="trouvee"]) :is(.carte,.loupe,.fiche,.mots){animation:none;opacity:0;transition:opacity .22s ease-in,transform .25s ease-in}' +
      ':host([data-phase="trouvee"]) .carte{transform:translateY(-14%) scale(1.25) rotate(3deg)}' +
      ':host([data-phase="trouvee"]) .loupe{transform:translate(-60%,40%) rotate(-10deg)}' +
      ':host([data-phase="trouvee"]) .fiche{transform:translateX(70%) rotate(9deg)}' +

      /* Rien : la carte fait non ; la marque et les coches s'effacent, la loupe se retire. */
      ':host([data-phase="rien"]) .carte{animation:non .42s ease-in-out}' +
      '@keyframes non{18%{transform:translateX(-8%) rotate(-3deg)}46%{transform:translateX(7%) rotate(2.5deg)}74%{transform:translateX(-4%) rotate(-1deg)}}' +
      ':host([data-phase="rien"]) .marque{animation:none;opacity:0;transition:opacity .2s}' +
      ':host([data-phase="rien"]) .fiche i svg{opacity:0;transition:opacity .2s}' +
      ':host([data-phase="rien"]) .loupe{animation:none;opacity:0;transform:translate(-60%,40%) rotate(-10deg);transition:opacity .2s,transform .3s ease-in}' +

      '@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}'
  };

  /** Le chemin de la loupe, en part de la largeur de la carte : elle lit de gauche à droite, de haut en bas. */
  function parcours() {
    var chemin = [[0, -0.2, -0.42], [22, 0.22, -0.4], [40, 0.16, -0.02], [58, -0.2, 0.04], [74, -0.1, 0.4], [88, 0.2, 0.36], [100, -0.2, -0.42]];
    function image(nom, k, suite) {
      return '@keyframes ' + nom + '{' + chemin.map(function (p) {
        return p[0] + '%{transform:translate(calc(var(--c)*' + (p[1] * k).toFixed(3) + '),calc(var(--c)*' + (p[2] * k).toFixed(3) + '))' + suite + '}';
      }).join('') + '}';
    }
    return image('course', 1, '') + image('vue', -GROSSI, ' scale(' + GROSSI + ')');
  }
})();
