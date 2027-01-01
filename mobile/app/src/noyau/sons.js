/** La voix de chaque thème, synthétisée, et les vibrations. */
import { THEME_PAR_DEFAUT, lire, themeCourant } from './config.js';

/* Sons et vibrations.
   Chaque thème a sa voix, synthétisée par le téléphone : aucun fichier, rien à
   télécharger. Réglés dans les Réglages : volume, quand jouer, vibrer ou non. */
export const CLE_VOLUME = 'kb.son.volume', CLE_QUAND = 'kb.son.quand', CLE_VIBRER = 'kb.vibration';
export const MOMENTS = [
  { cle: 'page', nom: 'Page du classeur tournée', defaut: true },
  { cle: 'ecran', nom: 'Changement d’écran', defaut: false },
  { cle: 'ajout', nom: 'Carte ajoutée', defaut: true },
  { cle: 'lot', nom: 'Lot validé', defaut: true },
  { cle: 'prise', nom: 'Carte prise à la caméra', defaut: true }
];
const VIBRATIONS = { page: 8, ecran: 0, ajout: 18, lot: [20, 60, 30], prise: [14, 45, 22], refus: [45, 40, 45] };
export const sons = (function () {
  let ctx = null, bruitBlanc = null;
  function volume() { const v = parseInt(lire(CLE_VOLUME), 10); return isNaN(v) ? 50 : Math.max(0, Math.min(100, v)); }
  function quand() {
    let q = {};
    try { q = JSON.parse(lire(CLE_QUAND)) || {}; } catch (e) { q = {}; }
    MOMENTS.forEach(function (m) { if (typeof q[m.cle] !== 'boolean') q[m.cle] = m.defaut; });
    q.refus = q.ajout;
    return q;
  }
  function vibrer() { return lire(CLE_VIBRER) !== '0'; }
  function audio() {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return null;
    if (!ctx) { try { ctx = new A(); } catch (e) { return null; } }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function bruit(c) {
    if (bruitBlanc) return bruitBlanc;
    bruitBlanc = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = bruitBlanc.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return bruitBlanc;
  }
  // Une note : forme, fréquence de départ et d'arrivée, début, durée, force.
  function ton(c, sortie, o) {
    const t = c.currentTime + (o.t || 0), osc = c.createOscillator(), g = c.createGain();
    osc.type = o.forme || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + o.d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.g || 0.3, t + (o.a || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.d);
    osc.connect(g); g.connect(sortie);
    osc.start(t); osc.stop(t + o.d + 0.02);
  }
  // Un souffle filtré : papier, sable, eau, feu.
  function souffle(c, sortie, o) {
    const t = c.currentTime + (o.t || 0), src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = bruit(c);
    f.type = o.filtre || 'bandpass';
    f.frequency.setValueAtTime(o.f, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + o.d);
    f.Q.value = o.q || 1;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.g || 0.3, t + (o.a || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.d);
    src.connect(f); f.connect(g); g.connect(sortie);
    src.start(t, Math.random() * 0.5); src.stop(t + o.d + 0.02);
  }
  // Les voix : pour chaque thème, page, écran, ajout, lot, prise (le déclic du lecteur), refus.
  const VOIX = {
    electrique: {
      page: function (c, s) { souffle(c, s, { filtre: 'highpass', f: 3000, f2: 6000, d: 0.06, g: 0.25 }); ton(c, s, { forme: 'square', f: 1800, f2: 900, d: 0.05, g: 0.08 }); },
      ecran: function (c, s) { souffle(c, s, { filtre: 'highpass', f: 5000, d: 0.025, g: 0.15 }); },
      ajout: function (c, s) { ton(c, s, { forme: 'square', f: 880, f2: 1760, d: 0.08, g: 0.12 }); souffle(c, s, { filtre: 'highpass', f: 4000, d: 0.05, g: 0.15, t: 0.02 }); },
      lot: function (c, s) { [660, 880, 1320].forEach(function (f, i) { ton(c, s, { forme: 'square', f: f, d: 0.09, g: 0.1, t: i * 0.07 }); }); },
      prise: function (c, s) { souffle(c, s, { filtre: 'highpass', f: 6000, d: 0.03, g: 0.3 }); ton(c, s, { forme: 'sawtooth', f: 320, f2: 1900, d: 0.16, g: 0.09, t: 0.04 }); ton(c, s, { forme: 'square', f: 1900, d: 0.07, g: 0.08, t: 0.19 }); },
      refus: function (c, s) { ton(c, s, { forme: 'sawtooth', f: 200, f2: 110, d: 0.18, g: 0.12 }); }
    },
    plante: {
      page: function (c, s) { souffle(c, s, { f: 1500, f2: 3200, q: 0.8, d: 0.18, g: 0.22, a: 0.03 }); },
      ecran: function (c, s) { souffle(c, s, { f: 2200, q: 0.8, d: 0.08, g: 0.12, a: 0.02 }); },
      ajout: function (c, s) { ton(c, s, { forme: 'triangle', f: 560, f2: 380, d: 0.12, g: 0.35 }); ton(c, s, { f: 1120, d: 0.05, g: 0.08 }); },
      lot: function (c, s) { [523, 659, 784].forEach(function (f, i) { ton(c, s, { forme: 'triangle', f: f, d: 0.35, g: 0.25, t: i * 0.09 }); }); },
      prise: function (c, s) { ton(c, s, { forme: 'triangle', f: 440, d: 0.1, g: 0.4 }); ton(c, s, { forme: 'triangle', f: 660, d: 0.22, g: 0.34, t: 0.1 }); souffle(c, s, { f: 2600, q: 0.8, d: 0.14, g: 0.12, a: 0.03, t: 0.06 }); },
      refus: function (c, s) { ton(c, s, { forme: 'triangle', f: 190, f2: 150, d: 0.18, g: 0.3 }); }
    },
    mer: {
      page: function (c, s) { souffle(c, s, { filtre: 'lowpass', f: 400, f2: 1400, d: 0.28, g: 0.35, a: 0.08 }); },
      ecran: function (c, s) { souffle(c, s, { filtre: 'lowpass', f: 600, f2: 300, d: 0.14, g: 0.2, a: 0.04 }); },
      ajout: function (c, s) { ton(c, s, { f: 280, f2: 950, d: 0.12, g: 0.3, a: 0.01 }); },
      lot: function (c, s) { [0, 0.09, 0.2].forEach(function (t, i) { ton(c, s, { f: 300 + i * 120, f2: 1000 + i * 200, d: 0.1, g: 0.25, t: t }); }); },
      prise: function (c, s) { ton(c, s, { f: 880, d: 0.42, g: 0.28 }); ton(c, s, { f: 880, d: 0.36, g: 0.09, t: 0.2 }); },
      refus: function (c, s) { ton(c, s, { f: 150, f2: 90, d: 0.22, g: 0.3 }); }
    },
    sable: {
      page: function (c, s) { souffle(c, s, { f: 2200, f2: 800, q: 1.4, d: 0.24, g: 0.25, a: 0.05 }); },
      ecran: function (c, s) { souffle(c, s, { f: 1600, q: 1.4, d: 0.1, g: 0.12, a: 0.03 }); },
      ajout: function (c, s) { souffle(c, s, { filtre: 'lowpass', f: 700, d: 0.1, g: 0.3 }); ton(c, s, { f: 220, d: 0.12, g: 0.2 }); },
      lot: function (c, s) { [1046, 1318, 1568].forEach(function (f, i) { ton(c, s, { f: f, d: 0.6, g: 0.12, t: i * 0.11 }); }); },
      prise: function (c, s) { souffle(c, s, { filtre: 'lowpass', f: 900, d: 0.07, g: 0.35 }); ton(c, s, { f: 784, d: 0.5, g: 0.16, t: 0.06 }); ton(c, s, { f: 1174, d: 0.6, g: 0.1, t: 0.15 }); },
      refus: function (c, s) { ton(c, s, { f: 110, f2: 80, d: 0.2, g: 0.35 }); }
    },
    feu: {
      page: function (c, s) { for (let i = 0; i < 4; i++) souffle(c, s, { filtre: 'highpass', f: 1500 + Math.random() * 2500, d: 0.03, g: 0.2, t: i * 0.035 + Math.random() * 0.02 }); },
      ecran: function (c, s) { souffle(c, s, { filtre: 'highpass', f: 2500, d: 0.03, g: 0.15 }); },
      ajout: function (c, s) { ton(c, s, { f: 1650, d: 0.35, g: 0.12 }); ton(c, s, { f: 2430, d: 0.25, g: 0.07 }); },
      lot: function (c, s) { souffle(c, s, { filtre: 'lowpass', f: 300, f2: 2000, d: 0.35, g: 0.3, a: 0.15 }); ton(c, s, { f: 1650, d: 0.4, g: 0.1, t: 0.25 }); },
      prise: function (c, s) { ton(c, s, { f: 990, d: 0.24, g: 0.18 }); ton(c, s, { f: 2210, d: 0.16, g: 0.06 }); souffle(c, s, { filtre: 'highpass', f: 5200, f2: 1800, d: 0.32, g: 0.16, a: 0.04, t: 0.05 }); },
      refus: function (c, s) { souffle(c, s, { filtre: 'lowpass', f: 900, f2: 200, d: 0.25, g: 0.25 }); }
    },
    craft: {
      page: function (c, s) { souffle(c, s, { filtre: 'highpass', f: 1200, d: 0.07, g: 0.28 }); souffle(c, s, { filtre: 'highpass', f: 1800, d: 0.09, g: 0.2, t: 0.07 }); },
      ecran: function (c, s) { souffle(c, s, { filtre: 'highpass', f: 1500, d: 0.05, g: 0.15 }); },
      ajout: function (c, s) { souffle(c, s, { filtre: 'lowpass', f: 500, d: 0.08, g: 0.45 }); ton(c, s, { f: 150, f2: 90, d: 0.1, g: 0.3 }); },
      lot: function (c, s) { [0, 0.1].forEach(function (t) { souffle(c, s, { filtre: 'highpass', f: 3000, d: 0.03, g: 0.2, t: t }); }); souffle(c, s, { filtre: 'lowpass', f: 500, d: 0.1, g: 0.45, t: 0.25 }); },
      prise: function (c, s) { souffle(c, s, { filtre: 'highpass', f: 3600, d: 0.03, g: 0.3 }); ton(c, s, { f: 190, f2: 95, d: 0.11, g: 0.4, t: 0.07 }); souffle(c, s, { filtre: 'lowpass', f: 700, d: 0.07, g: 0.45, t: 0.07 }); },
      refus: function (c, s) { for (let i = 0; i < 3; i++) souffle(c, s, { f: 1000 + i * 400, d: 0.05, g: 0.2, t: i * 0.05 }); }
    },
    arcade: {
      page: function (c, s) { ton(c, s, { forme: 'square', f: 1046, d: 0.04, g: 0.1 }); ton(c, s, { forme: 'square', f: 1318, d: 0.05, g: 0.1, t: 0.04 }); },
      ecran: function (c, s) { ton(c, s, { forme: 'square', f: 784, d: 0.03, g: 0.07 }); },
      ajout: function (c, s) { ton(c, s, { forme: 'square', f: 1046, d: 0.06, g: 0.1 }); ton(c, s, { forme: 'square', f: 1568, d: 0.16, g: 0.1, t: 0.06 }); },
      lot: function (c, s) { [523, 659, 784, 1046].forEach(function (f, i) { ton(c, s, { forme: 'square', f: f, d: 0.08, g: 0.1, t: i * 0.07 }); }); },
      prise: function (c, s) { [659, 988, 1318].forEach(function (f, i) { ton(c, s, { forme: 'square', f: f, d: 0.05, g: 0.1, t: i * 0.045 }); }); },
      refus: function (c, s) { ton(c, s, { forme: 'square', f: 330, d: 0.08, g: 0.1 }); ton(c, s, { forme: 'square', f: 165, d: 0.16, g: 0.1, t: 0.08 }); }
    }
  };
  function jouer(moment, essai) {
    const q = quand();
    if (!essai && !q[moment]) return;
    const vol = volume();
    if (VIBRATIONS[moment]) secouer(VIBRATIONS[moment]);
    if (!vol) return;
    const voix = VOIX[themeCourant() || THEME_PAR_DEFAUT] || VOIX.mer;
    if (!voix[moment]) return;
    const c = audio();
    if (!c) return;
    const g = c.createGain();
    // Le curseur suit l'oreille : 50 % sonne à moitié moins fort, pas à −6 dB.
    g.gain.value = Math.pow(vol / 100, 2);
    g.connect(c.destination);
    try { voix[moment](c, g); } catch (e) { /* un son raté ne casse rien */ }
  }
  /** Vibrer sans son, si le collectionneur le veut bien. */
  function secouer(motif) { if (vibrer() && navigator.vibrate) { try { navigator.vibrate(motif); } catch (e) { /* refusé : sans conséquence */ } } }
  return { jouer: jouer, secouer: secouer, volume: volume, quand: quand, vibrer: vibrer };
})();
