import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { renameSync, statSync } from 'node:fs';
import path from 'node:path';
import { CADENCE } from './page.mjs';

const ENSEMBLE = 2;
let enCours = 0;
const file = [];

/** Deux encodages à la fois au plus : la machine est partagée. */
async function chacunSonTour(travail) {
  if (enCours >= ENSEMBLE) await new Promise((resolve) => { file.push(resolve); });
  enCours += 1;
  try { return await travail(); } finally { enCours -= 1; file.shift()?.(); }
}

function ffmpeg(reglages, entree = 'ignore') {
  const processus = spawn('ffmpeg', ['-y', '-loglevel', 'error', ...reglages], { stdio: [entree, 'ignore', 'pipe'] });
  let plainte = '';
  processus.stderr.on('data', (morceau) => { plainte += morceau; });
  processus.stdin?.on('error', () => { /* la plainte de ffmpeg dira pourquoi */ });
  const fini = once(processus, 'close').then(([code]) => { if (code) throw new Error(`ffmpeg : ${plainte.slice(-600)}`); });
  return { processus, fini };
}

/** Un film sans perte, image après image, à la largeur de sortie : on peut ensuite l'encoder autant de fois qu'on veut. */
export function ouvrirFilm(fichier, largeur) {
  const { processus, fini } = ffmpeg([
    '-f', 'image2pipe', '-framerate', String(CADENCE), '-c:v', 'png', '-i', '-',
    '-vf', `scale=${largeur}:-2:flags=lanczos`, '-c:v', 'libx264rgb', '-qp', '0', '-preset', 'ultrafast', fichier,
  ], 'pipe');
  return {
    async image(png) { if (!processus.stdin.write(png)) await once(processus.stdin, 'drain'); },
    async fermer() { processus.stdin.end(); await fini; },
  };
}

/*
 * La fin de la boucle se fond dans les images d'avant son début : ce qui bouge
 * tout seul (bulles, braises, poussière) ne saute pas quand elle recommence.
 */
const boucler = (images, amorce) => `[0:v]trim=start_frame=${amorce},setpts=PTS-STARTPTS[a];[0:v]trim=end_frame=${amorce},setpts=PTS-STARTPTS[b];`
  + `[a][b]xfade=transition=fade:duration=${amorce / CADENCE}:offset=${(images - 2 * amorce) / CADENCE}`;

const H264 = [
  '-c:v', 'libx264', '-profile:v', 'high', '-x264-params', 'keyint=infinite:ref=6:bframes=8:aq-mode=3:rc-lookahead=72',
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
];
/** La qualité visée ; un film plus lourd que son budget passe en deux passes, au débit qui le remplit. */
const QUALITE = 24;

/** Le mp4 d'une animation et son affiche, sa première image. Rend son poids en ko et la façon dont il a été tenu. */
export async function encoderFilm(source, dossier, cle, { images, amorce, budget, brouillon }) {
  // Écrit à côté puis renommé : un autre morceau qui dresse l'index ne lit jamais un film inachevé.
  const mp4 = path.join(dossier, `.${cle}.mp4`);
  const filtre = ['-filter_complex', `${boucler(images, amorce)},format=yuv420p,scale=out_color_matrix=bt709:out_range=tv`];
  const passer = (reglages, sortie) => ffmpeg(['-i', source, ...filtre, '-an', ...H264, '-preset', brouillon ? 'fast' : 'slower', ...reglages, ...sortie]).fini;
  const poids = () => Math.round(statSync(mp4).size / 1000);
  let tenu = `crf ${QUALITE}`;
  await chacunSonTour(async () => {
    await passer(['-crf', String(QUALITE)], ['-movflags', '+faststart', mp4]);
    if (poids() <= budget) return;
    tenu = `${poids()} ko ramenés au budget`;
    const debit = ['-b:v', `${Math.floor((budget * 0.97 * 8 * CADENCE) / (images - amorce))}k`, '-passlogfile', `${source}.passe`];
    await passer([...debit, '-pass', '1'], ['-f', 'null', '-']);
    await passer([...debit, '-pass', '2'], ['-movflags', '+faststart', mp4]);
  });
  await ffmpeg(['-i', source, '-vf', `select=eq(n\\,${amorce})`, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '62', '-compression_level', '6', path.join(dossier, `${cle}.webp`)]).fini;
  const ko = poids();
  renameSync(mp4, path.join(dossier, `${cle}.mp4`));
  return { ko, tenu };
}

/** Une image fixe, en WebP, à la largeur voulue ; la qualité baisse d'un cran tant qu'elle dépasse son budget. */
export async function encoderImage(png, dossier, cle, { largeur, budget }) {
  const sortie = path.join(dossier, `${cle}.webp`);
  for (let qualite = 84; ; qualite -= 6) {
    const { processus, fini } = ffmpeg([
      '-f', 'image2pipe', '-c:v', 'png', '-i', '-', '-vf', `scale=${largeur}:-2:flags=lanczos`, '-frames:v', '1',
      '-c:v', 'libwebp', '-quality', String(qualite), '-compression_level', '6', sortie,
    ], 'pipe');
    processus.stdin.end(png);
    await fini;
    const ko = Math.round(statSync(sortie).size / 1000);
    if (ko <= budget || qualite <= 48) return { ko, qualite };
  }
}
