/*
 * Une page dont on tient l'horloge : rien ne bouge tant qu'on ne demande pas
 * l'image suivante. Chaque image d'une animation est calculée, pas filmée : la
 * machine peut être lente, le mouvement reste régulier. Deux pièces de Chrome :
 * le temps virtuel (minuteries, `performance.now`) et `beginFrame` (styles,
 * animations, composition, capture).
 */
export const CADENCE = 24;
const PAS = 1000 / CADENCE;
const ESSAIS = 500;

export class Page {
  constructor({ session, fermer }) {
    this.session = session;
    this.fermer = fermer;
    this.erreurs = [];
    session.on('Runtime.exceptionThrown', ({ exceptionDetails: e }) => this.erreurs.push(e.exception?.description ?? e.text));
  }

  async preparer({ largeur, hauteur, echelle, tactile, cookie, base }) {
    const { send } = this.session;
    Object.assign(this, { largeur, hauteur, base });
    await Promise.all([send('Page.enable'), send('Runtime.enable'), send('Network.enable')]);
    await send('Emulation.setDeviceMetricsOverride', {
      width: largeur, height: hauteur, deviceScaleFactor: echelle, mobile: tactile,
      screenOrientation: largeur > hauteur ? { type: 'landscapePrimary', angle: 90 } : { type: 'portraitPrimary', angle: 0 },
    });
    if (tactile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await send('Emulation.setLocaleOverride', { locale: 'fr-FR' });
    if (cookie) {
      const [name, value] = cookie.split('=');
      await send('Network.setCookie', { name, value, url: base });
    }
    const { virtualTimeTicksBase } = await send('Emulation.setVirtualTimePolicy', { policy: 'pause' });
    this.ticks = virtualTimeTicksBase;
    return this;
  }

  /** Avance l'horloge de `ms` ; `reseau` : elle s'arrête tant qu'une requête est en vol. */
  async temps(ms, reseau) {
    let ranger;
    const fini = new Promise((resolve) => { ranger = this.session.on('Emulation.virtualTimeBudgetExpired', resolve); });
    await this.session.send('Emulation.setVirtualTimePolicy', { policy: reseau ? 'pauseIfNetworkFetchesPending' : 'advance', budget: ms });
    await fini;
    ranger();
    this.ticks += ms;
  }

  /** L'image suivante ; `capture` : ses octets, en PNG. */
  async image({ capture = false, reseau = false } = {}) {
    await this.temps(PAS, reseau);
    const { screenshotData } = await this.session.send('HeadlessExperimental.beginFrame', {
      frameTimeTicks: this.ticks, interval: PAS, ...(capture ? { screenshot: { format: 'png', optimizeForSpeed: true } } : {}),
    });
    return screenshotData ? Buffer.from(screenshotData, 'base64') : null;
  }

  async avancer(ms, reseau = true) {
    for (let t = 0; t < ms; t += PAS) await this.image({ reseau });
  }

  /** Exécute une fonction dans la page et rend son résultat. */
  async dans(fonction, ...parametres) {
    const { result, exceptionDetails } = await this.session.send('Runtime.evaluate', {
      expression: `(${fonction})(...${JSON.stringify(parametres)})`, returnByValue: true, userGesture: true,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  }

  /** Fait passer le temps jusqu'à ce que la page dise vrai. */
  async jusqua(fonction, ...parametres) {
    for (let essai = 0; essai < ESSAIS; essai += 1) {
      const vrai = await this.dans(fonction, ...parametres).catch(() => false);
      if (vrai) return vrai;
      await this.image({ reseau: true });
    }
    throw new Error(`jamais vrai : ${fonction} ${JSON.stringify(parametres)} ${this.erreurs.join(' · ')}`);
  }

  async aller(adresse) {
    await this.session.send('Page.navigate', { url: new URL(adresse, this.base).href });
    await this.avancer(200);
  }

  async toucher(x, y) {
    const point = { x, y, button: 'left', clickCount: 1 };
    await this.session.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...point });
    await this.session.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point });
  }
}
