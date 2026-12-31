/* Kibôtos · HAUTE TENSION — l'écran d'analyse du lecteur de cartes (kb/lecteur.js, « Le rideau »).
   Un banc d'essai : la carte tombe sur le banc, deux électrodes la saisissent, une décharge part, une seule.
   Puis un arc grimpe d'une électrode à l'autre et allume au passage le circuit de la carte, pendant que
   l'oscilloscope trace la lecture. Ce qui est lu (--lu) reste allumé, de bas en haut.
   Rien ne clignote : l'arc ondule sans s'éteindre et ne repart du bas qu'une fois toutes les 1,6 s.
   Seuls transform et opacity bougent : le processeur est à la lecture. */
window.KBAnalyse = (function () {
  'use strict';

  // Un arc : une ligne brisée, tenue à ses deux bouts par les électrodes. Aléa fixe : toujours la même.
  function arc(graine, classe) {
    const N = 22;
    let g = graine;
    const alea = () => { g = (g * 16807) % 2147483647; return g / 2147483647 - 0.5; };
    const points = Array.from({ length: N + 1 }, (_, i) => {
      const ventre = Math.sin(Math.PI * i / N);
      return `${(i * 200 / N).toFixed(1)} ${(30 + ventre * (alea() * 34 + Math.sin(i * 0.9 + graine) * 9)).toFixed(1)}`;
    }).join('L');
    return `<svg class="arc ${classe}" viewBox="0 0 200 60" preserveAspectRatio="none"><path class="lueur" d="M${points}"/><path class="coeur" d="M${points}"/></svg>`;
  }

  // La trame lue : une secousse, puis des bits. En tracé relatif, elle se répète bout à bout.
  const TRAME = 'h12l4-20 5 35 5-25 4 15 4-5h10v-16h8v16h6v-16h15v16h6v-16h6v16h13v-16h8v16h6v-16h6v16h14v-16h10v16h8';

  const circuit = (classe) => `<svg class="${classe}" viewBox="0 0 126 176"><use href="#circuit"/></svg>`;
  const electrode = (cote) => `<svg class="tige ${cote}" viewBox="0 0 30 260"><use href="#electrode"/></svg>`;

  const html = `
  <svg width="0" height="0" style="position:absolute">
    <symbol id="circuit" viewBox="0 0 126 176">
      <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square">
        <rect x="8" y="8" width="110" height="160" rx="5"/>
        <g id="demi">
          <path d="M8 34h20v18h20v14 M26 8v14h22v14h15v16 M100 8v26h-16v22h-10 M118 50h-16v20h-10"/>
          <g fill="currentColor" stroke="none"><circle cx="28" cy="34" r="3"/><circle cx="48" cy="22" r="3"/><circle cx="100" cy="34" r="3"/><circle cx="102" cy="50" r="3"/></g>
        </g>
        <use href="#demi" transform="rotate(180 63 88)"/>
        <path stroke-width="6.5" stroke-linecap="butt" d="M50.6 70.9A21 21 0 1 0 75.4 70.9"/>
      </g>
      <path class="barre" d="M63 60v29" fill="none" stroke-width="6.5"/>
    </symbol>
    <symbol id="electrode" viewBox="0 0 30 260">
      <path d="M12 12h6v200h-6z" fill="#8B949E"/><path d="M12 12h2v200h-2z" fill="#CDD3DA"/>
      <circle cx="15" cy="12" r="8" fill="#CDD3DA"/><circle cx="13" cy="10" r="3" fill="#fff"/>
      <path d="M6 118h24v24H6z" fill="#2C333C" stroke="#66727F" stroke-width="1.5"/><path d="M24 122h6v16h-6z" fill="#F0A869"/>
      <g fill="#ECE6D3"><rect x="5" y="206" width="20" height="9" rx="4"/><rect x="3" y="219" width="24" height="9" rx="4"/><rect x="1" y="232" width="28" height="9" rx="4"/></g>
      <path d="M9 215h12v4H9z M9 228h12v4H9z M9 241h12v19H9z" fill="#8A8371"/>
    </symbol>
  </svg>
  <div class="scene">
    <strong data-mot="relachez"></strong>
    <div class="banc">
      <i class="halo"></i><i class="fil"></i>
      <div class="carte">
        ${circuit('dos')}
        <div class="lu">${circuit('vif')}</div>
        <div class="bande">${circuit('vif')}</div>
      </div>
      <div class="montee">${arc(7, 'un')}${arc(23, 'deux')}<i class="bout"></i><i class="bout"></i></div>
      ${electrode('gauche')}${electrode('droite')}
      <svg class="eclat" viewBox="-100 -100 200 200"><circle r="58"/><path d="M-62-40l-14-4-6-14-14-6 M-70 6l-12 6-14-6 M-58 48l-6 12-14 4-4 14 M62-44l8-14 14-2 6-14 M70 2l14-6 14 6 M60 46l16 4 4 14 16 6 M-8-78l6-10-4-12 M10 78l-6 10 6 12"/></svg>
    </div>
    <div class="oscillo">
      <p><i class="voyant"></i><span data-mot="analyse"></span></p>
      <div class="ecran"><svg class="onde" viewBox="0 0 400 60" preserveAspectRatio="none"><path class="lueur" d="M0 36${TRAME}${TRAME}"/><path class="coeur" d="M0 36${TRAME}${TRAME}"/></svg></div>
      <div class="jauge"><i></i></div>
    </div>
  </div>`;

  // Hors animation, les transform de base composent déjà la scène : c'est elle qu'on voit si l'on demande moins de mouvement.
  const style = `
  :host {
    --c: min(45vw, 26vh, 212px); --h: calc(var(--c) * 88 / 63);
    --bande: calc(var(--h) * .34); --tour: 1.6s;
    background:
      radial-gradient(circle at 1px 1px, rgba(214, 226, 240, .06) 1px, transparent 1.4px) 0 0 / 9px 9px,
      radial-gradient(90% 60% at 50% 46%, #16222C, transparent), var(--ink);
    color: var(--tx); font-family: var(--font);
  }
  .scene {
    position: absolute; inset: 0; display: grid; align-content: space-evenly; justify-items: center;
    padding: calc(60px + env(safe-area-inset-top, 0px)) 20px calc(14px + env(safe-area-inset-bottom, 0px));
  }
  strong { max-width: 11em; font-size: clamp(27px, 8vw, 34px); font-weight: 700; line-height: 1.14; letter-spacing: -.01em; text-align: center; text-wrap: balance; color: var(--arc-core); animation: arrive .3s var(--snap); }

  /* Le banc : le fil de cuivre de la fiche d'une carte, deux électrodes, la carte. */
  .banc { position: relative; width: var(--c); height: var(--h); margin: calc(var(--h) * .06) 0 calc(var(--h) * .13); }
  .banc > * { position: absolute; }
  .halo { inset: -30% -55%; background: radial-gradient(closest-side, rgba(110, 196, 255, .34), rgba(110, 196, 255, .1) 62%, transparent); }
  .fil { left: 50%; top: 50%; width: 100vw; height: 2px; margin-left: -50vw; background: var(--cu); }
  .fil::before, .fil::after { content: ''; position: absolute; top: -5px; width: 12px; height: 12px; border-radius: 50%; border: 2px solid var(--cu); background: var(--ink); }
  .fil::before { left: 14px; } .fil::after { right: 14px; }
  .carte {
    inset: 0; overflow: hidden; border-radius: calc(var(--c) * .055); background: linear-gradient(150deg, #232B34, #0F1317 70%);
    box-shadow: 0 0 0 2px #4E5967, 0 18px 34px rgba(0, 0, 0, .7); animation: pose .26s cubic-bezier(.5, .1, .9, .6);
  }
  .carte svg { position: absolute; left: 0; top: 0; width: var(--c); height: var(--h); }
  .dos { color: var(--cu); } .dos .barre, .barre { stroke: var(--volt); }
  .vif { color: var(--arc); }
  /* Une fenêtre qui descend, son contenu qui remonte d'autant : le circuit s'allume sans bouger. */
  .lu { position: absolute; inset: 0; overflow: hidden; transform: translateY(calc((1 - var(--lu, 0)) * 100%)); transition: transform .4s ease-out, opacity .15s; }
  .lu svg { transform: translateY(calc((var(--lu, 0) - 1) * 100%)); transition: transform .4s ease-out; }
  .lu::before { content: ''; position: absolute; inset: 0; background: rgba(110, 196, 255, .16); }
  .bande, .montee { top: 0; height: var(--bande); transform: translateY(calc(var(--h) * .22)); animation: monte var(--tour) .3s linear infinite backwards; }
  .bande { position: absolute; left: 0; width: 100%; overflow: hidden; background: linear-gradient(transparent, rgba(166, 225, 255, .3) 50%, transparent); }
  .bande svg { transform: translateY(calc(var(--h) * -.22)); animation: demonte var(--tour) .3s linear infinite backwards; }

  .montee { left: calc(var(--c) * -.13); right: calc(var(--c) * -.13); }
  .arc { position: absolute; left: 0; width: 100%; top: 50%; height: calc(var(--c) * .3); margin-top: calc(var(--c) * -.15); overflow: visible; }
  .lueur, .coeur { fill: none; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
  .lueur { stroke: rgba(110, 196, 255, .42); stroke-width: 9; }
  .coeur { stroke: var(--arc-core); stroke-width: 2.4; }
  .un { animation: onduler .19s ease-in-out infinite alternate; }
  .deux { transform: scaleY(-.6); opacity: .7; animation: onduler-bas .27s ease-in-out infinite alternate; }
  .bout { position: absolute; left: -11px; top: 50%; width: 22px; height: 22px; margin-top: -11px; border-radius: 50%; background: radial-gradient(circle, #fff 18%, rgba(166, 225, 255, .7) 40%, transparent 70%); }
  .bout + .bout { left: auto; right: -11px; }
  .tige { top: calc(var(--h) * -.09); height: calc(var(--h) * 1.26); width: calc(var(--h) * 1.26 * 30 / 260); }
  .gauche { right: calc(100% + 2px); animation: serre .16s .14s cubic-bezier(.3, 0, .2, 1) backwards; --cote: -1; }
  .droite { left: calc(100% + 2px); scale: -1 1; animation: serre .16s .14s cubic-bezier(.3, 0, .2, 1) backwards; --cote: 1; }
  .eclat { inset: -40% -60%; width: 220%; height: 180%; opacity: 0; animation: decharge .5s .26s ease-out; }
  .eclat circle { fill: rgba(166, 225, 255, .5); } .eclat path { fill: none; stroke: var(--arc-core); stroke-width: 2.6; }

  .oscillo {
    width: min(100%, 380px); padding: 12px 14px 14px; border-radius: 12px; border: 1px solid #4E5967; text-align: left;
    background: linear-gradient(180deg, #232A33, #14181D); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .09), 0 12px 26px rgba(0, 0, 0, .5);
  }
  p { display: flex; align-items: center; gap: 10px; margin: 0 0 10px; font: 600 16px/1.2 var(--mono); }
  .voyant { flex: none; width: 10px; height: 10px; border-radius: 50%; background: var(--arc); box-shadow: 0 0 0 2px var(--ink), 0 0 10px 2px var(--arc-glow); }
  .ecran {
    height: clamp(54px, 10vh, 84px); overflow: hidden; border-radius: 5px; box-shadow: 0 0 0 1px #17303B;
    background: linear-gradient(rgba(166, 225, 255, .12) 1px, transparent 1px) 0 0 / 100% 25%, linear-gradient(90deg, rgba(166, 225, 255, .12) 1px, transparent 1px) 0 0 / 10% 100%, var(--lcd);
  }
  .onde { display: block; width: 200%; height: 100%; animation: defile 2.2s linear infinite; }
  .onde .lueur { stroke-width: 7; } .onde .coeur { stroke-width: 2; }
  .jauge { position: relative; height: 9px; margin-top: 10px; overflow: hidden; border-radius: 1px; background: #3A4450; }
  .jauge i { position: absolute; inset: 0; background: var(--volt); transform: scaleX(var(--lu, 0)); transform-origin: 0 0; transition: transform .4s ease-out; }
  .jauge::after { content: ''; position: absolute; inset: 0; background: repeating-linear-gradient(90deg, transparent 0 calc(100% / 20 - 3px), #1A1F25 0 calc(100% / 20)); }

  @keyframes arrive { from { transform: scale(.88); } }
  @keyframes pose { from { transform: translateY(-9%) scale(1.3) rotate(-5deg); } }
  @keyframes serre { from { translate: calc(var(--cote) * 70%) 0; } }
  @keyframes decharge { from { opacity: 0; transform: scale(.55); } 22% { opacity: 1; } to { opacity: 0; transform: scale(1.12); } }
  @keyframes monte { from { transform: translateY(calc(var(--h) - var(--bande) / 2)); opacity: 0; } 8%, 90% { opacity: 1; } to { transform: translateY(calc(var(--bande) / -2)); opacity: 0; } }
  @keyframes demonte { from { transform: translateY(calc(var(--bande) / 2 - var(--h))); } to { transform: translateY(calc(var(--bande) / 2)); } }
  @keyframes onduler { from { transform: scaleY(.4); } to { transform: scaleY(1.05); } }
  @keyframes onduler-bas { from { transform: scaleY(-.3); } to { transform: scaleY(-.95); } }
  @keyframes defile { to { transform: translateX(-50%); } }
  @keyframes non { 20%, 60% { transform: translateX(-9px); } 40%, 80% { transform: translateX(9px); } }

  /* Trouvée : les électrodes lâchent, la carte s'envole, il reste le halo derrière la vraie. */
  strong, .oscillo, .carte, .tige, .montee { transition: transform .24s ease-in, translate .24s ease-in, opacity .2s; }
  :host([data-phase="trouvee"]) * { animation: none; }
  :host([data-phase="trouvee"]) .carte { transform: translateY(-12%) scale(1.22); opacity: 0; }
  :host([data-phase="trouvee"]) .oscillo { transform: translateY(40px); }
  :host([data-phase="trouvee"]) .tige { translate: calc(var(--cote) * 120%) 0; }
  :host([data-phase="trouvee"]) :is(strong, .oscillo, .tige, .montee) { opacity: 0; }

  /* Rien : le courant est coupé, la carte fait non, la trace retombe à plat. */
  .onde { transition: scale .16s ease-out; }
  :host([data-phase="rien"]) .carte { animation: non .4s ease-in-out; }
  :host([data-phase="rien"]) :is(.montee, .bande, .lu, .halo, .eclat) { animation: none; opacity: 0; }
  :host([data-phase="rien"]) .tige { translate: calc(var(--cote) * 45%) 0; }
  :host([data-phase="rien"]) .onde { scale: 1 .03; }
  :host([data-phase="rien"]) .voyant { background: var(--volt); box-shadow: 0 0 0 2px var(--ink); }

  @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }`;

  return { style, html };
})();
