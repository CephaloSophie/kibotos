/* Kibôtos · Mer — l'écran d'analyse du lecteur de cartes (kb/lecteur.js, « Le rideau »).
   La mer en coupe : la carte tombe à l'eau et s'arrête dans le faisceau du sonar de l'arche.
   À chaque image lue (--lu), la sonde de la bouée descend et la carte s'éclaire jusqu'à la même
   hauteur. Reconnue, elle remonte vers la lumière ; sinon le sonar s'éteint, et elle coule. */
(function () {
  'use strict';

  /** Une crête qui se répète tous les 120 : la faire glisser d'un motif boucle sans couture. Son eau se fond dans celle du dessous. */
  function vague(classe, eau) {
    var crete = 'M-120 12';
    for (var i = 0; i < 10; i += 1) crete += 'q30-14 60 0t60 0';
    return '<svg class="vague ' + classe + '" viewBox="0 0 960 60"><linearGradient id="' + classe + '" gradientUnits="userSpaceOnUse" x1="0" y1="18" x2="0" y2="46"><stop stop-color="' + eau + '"/><stop offset="1" stop-color="' + eau + '" stop-opacity="0"/></linearGradient>' +
      '<path fill="url(#' + classe + ')" d="' + crete + 'V48H-120Z"/><path class="ecume" d="' + crete + '"/></svg>';
  }

  /** Le dos de la carte, l'arche sur ses lames : dessiné deux fois, dans l'ombre et sous le sonar. */
  function dos(classe) {
    return '<svg class="dos ' + classe + '" viewBox="0 0 63 88"><rect class="fond" width="63" height="88"/>' +
      '<rect x="3.5" y="3.5" width="56" height="81" rx="3"/>' +
      '<g class="fin"><rect x="6" y="6" width="51" height="76" rx="1.6"/><path d="M6 15 15 6M48 6l9 9M6 73l9 9M48 82l9-9"/>' +
      '<circle cx="31.5" cy="43" r="21"/><path d="M13 53q4-3 8 0t8 0 8 0 8 0 5 0M16.5 57.5q4-3 8 0t8 0 8 0 6 0M22 62q3-2 6 0t6 0 7 0"/></g>' +
      '<path d="M19 43h25l-3.6 7.5H22.6zM25 43v-6h13v6M23 37l8.5-6L40 37zM31.5 31v-6l5 2-5 2"/></svg>';
  }

  /** La bouée et sa ligne de sonde : une marque par cran, plus longue une fois sur quatre. */
  function crans() {
    var d = '';
    for (var i = 0; i <= 16; i += 1) d += 'M10 ' + (4 + i * 12) + 'h' + (i % 4 ? 5 : 10);
    return d;
  }

  // Place, taille, durée et avance de chaque bulle : rangées au hasard, mais les mêmes à chaque prise.
  var BULLES = [[-44, 9, 2.6, 0], [-30, 5, 1.9, 1.1], [-12, 7, 2.3, .5], [8, 4, 1.7, 1.4], [22, 10, 2.8, 1.8], [37, 6, 2.1, .2], [50, 4, 2.4, 1]].map(function (b) {
    return '<i style="--x:' + b[0] + ';width:' + b[1] + 'px;height:' + b[1] + 'px;animation-duration:' + b[2] + 's;animation-delay:-' + b[3] + 's"></i>';
  }).join('');
  var ARCS = [0, 1, 2, 3].map(function (i) { return '<path style="--i:' + i + '" d="M8 285A300 300 0 0 0 192 285"/>'; }).join('');

  window.KBAnalyse = {
    html:
      '<div class="mer">' +
        '<div class="rais"></div>' +
        vague('vague--loin', '#4FB4C4') +
        '<svg class="arche" viewBox="0 0 120 84"><path class="mat" d="M60 30V8"/><path class="fanion" d="M61 8l17 5-17 6z"/><path class="toit" d="M34 34l26-13 26 13z"/><path class="cabine" d="M40 34h40v18H40z"/><path class="hublots" d="M50 43h.1M60 43h.1M70 43h.1"/><path class="coque" d="M8 50h104c-3 16-11 28-22 31H30C19 78 11 66 8 50z"/><path class="lisse" d="M10 56h100"/></svg>' +
        '<div class="sonar"><div class="cone"></div><svg class="arcs" viewBox="0 0 200 300">' + ARCS + '</svg></div>' +
        '<div class="sonde"><svg class="ligne" viewBox="0 0 20 200" preserveAspectRatio="none"><path d="M10 0v200"/><path d="' + crans() + '"/></svg><div class="course"><i class="plomb"></i></div><i class="bouee"></i></div>' +
        '<div class="gerbe"><i></i><i></i><i></i><i></i><i></i><b></b></div>' +
        '<div class="chute"><div class="derive"><div class="carte">' + dos('dos--ombre') +
          '<div class="lue"><div class="contre">' + dos('dos--clair') + '</div></div><div class="balai"></div></div>' +
          '<div class="bulles">' + BULLES + '</div></div></div>' +
        vague('vague--pres', '#15839C') +
        '<svg class="fonds" viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice">' +
          '<path class="algue" d="M20 200c-14-34 12-52 0-84s8-44 2-66M384 200c14-34-12-50 0-80s-10-36-2-62"/>' +
          '<path class="dune" d="M0 200v-58c40-22 70-16 112 4s86 30 138 14 96-46 150-34v74z"/></svg>' +
        '<p class="mots"><strong data-mot="relachez"></strong><span data-mot="analyse"></span></p>' +
      '</div>',

    style:
      ':host{--large:min(41vw,22svh,176px);--arche:min(31vw,136px);--surface:clamp(112px,19svh,176px);--centre:calc(var(--surface) + (100svh - var(--surface) - var(--pied))*.5);--pied:clamp(150px,24svh,214px);background:#04213D;color:#F3FBF9;text-align:center}' +
      '.mer{position:absolute;inset:0;overflow:hidden;background:linear-gradient(180deg,#F1FCF9,#BDEDE7 var(--surface),#15839C var(--surface),#15839C calc(var(--surface) + 20px),#0B5A7E 40%,#063858 62%,#031A33 82%,#020F24)}' +
      '.mer>*{position:absolute}' +
      'svg{display:block;overflow:visible;fill:none;stroke-linecap:round;stroke-linejoin:round}' +

      /* La surface : deux houles, l'arche entre les deux. */
      '.vague{left:0;top:calc(var(--surface) - 12px);width:960px;height:60px;animation:houle 3.6s linear infinite}' +
      '.ecume{stroke:#F3FBF9;stroke-width:3}' +
      '.vague--loin{top:calc(var(--surface) - 21px);animation-duration:5.8s;animation-direction:reverse}.vague--loin .ecume{stroke:rgba(255,255,255,.7);stroke-width:2}' +
      '@keyframes houle{to{transform:translateX(-120px)}}' +
      '.arche{left:50%;top:calc(var(--surface) - var(--arche)*.64);width:var(--arche);margin-left:calc(var(--arche)/-2);transform-origin:50% 80%;animation:tangue 3.2s ease-in-out infinite alternate}' +
      '.coque{fill:#7A4E2C}.lisse{stroke:#F1DDB2;stroke-width:3.5}.cabine{fill:#F6EEE6}.toit{fill:#8C3B2A}.mat{stroke:#4E3719;stroke-width:3}.fanion{fill:#FF7A62}.hublots{stroke:#0B5A7E;stroke-width:6.5}' +
      '@keyframes tangue{from{transform:rotate(-4deg)}to{transform:rotate(4deg) translateY(2px)}}' +
      '.rais{left:-20%;right:-20%;top:var(--surface);height:46%;background:repeating-linear-gradient(101deg,transparent 0 30px,rgba(214,250,246,.17) 52px,transparent 78px 128px);-webkit-mask:linear-gradient(transparent,#000 20%,transparent);mask:linear-gradient(transparent,#000 20%,transparent)}' +

      /* Le sonar part de la quille ; ses ondes grandissent en descendant, comme un cône. */
      '.sonar{left:50%;top:calc(var(--surface) + 6px);width:calc(var(--large)*2.1);height:calc(var(--centre) - var(--surface) + var(--large)*.95);margin-left:calc(var(--large)*-1.05);transform-origin:50% 0;animation:tangue-sonar 3.2s ease-in-out infinite alternate}' +
      '.cone{position:absolute;inset:0;clip-path:polygon(47% 0,53% 0,100% 100%,0 100%);background:linear-gradient(180deg,rgba(190,255,246,.75),rgba(126,240,226,.36) 55%,rgba(126,240,226,0))}' +
      '.arcs{position:absolute;left:0;top:0;width:100%;height:100%;stroke:#C9FFF7;stroke-width:4}' +
      '.arcs path{transform-origin:100px 0;animation:onde 2.4s linear infinite;animation-delay:calc(var(--i)*-.6s)}' +
      '@keyframes onde{0%{transform:scale(.08);opacity:0}14%{opacity:.95}70%{opacity:.6}100%{transform:scale(1);opacity:0}}' +
      '@keyframes tangue-sonar{from{transform:rotate(1.6deg)}to{transform:rotate(-1.6deg)}}' +

      /* La sonde : la bouée, la ligne graduée, et le plomb à la hauteur de ce qui est lu. */
      '.sonde{left:87%;top:calc(var(--surface) - 6px);width:0;height:calc(var(--centre) - var(--surface) + var(--large)*.698 + 6px)}' +
      '.ligne{position:absolute;left:-10px;top:0;width:20px;height:100%;stroke:#CFF3F1;stroke-width:1.6;opacity:.85}' +
      '.bouee{position:absolute;left:-17px;top:-13px;width:34px;height:34px;border-radius:50%;background:radial-gradient(circle,#0E6A86 0 6px,transparent 6.5px),repeating-conic-gradient(from 22deg,#FF7A62 0 45deg,#FFF6F0 0 90deg);box-shadow:inset 0 -2px 3px rgba(80,20,10,.35)}' +
      '.course{position:absolute;left:0;top:calc(100% - var(--large)*1.397);bottom:0;width:0;transform:translateY(calc((var(--lu,0) - 1)*100%));transition:transform .5s cubic-bezier(.3,.8,.3,1)}' +
      '.plomb{position:absolute;left:-9px;bottom:-12px;width:18px;height:24px;border-radius:9px 9px 9px 9px/7px 7px 17px 17px;background:linear-gradient(100deg,#FFB9A8,#FF7A62 45%,#C4452F)}' +

      /* La carte : elle tombe, l'eau jaillit, puis elle se balance dans le faisceau. */
      '.chute{left:50%;top:var(--centre);width:var(--large);aspect-ratio:63/88;margin:calc(var(--large)*-.698) 0 0 calc(var(--large)*-.5);animation:chute .66s cubic-bezier(.35,.1,.25,1) backwards}' +
      '@keyframes chute{0%{transform:translateY(calc(-1*var(--centre) + var(--large)*.35)) rotate(-16deg) scale(1.12)}38%{transform:translateY(calc(var(--surface) - var(--centre))) rotate(-10deg) scale(1.08)}100%{transform:none}}' +
      '.derive{position:relative;width:100%;height:100%;animation:derive 3.4s .5s ease-in-out infinite}' +
      '@keyframes derive{0%,100%{transform:none}28%{transform:translate(3%,1.5%) rotate(2.4deg)}74%{transform:translate(-3%,-1.5%) rotate(-2.4deg)}}' +
      '.carte{position:absolute;inset:0;overflow:hidden;border-radius:calc(var(--large)*.055);box-shadow:0 0 0 2px #D2B07A,0 18px 26px -8px rgba(0,10,26,.8)}' +
      '.dos{width:100%;height:100%;stroke-width:1.5}.fin{stroke-width:.8}' +
      '.dos--ombre{stroke:#8FA9B4}.dos--ombre .fond{fill:#0A3452}' +
      '.dos--clair{stroke:#FFF3D6}.dos--clair .fond{fill:#127A92}' +
      '.lue,.contre{position:absolute;inset:0;transition:transform .5s cubic-bezier(.3,.8,.3,1)}' +
      '.lue{overflow:hidden;transform:translateY(calc((var(--lu,0) - 1)*100%))}.contre{transform:translateY(calc((1 - var(--lu,0))*100%))}' +
      '.balai{position:absolute;inset:0;background:linear-gradient(0deg,#E9FFFB 0 2px,rgba(126,240,226,.5) 2.5px,rgba(126,240,226,0) 30%);animation:balaie 1.5s .55s cubic-bezier(.45,0,.55,1) infinite backwards}' +
      '@keyframes balaie{0%{transform:translateY(-100%)}86%,100%{transform:translateY(31%)}}' +

      '.bulles{position:absolute;left:50%;top:12%}' +
      '.bulles i{position:absolute;left:calc(var(--x)*var(--large)/100);border-radius:50%;border:1.4px solid rgba(243,251,249,.9);background:radial-gradient(circle at 34% 30%,rgba(255,255,255,.9),rgba(255,255,255,.12) 45%);animation:monte 2s ease-in infinite}' +
      '@keyframes monte{0%{transform:translateY(calc(var(--large)*.7)) scale(.5);opacity:0}18%{opacity:1}80%{opacity:.8}100%{transform:translate(6px,calc(var(--large)*-.95)) scale(1.1);opacity:0}}' +

      '.gerbe{left:50%;top:var(--surface)}' +
      '.gerbe i{position:absolute;left:-6px;bottom:-6px;width:13px;height:30px;border-radius:50%/70% 70% 30% 30%;background:#F3FBF9;opacity:0;animation:jaillit .62s .2s cubic-bezier(.15,.7,.5,1)}' +
      '.gerbe i:nth-child(1){--dx:-112px;--dy:-40px;--r:-58deg}.gerbe i:nth-child(2){--dx:-66px;--dy:-74px;--r:-30deg}.gerbe i:nth-child(3){--dx:4px;--dy:-84px;--r:2deg}.gerbe i:nth-child(4){--dx:68px;--dy:-70px;--r:32deg}.gerbe i:nth-child(5){--dx:114px;--dy:-38px;--r:60deg}' +
      '@keyframes jaillit{0%{transform:none;opacity:1}60%{opacity:1}100%{transform:translate(var(--dx),var(--dy)) rotate(var(--r)) scale(.5);opacity:0}}' +
      '.gerbe b{position:absolute;left:-80px;top:-12px;width:160px;height:24px;border-radius:50%;border:3px solid #F3FBF9;opacity:0;animation:rond .7s .2s ease-out}' +
      '@keyframes rond{0%{transform:scale(.3);opacity:1}100%{transform:scale(1.7);opacity:0}}' +

      '.fonds{left:0;bottom:0;width:100%}.dune{fill:#020C1E}.algue{stroke:#0B4A5E;stroke-width:9}' +
      '.mots{left:0;right:0;bottom:0;margin:0;padding:0 14px clamp(38px,8svh,84px)}' +
      'strong{display:block;font:400 clamp(31px,9.3vw,42px)/1.05 "DM Serif Display",Georgia,serif}' +
      '.mots span{display:block;margin-top:10px;font:600 15.5px/1.3 "Sora",system-ui,sans-serif;color:#BFE6EE}' +

      /* Trouvée et rien : tout ce qui tournait s'arrête où il est. */
      ':host(:not([data-phase="analyse"])) *{animation-play-state:paused}' +
      ':host([data-phase="trouvee"]) :is(.chute,.sonar,.mots,.sonde){transition:opacity .22s ease-in,transform .26s ease-in;opacity:0}' +
      ':host([data-phase="trouvee"]) .chute{transform:translateY(-24%) scale(1.22)}' +
      ':host(:not([data-phase="analyse"])) :is(.gerbe,.balai){visibility:hidden}' +
      ':host([data-phase="trouvee"]) :is(.lue,.contre,.course){transition:none}' +
      ':host([data-phase="rien"]) .chute{animation:coule .42s ease-in forwards;animation-play-state:running}' +
      ':host([data-phase="rien"]) :is(.sonar,.lue){transition:opacity .2s;opacity:0}' +
      '@keyframes coule{18%{transform:translateX(-9%) rotate(-4deg)}40%{transform:translateX(8%) rotate(4deg);opacity:1}58%{transform:translateX(-3%) rotate(-2deg);opacity:1}100%{transform:translateY(46%) rotate(9deg) scale(.86);opacity:0}}' +

      '@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}.gerbe,.balai{display:none}' +
        '.arcs path{transform:scale(calc(.34 + var(--i)*.2));opacity:.75}.derive{transform:rotate(-3deg)}.bulles i{transform:translateY(calc(var(--large)*(var(--x)/90 - .35)))}:host([data-phase="rien"]) .chute{opacity:0}}'
  };
})();
