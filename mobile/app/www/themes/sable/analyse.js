/* Kibôtos · Sable — l'écran d'analyse du lecteur de cartes (kb/lecteur.js, « Le rideau »).
   Un jardin de sable vu de haut. La carte y tombe à plat ; un râteau tourne autour d'elle et
   trace ses sillons, un cercle de plus à chaque image lue (--lu). Reconnue, elle s'envole et
   laisse son empreinte ; sinon, le sable la reprend. */
(function () {
  'use strict';

  var CERCLES = 5, PREMIER = 142, ECART = 15;

  /** Un sillon : un creux sombre, sa lèvre éclairée côté soleil (en haut à droite). */
  function sillon(r) {
    return '<circle class="creux" r="' + r + '"/><circle class="levre" r="' + r + '" cx="1.3" cy="-1.3"/>';
  }
  function cercles() {
    var h = '';
    for (var i = 0; i < CERCLES; i += 1) {
      var r = PREMIER + i * ECART;
      h += '<g class="tour" style="--i:' + i + '">' + sillon(r) + sillon(r + ECART / 2) + '</g>';
    }
    return h;
  }
  /** Le râteau vu de haut, à l'est de la carte : ses dents s'étagent d'un sillon à l'autre, le manche le tire vers le sud. */
  function rateau() {
    var dents = '';
    for (var x = -16; x <= 16; x += 8) dents += 'M' + x + ' 0v-7';
    return '<svg class="rateau" viewBox="-24 -12 48 24"><g transform="rotate(-14)">' +
      '<path class="dents" d="' + dents + '"/><path class="bois" d="M0 0V122M-19 0h38"/></g></svg>';
  }

  window.KBAnalyse = {
    html:
      '<div class="sol"><div class="scene">' +
        '<div class="ovale">' +
          '<svg class="jardin" viewBox="-210 -210 420 420">' + cercles() + '</svg>' +
          '<div class="trace"><svg viewBox="-210 -210 420 420">' + cercles() + '</svg></div>' +
          // Deux râteaux : le second, décalé, est l'ombre du premier. Elle tourne sans jamais changer de côté.
          '<div class="rotor rotor-ombre"><div class="bras">' + rateau() + '</div></div>' +
          '<div class="rotor"><div class="bras">' + rateau() + '</div></div>' +
        '</div>' +
        '<div class="empreinte"></div>' +
        '<div class="onde"></div>' +
        '<div class="ombre"></div>' +
        '<div class="carte"><svg viewBox="0 0 63 88">' +
          '<rect class="carte-filet" x="4.5" y="4.5" width="54" height="79" rx="2.4"/>' +
          '<g transform="translate(31.5 41)"><circle class="carte-plein" r="6.4"/><path d="M0-10.5v-5M7.4-7.4l3.6-3.6M10.5 0h5M-7.4-7.4l-3.6-3.6M-10.5 0h-5M7.4 7.4l3.6 3.6M-7.4 7.4l-3.6 3.6M0 10.5v5"/></g>' +
          '<path d="M9 68c7-3.4 14-3.4 22.5 0s15.5 3.4 22.5 0M9 74c7-3.4 14-3.4 22.5 0s15.5 3.4 22.5 0"/>' +
        '</svg></div>' +
      '</div>' +
      '<p class="mots"><strong data-mot="relachez"></strong><span data-mot="analyse"></span></p></div>',

    style:
      ':host{--large:min(37vw,20svh,160px);--tour:calc(var(--large)*2.72);background:#E9D8B8;color:#2A1C12;text-align:center}' +
      /* Le jardin ratissé tout droit ; il s'apaise sous les mots, qui doivent se lire d'un coup d'œil. */
      '.sol{position:absolute;inset:0;overflow:hidden;display:grid;grid-template-rows:1fr auto;justify-items:center;' +
        'background:radial-gradient(75% 17% at 50% 80%,#E9D8B8 45%,rgba(233,216,184,0)),repeating-linear-gradient(176deg,rgba(150,108,62,.16) 0 1.2px,rgba(255,252,244,.55) 1.2px 2.6px,transparent 2.6px 15px),radial-gradient(120% 70% at 88% 0%,#FFF8EA 0%,rgba(255,248,234,0) 60%),linear-gradient(190deg,#F0E2C9,#E3CFAC)}' +
      '.scene{position:relative;align-self:center;width:var(--tour);height:var(--tour);margin-top:44px}' +
      '.scene>*,.ovale>*{position:absolute}' +
      /* Des cercles dans un ovale : ils épousent la carte, et une rotation suffit toujours à les parcourir. */
      '.ovale{inset:0;transform:scaleX(.84)}' +
      'svg{display:block;width:100%;height:100%;overflow:visible;fill:none;stroke-linecap:round;stroke-linejoin:round}' +

      /* Le sable ratissé : un fond qui efface les rides droites, puis les cercles déjà tracés. */
      '.jardin{inset:0;border-radius:50%;background:radial-gradient(circle,#EFE0C5 0 62%,rgba(239,224,197,0) 71%)}' +
      '.creux{stroke:#A98253;stroke-width:2.2}.levre{stroke:#FFFBF1;stroke-width:1.5}' +
      '.jardin .tour{opacity:clamp(.1,calc(var(--lu,0)*' + CERCLES + ' - var(--i) + .75),.75);transition:opacity .35s}' +

      /* Le sillage : les mêmes cercles, qui ne se voient que derrière le râteau. Tourner le tout ne
         déplace aucun cercle, seulement la lumière : une simple rotation suffit. */
      '.trace{inset:0;border-radius:50%;-webkit-mask:conic-gradient(from 90deg,transparent 0 35%,#000 100%);mask:conic-gradient(from 90deg,transparent 0 35%,#000 100%)}' +
      '.trace .tour{opacity:clamp(0,calc(var(--lu,0)*' + CERCLES + ' - var(--i) + 1),1);transition:opacity .35s}' +
      '.trace,.rotor{animation:tourne 2.8s linear infinite}' +
      '.rotor{inset:0}' +
      '.bras{position:absolute;left:50%;top:50%;width:0;height:0;transform:translateX(calc(var(--large)*(1.02 + var(--lu,0)*.29)));transition:transform .5s cubic-bezier(.3,.7,.3,1)}' +
      '.rateau{position:absolute;left:calc(var(--large)*-.2);top:calc(var(--large)*-.1);width:calc(var(--large)*.4);height:auto}' +
      '.bois{stroke:#6B4426;stroke-width:5}.dents{stroke:#4E2F18;stroke-width:3}' +
      '.rotor-ombre{translate:-5px 5px}.rotor-ombre path{stroke:rgba(30,39,89,.2)}.rotor-ombre .dents{display:none}' +
      '@keyframes tourne{to{transform:rotate(360deg)}}' +

      /* La carte d'argile : elle tombe, le sable s'écarte ; dessous, son empreinte. */
      '.carte,.ombre,.empreinte,.onde{left:50%;top:50%;width:var(--large);aspect-ratio:63/88;margin:calc(var(--large)*-.698) 0 0 calc(var(--large)*-.5);border-radius:calc(var(--large)*.06)}' +
      '.carte{background:linear-gradient(200deg,#BE5629,#A8441D 45%,#8F3714);box-shadow:inset 0 1.5px 0 rgba(255,226,196,.55),inset 0 -2px 0 rgba(70,20,0,.35);color:#FBE6C8;animation:tombe .42s cubic-bezier(.5,0,.7,1) backwards}' +
      '.carte svg{stroke:currentColor;stroke-width:1.5}.carte-filet{stroke-width:.8;stroke-dasharray:.1 2}.carte-plein{fill:currentColor;stroke:none}' +
      '@keyframes tombe{0%{transform:translateY(-14%) scale(1.5) rotate(-7deg)}78%{transform:scale(.985)}100%{transform:none}}' +
      '.ombre{background:rgba(30,39,89,.34);transform:translate(-5px,7px);filter:blur(5px);animation:ombre .42s cubic-bezier(.5,0,.7,1) backwards}' +
      '@keyframes ombre{0%{transform:translate(-26%,30%) scale(1.25);opacity:.25}}' +
      '.empreinte{background:linear-gradient(200deg,#C9AC7F,#DCC39A 60%,#E6D1AD);box-shadow:inset -5px 6px 9px rgba(96,58,24,.5),inset 2px -2px 0 rgba(255,250,238,.9),0 0 0 3px rgba(255,251,241,.6)}' +
      '.onde{border:3px solid #FFFBF1;opacity:0;animation:onde .6s .34s ease-out}' +
      '@keyframes onde{0%{opacity:.95}100%{opacity:0;transform:scale(1.42,1.3)}}' +

      '.mots{margin:0;padding:0 16px clamp(44px,10svh,120px)}' +
      'strong{display:block;font:400 clamp(38px,11.4vw,48px)/1 "Instrument Serif",Georgia,serif;letter-spacing:-.01em}' +
      '.mots span{display:block;margin-top:12px;font:600 15.5px/1.3 "Syne",system-ui,sans-serif;color:#5E4838}' +

      /* Trouvée : la carte quitte le sable, l'empreinte reste. Le râteau s'arrête où il est. */
      ':host([data-phase="trouvee"]) :is(.trace,.rotor),:host([data-phase="rien"]) :is(.trace,.rotor){animation-play-state:paused}' +
      ':host([data-phase="trouvee"]) .onde,:host([data-phase="rien"]) .onde{animation:none}' +
      ':host([data-phase="trouvee"]) :is(.carte,.ombre,.rotor,.mots,.tour,.bras){transition:opacity .24s ease-in,transform .26s ease-in}' +
      ':host([data-phase="trouvee"]) .carte{transform:translateY(-16%) scale(1.3);opacity:0}' +
      ':host([data-phase="trouvee"]) :is(.ombre,.rotor,.mots){opacity:0}' +

      /* Rien : la carte fait non de la tête, le sable la recouvre et les sillons s'effacent. */
      ':host([data-phase="rien"]) :is(.carte,.ombre){animation:non .42s ease-in-out forwards}' +
      ':host([data-phase="rien"]) :is(.empreinte,.rotor,.trace,.jardin){transition:opacity .36s .06s;opacity:0}' +
      '@keyframes non{20%{transform:translateX(-9%) rotate(-3deg)}48%{transform:translateX(8%) rotate(2.5deg);opacity:1}72%{transform:translateX(-4%)}100%{transform:scale(.94);opacity:0}}' +

      '@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}.trace,.rotor{transform:rotate(-38deg)}:host([data-phase="rien"]) :is(.carte,.ombre){opacity:0}}'
  };
})();
