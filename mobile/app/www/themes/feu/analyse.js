/* Kibôtos · La forge — le rideau du lecteur de cartes (kb/lecteur.js, « Le rideau »).
   La carte est couchée sur l'enclume, un coup de marteau : prise. Elle se dresse, et le métal chauffe de bas en
   haut à mesure que les images se lisent (--lu). Tout l'effet est en CSS, sur transform et opacity. */
(() => {
  'use strict';

  /* ---------- les pièces ---------- */
  const FLAMME = 'M12 1.8l4.6 6.7-1 2 3 2.5-1 5.5L12 22l-5.6-3.5-1-5 2.6-3.5 1 2.4 1-5.4z';
  const COEUR = 'M12 11l2.6 4-1 4-1.6 1-1.6-1-1-3.5z';
  const RIVETS = [[15, 15], [111, 15], [15, 161], [111, 161]];
  // Des crans gravés sur le bord, comme ceux du creuset : le métal qui monte les allume l'un après l'autre.
  const CRANS = [36, 53, 70, 87, 104, 121, 138];

  /** Une face de la plaque : la même gravure, froide puis incandescente, que la chaleur découvre. */
  const face = (id, c) => `<svg class="face" viewBox="0 0 126 176">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${c.metal.map(([o, v]) => `<stop offset="${o}" stop-color="${v}"/>`).join('')}</linearGradient></defs>
    <path d="M10 1h106l9 9v156l-9 9H10l-9-9V10z" fill="url(#${id})" stroke="${c.bord}" stroke-width="2"/>
    <path d="M26 9h74l17 17v124l-17 17H26L9 150V26z" fill="none" stroke="${c.trait}" stroke-width="1.5"/>
    <path d="${CRANS.map((y) => `M103 ${y}h8`).join('')}" stroke="${c.trait}" stroke-width="2"/>
    ${RIVETS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="${c.bord}"/>`).join('')}
    <path d="M47 50h32l22 22v32l-22 22H47l-22-22V72z" fill="${c.fond}" stroke="${c.bord}" stroke-width="2"/>
    <g transform="translate(35 60) scale(2.33)"><path d="${FLAMME}" fill="none" stroke="${c.sceau}" stroke-width="1.6"/><path d="${COEUR}" fill="${c.sceau}"/></g>
  </svg>`;
  const FROIDE = { metal: [[0, '#4a382e'], [0.5, '#2e231d'], [1, '#1d1512']], bord: '#8a6c5b', trait: '#6b5244', fond: '#17100d', sceau: '#a08070' };
  const CHAUDE = { metal: [[0, '#fff0c2'], [0.3, '#ffc24a'], [0.68, '#ff8a2a'], [1, '#d23a17']], bord: '#fff4dc', trait: '#fff0c2', fond: '#a3260f', sceau: '#fff4dc' };

  const ENCLUME = `<svg class="enclume" viewBox="0 0 320 130">
    <defs><linearGradient id="fer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a4236"/><stop offset="1" stop-color="#241a15"/></linearGradient>
      <radialGradient id="reflet" cx=".5" cy="0" r=".5" gradientTransform="matrix(1 0 0 2 0 0)"><stop offset="0" stop-color="#ffb340"/><stop offset=".55" stop-color="#ff7a1f" stop-opacity=".5"/><stop offset="1" stop-color="#ff7a1f" stop-opacity="0"/></radialGradient></defs>
    <path d="M4 27l72-9h232v24h-56l-28 22v20l38 20v26H60v-26l38-20V64L78 48 46 42z" fill="url(#fer)"/>
    <path d="M98 64h126v20H98z" fill="#1d1512"/><path d="M60 104l38-20h126l38 20z" fill="#6b5244"/><path d="M60 104h202v26H60z" fill="#2e231d"/>
    <path d="M4 27l72-19h232v10H78z" fill="#8a6c5b"/><path d="M76 18h232v24H252l-28 22H98L78 48z" fill="url(#reflet)"/>
    <path d="M60 8h216" stroke="#ffd06a" stroke-width="2"/>
  </svg>`;

  const MARTEAU = `<svg class="marteau" viewBox="0 0 300 100">
    <path d="M74 42h226v16H74z" fill="#5a3a26"/><path d="M74 42h226v5H74z" fill="#8a5c3c"/>
    <path d="M22 8h52l8 10v64l-8 10H22l-8-10V18z" fill="#3d2e26"/><path d="M22 8h52l8 10v22H14V18z" fill="#8a6c5b"/>
    <path d="M14 76h68v6l-8 14H22l-8-14z" fill="#ffc24a"/><path d="M36 38h24v24H36z" fill="#1d1512"/>
  </svg>`;

  /** Une lame de feu : deux flancs et un cœur, taillés dans un même élément. [place, hauteur, sorte] */
  const FEU = [[8, 58, 'sombre'], [92, 64, 'sombre'], [28, 84, 'sombre'], [73, 90, 'sombre'], [17, 42, ''], [83, 47, ''], [50, 100, 'sombre']];
  const lames = FEU.map(([x, h, sorte], i) => `<i class="lame ${sorte}" style="--x:${x}%;--h:${h};--i:${i}"><b></b></i>`).join('');

  // Tirées une fois pour toutes, sans hasard : la gerbe du coup, puis celles qui montent tant qu'on lit.
  const gerbe = Array.from({ length: 14 }, (_, i) => {
    const angle = (-172 + i * 12.6) * Math.PI / 180, portee = 30 + (i * 17) % 22;
    return `<i style="--dx:${(Math.cos(angle) * portee).toFixed(1)};--dy:${(Math.sin(angle) * portee * 0.9).toFixed(1)}"></i>`;
  }).join('');
  const montantes = Array.from({ length: 16 }, (_, i) =>
    `<i style="--x:${14 + (i * 41) % 73}%;--dx:${(i % 2 ? 1 : -1) * (3 + (i * 7) % 11)};--dy:${-62 - (i * 13) % 46};--t:${(1.1 + (i * 0.37) % 0.9).toFixed(2)}s;--r:${((i * 0.29) % 1.7).toFixed(2)}s"></i>`).join('');

  window.KBAnalyse = {
    html: `<div class="forge"><div class="scene">
        <div class="halo"></div>
        <div class="feu">${lames}</div>
        <div class="sol"></div>
        ${ENCLUME}
        <div class="pose"><div class="carte">${face('froid', FROIDE)}
          <div class="chaud">${face('chaud', CHAUDE)}</div>
          <i class="lueur"></i></div></div>
        ${MARTEAU}
        <div class="eclat"></div>
        <div class="etincelles gerbe">${gerbe}</div>
        <div class="etincelles montantes">${montantes}</div>
      </div>
      <p><strong data-mot="relachez"></strong><span data-mot="analyse"></span></p></div>`,

    style: `
      /* Une unité pour toute la scène : cent font la largeur d'un petit téléphone, sans jamais déborder en hauteur. */
      :host {
        --u: min(1vw, .56vh);
        --chaleur: calc(.1 + .9 * var(--lu, 0));
        overflow: hidden;
        background: radial-gradient(90% 46% at 50% 46%, #4a1a0e, #21110b 55%, #120c0a);
        color: #fff4dc;
      }
      /* Le lecteur impose display: block à l'hôte : c'est cette boîte qui met en page. */
      .forge {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: calc(var(--u) * 5);
        padding-top: 30px;
      }
      .scene { position: relative; flex: none; width: calc(var(--u) * 100); height: calc(var(--u) * 112); }
      .scene > * { position: absolute; }
      i { display: block; }

      .halo {
        inset: -14% -20% 12%;
        background: radial-gradient(closest-side, rgba(255, 138, 42, .75), rgba(179, 38, 30, .32) 55%, transparent);
        opacity: calc(.4 + .6 * var(--lu, 0));
        transition: opacity .5s;
      }

      /* Le mur de feu, derrière l'enclume. */
      .feu { left: -4%; right: -4%; bottom: calc(var(--u) * 12); height: calc(var(--u) * 100); transform-origin: 50% 100%; }
      .lame {
        position: absolute;
        left: var(--x);
        bottom: 0;
        width: calc(var(--u) * 27);
        height: calc(var(--h) * 1%);
        margin-left: calc(var(--u) * -13.5);
        transform-origin: 50% 100%;
        clip-path: polygon(50% 0, 60% 21%, 57% 35%, 78% 45%, 88% 68%, 72% 100%, 28% 100%, 12% 74%, 18% 52%, 38% 34%, 41% 18%);
        background: linear-gradient(90deg, #ffb340, #f0591c 50%, #b3261e 50%, #7a1810);
        animation: leche calc(1.3s + var(--i) * .11s) ease-in-out calc(var(--i) * -.37s) infinite;
      }
      .lame.sombre { background: linear-gradient(90deg, #8a2a14, #6e2010 50%, #4a130a 50%, #35100a); }
      .lame b { position: absolute; inset: 42% 28% 0; clip-path: polygon(52% 0, 78% 34%, 90% 70%, 62% 100%, 34% 100%, 12% 62%, 30% 36%); background: linear-gradient(180deg, #ffd06a, #ff8a2a); }
      .lame.sombre b { background: linear-gradient(180deg, #b3401c, #8a2a14); }
      @keyframes leche {
        0%, 100% { transform: none; }
        32% { transform: scale(.92, 1.08) skewX(2deg); }
        64% { transform: scale(1.06, .92) skewX(-1.8deg); }
      }

      /* Le lit de braises, d'un bord à l'autre de l'écran : les flammes en sortent, l'enclume y pose. */
      .sol { left: -60vw; right: -60vw; bottom: calc(var(--u) * -26); height: calc(var(--u) * 39); background: linear-gradient(180deg, #d23a17, #6e2010 2px, #2e130c 16%, #1a0f0b 55%, #120c0a00); }

      .enclume { left: 7%; bottom: 0; width: 88%; height: auto; display: block; }

      /* La plaque : couchée sur l'enclume à la première image, dressée par le coup. */
      .pose { left: 27%; bottom: calc(var(--u) * 32); width: calc(var(--u) * 46); aspect-ratio: 126 / 176; }
      .carte { position: absolute; inset: 0; clip-path: polygon(8% 0, 92% 0, 100% 5.7%, 100% 94.3%, 92% 100%, 8% 100%, 0 94.3%, 0 5.7%); transform-origin: 50% 100%; animation: dresse .46s cubic-bezier(.25, 1.35, .45, 1) .16s backwards; }
      @keyframes dresse {
        from { transform: translateY(3%) perspective(700px) rotateX(82deg); }
        30% { transform: translateY(-16%) perspective(700px) rotateX(48deg); }
      }
      .face { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
      /* La chaleur découvre la face incandescente sans la déplacer : l'une monte, l'autre descend d'autant. */
      .chaud, .chaud .face { transition: transform .5s cubic-bezier(.3, .7, .3, 1); }
      .chaud { position: absolute; inset: 0; overflow: hidden; transform: translateY(calc(100% - 100% * var(--chaleur))); }
      .chaud .face { transform: translateY(calc(100% * var(--chaleur) - 100%)); }
      .chaud::after { content: ''; position: absolute; left: 0; right: 0; top: 0; height: 5%; background: linear-gradient(180deg, #fff, rgba(255, 244, 220, 0)); }
      .lueur {
        position: absolute;
        left: -10%;
        right: -10%;
        top: 0;
        height: 34%;
        background: linear-gradient(0deg, transparent, rgba(255, 176, 74, .5) 55%, rgba(255, 244, 220, .95) 82%, #fff 86%, transparent 88%);
        opacity: 0;
        animation: parcourt 1.15s cubic-bezier(.45, .1, .55, .9) .5s infinite;
      }
      @keyframes parcourt {
        0% { transform: translateY(300%); opacity: 0; }
        14%, 80% { opacity: 1; }
        100% { transform: translateY(-60%); opacity: 0; }
      }

      /* Le marteau pivote autour de la main, hors de l'écran ; au repos, il est relevé. */
      .marteau {
        left: 33%;
        bottom: calc(var(--u) * 31);
        width: calc(var(--u) * 86);
        height: auto;
        transform-origin: 100% 50%;
        transform: rotate(88deg);
        animation: frappe .72s backwards;
      }
      @keyframes frappe {
        0% { transform: rotate(34deg); animation-timing-function: cubic-bezier(.6, 0, 1, .7); }
        22% { transform: rotate(0); animation-timing-function: ease-out; }
        40% { transform: rotate(26deg); animation-timing-function: ease-in; }
        100% { transform: rotate(88deg); }
      }
      .eclat {
        left: 50%;
        bottom: calc(var(--u) * 33);
        width: calc(var(--u) * 96);
        height: calc(var(--u) * 40);
        margin: 0 0 calc(var(--u) * -20) calc(var(--u) * -48);
        background: radial-gradient(closest-side, #fff, #ffe6a8 22%, rgba(255, 138, 42, .7) 46%, transparent);
        opacity: 0;
        animation: eclat .42s ease-out .15s;
      }
      @keyframes eclat { from { transform: scale(.25); opacity: 1; } to { transform: scale(1.5, 1.1); opacity: 0; } }

      .etincelles { inset: 0; }
      .etincelles i { position: absolute; width: 4px; height: 4px; background: #ffe6a8; box-shadow: 0 0 6px 1px #ff7a1f; opacity: 0; }
      .gerbe i { left: 50%; bottom: calc(var(--u) * 34); width: 6px; height: 6px; animation: jaillit .62s cubic-bezier(.1, .7, .4, 1) .16s; }
      .montantes i { left: var(--x); bottom: calc(var(--u) * 34); animation: jaillit var(--t) linear calc(.5s + var(--r)) infinite; }
      @keyframes jaillit {
        from { transform: rotate(45deg); opacity: 0; }
        8% { opacity: 1; }
        70% { opacity: .9; }
        to { transform: translate(calc(var(--dx) * var(--u)), calc(var(--dy) * var(--u))) rotate(45deg) scale(.4); opacity: 0; }
      }

      p { position: relative; flex: none; margin: 0; padding: 0 14px; text-align: center; }
      strong { display: block; font: 800 clamp(29px, 10.8vw, 48px)/1 var(--f-display, sans-serif); letter-spacing: .015em; text-transform: uppercase; white-space: nowrap; }
      span { display: block; margin-top: 10px; font: 600 17px/1.3 var(--f-ui, sans-serif); color: #cdb6a5; }

      /* Trouvée : la plaque blanchit et part vers l'avant, la vraie carte prend sa place. Plus rien ne tourne. */
      :host([data-phase="trouvee"]) :is(.lame, .lueur, .marteau, .eclat, .etincelles i, .carte) { animation: none; }
      :host([data-phase="trouvee"]) :is(.chaud, .chaud .face, .halo) { transition: none; }
      :host([data-phase="trouvee"]) .carte { transform: translateY(-14%) scale(1.45); opacity: 0; transition: transform .26s cubic-bezier(.3, 0, .6, 1), opacity .26s ease-in; }
      :host([data-phase="trouvee"]) p { opacity: 0; transition: opacity .16s; }

      /* Rien : le métal refroidit d'un coup, la plaque fait non et retombe, le feu se couche. */
      :host([data-phase="rien"]) :is(.lueur, .marteau, .eclat, .etincelles i, .lame) { animation: none; }
      :host([data-phase="rien"]) :is(.chaud, .halo) { opacity: 0; transition: opacity .16s; }
      :host([data-phase="rien"]) .feu { transform: scaleY(.3); transition: transform .34s ease-in; }
      :host([data-phase="rien"]) .carte { animation: non .42s ease-in-out forwards; }
      :host([data-phase="rien"]) p { opacity: .35; transition: opacity .2s; }
      @keyframes non {
        18% { transform: translateX(-9%) rotate(-3deg); }
        40% { transform: translateX(8%) rotate(3deg); }
        60% { transform: translateX(-4%) rotate(-1.5deg); animation-timing-function: ease-in; }
        100% { transform: translateY(3%) perspective(700px) rotateX(64deg); }
      }

      @media (prefers-reduced-motion: reduce) {
        :host *, :host *::after { animation: none !important; transition: none !important; }
        .montantes i { opacity: .9; transform: translate(calc(var(--dx) * var(--u)), calc(var(--dy) * var(--u) * .7)) rotate(45deg); }
        :host([data-phase="trouvee"]) .montantes, :host([data-phase="rien"]) .montantes { opacity: 0; }
        :host([data-phase="rien"]) .carte { transform: rotate(-5deg); opacity: .5; }
      }`,
  };
})();
