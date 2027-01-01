export const THEMES = ['arcade', 'craft', 'electrique', 'feu', 'mer', 'plante', 'sable'];

/**
 * La caméra de l'APK (KbCameraPlugin), sans téléphone : elle lit toujours la
 * carte qu'on lui montre par `window.montrer(nom, numero)`. S'exécute dans la page.
 */
export function fakeNativeCamera() {
  const listeners = {};
  const emit = (type, data) => listeners[type]?.(data);
  const done = () => Promise.resolve();
  let shown = [];
  let burst = 0;

  window.KB.natif = true;
  window.Capacitor = {
    isPluginAvailable: () => true,
    Plugins: {
      KbCamera: {
        addListener: (type, listener) => { listeners[type] = listener; return Promise.resolve({ remove() {} }); },
        ouvrir: () => Promise.resolve({ largeur: 3840, hauteur: 2160 }),
        fermer: done, regler: done, stop: done, lampe: done,
        rafale: () => {
          burst += 1;
          const rafale = burst;
          setTimeout(() => {
            emit('prise', { rafale, ms: 900, n: 6 });
            for (let i = 0; i < 2; i++) emit('lecture', { rafale, lignes: shown, nettete: 80, ms: 120 });
          }, 30);
          return Promise.resolve({ rafale });
        },
      },
    },
  };

  window.montrer = (nom, numero) => {
    // Trois regards à vide : la carte d'avant est partie.
    shown = [];
    for (let i = 0; i < 3; i++) emit('veille', { ms: 50, lignes: shown });
    shown = [
      { t: nom, b: [100, 40, 400, 40] },
      { t: 'Faiblesse', b: [60, 850, 100, 20] },
      { t: numero, b: [60, 940, 300, 20] },
    ];
    for (let i = 0; i < 2; i++) emit('veille', { ms: 50, lignes: shown });
  };
}

/** Attend que le noyau ait chargé la collection et que le thème ait dessiné son écran. */
export const themeReady = (page) => page.waitForFunction(
  () => window.KIBOTOS?.cards?.length && !document.querySelector('#kb-systeme')?.shadowRoot?.querySelector('.voile'),
);

/** Ce qui dépasse de l'écran en largeur, en pixels : le téléphone dézoomerait toute la page. */
export const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
