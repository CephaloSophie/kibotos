import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/*
 * Chrome sans fenêtre, piloté par son protocole : Playwright ne sait pas
 * demander une page dont on tient l'horloge (`enableBeginFrameControl`).
 */
const NAVIGATEURS = '/opt/pw-browsers';
const DRAPEAUX = [
  '--headless', '--no-sandbox', '--remote-debugging-port=0', '--no-first-run', '--mute-audio', '--hide-scrollbars',
  '--enable-begin-frame-control', '--run-all-compositor-stages-before-draw', '--disable-new-content-rendering-timeout',
  '--disable-threaded-animation', '--disable-threaded-scrolling', '--disable-checker-imaging', '--disable-image-animation-resync',
  '--font-render-hinting=none', '--force-color-profile=srgb', '--disable-lcd-text', '--no-proxy-server',
];

function executable() {
  if (process.env.CHROME_HEADLESS_SHELL) return process.env.CHROME_HEADLESS_SHELL;
  const version = existsSync(NAVIGATEURS) && readdirSync(NAVIGATEURS).filter((d) => d.startsWith('chromium_headless_shell-')).sort().at(-1);
  if (!version) throw new Error('chrome-headless-shell introuvable : donnez son chemin dans CHROME_HEADLESS_SHELL');
  return `${NAVIGATEURS}/${version}/chrome-headless-shell-linux64/chrome-headless-shell`;
}

const adresseDe = (processus) => new Promise((resolve, reject) => {
  let sortie = '';
  processus.stderr.on('data', (morceau) => {
    sortie += morceau;
    const trouve = sortie.match(/DevTools listening on (ws:\S+)/);
    if (trouve) resolve(trouve[1]);
  });
  processus.once('exit', (code) => reject(new Error(`Chrome s'est arrêté (${code}) : ${sortie.slice(-500)}`)));
});

/** Le fil vers Chrome : une seule prise, toutes les pages dessus. */
class Fil {
  constructor(prise) {
    this.prise = prise;
    this.suivant = 1;
    this.attentes = new Map();
    this.ecoutes = new Map();
    prise.addEventListener('message', ({ data }) => this.recevoir(JSON.parse(data)));
  }

  recevoir({ id, sessionId, method, params, result, error }) {
    if (!id) {
      this.ecoutes.get(`${sessionId ?? ''} ${method}`)?.forEach((f) => f(params));
      return;
    }
    const { resolve, reject, quoi } = this.attentes.get(id);
    this.attentes.delete(id);
    if (error) reject(new Error(`${quoi} : ${error.message}`)); else resolve(result);
  }

  envoyer(method, params = {}, sessionId = undefined) {
    const id = this.suivant;
    this.suivant += 1;
    return new Promise((resolve, reject) => {
      this.attentes.set(id, { resolve, reject, quoi: method });
      this.prise.send(JSON.stringify({ id, method, params, sessionId }));
    });
  }

  /** Une session : mêmes gestes, pour une seule page. */
  session(sessionId) {
    return {
      send: (method, params) => this.envoyer(method, params, sessionId),
      on: (method, f) => {
        const cle = `${sessionId} ${method}`;
        if (!this.ecoutes.has(cle)) this.ecoutes.set(cle, new Set());
        this.ecoutes.get(cle).add(f);
        return () => this.ecoutes.get(cle).delete(f);
      },
    };
  }
}

export async function lancerChrome() {
  const profil = mkdtempSync(path.join(os.tmpdir(), 'kibotos-captures-'));
  const processus = spawn(executable(), [...DRAPEAUX, `--user-data-dir=${profil}`], { stdio: ['ignore', 'ignore', 'pipe'] });
  const prise = new WebSocket(await adresseDe(processus));
  await new Promise((resolve, reject) => { prise.addEventListener('open', resolve); prise.addEventListener('error', reject); });
  const fil = new Fil(prise);

  return {
    /** Une page neuve, dans son propre contexte : ni cookie ni réglage partagés. */
    async onglet(largeur, hauteur) {
      const { browserContextId } = await fil.envoyer('Target.createBrowserContext');
      const { targetId } = await fil.envoyer('Target.createTarget', { url: 'about:blank', width: largeur, height: hauteur, browserContextId, enableBeginFrameControl: true });
      const { sessionId } = await fil.envoyer('Target.attachToTarget', { targetId, flatten: true });
      return { session: fil.session(sessionId), fermer: () => fil.envoyer('Target.disposeBrowserContext', { browserContextId }) };
    },
    async fermer() {
      const fini = new Promise((resolve) => { processus.once('exit', resolve); });
      processus.kill();
      await fini;
      rmSync(profil, { recursive: true, force: true, maxRetries: 5 });
    },
  };
}
