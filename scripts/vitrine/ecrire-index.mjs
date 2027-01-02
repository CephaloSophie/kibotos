import { execFileSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const mesurer = (fichier) => {
  const sortie = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', fichier]);
  const { streams: [{ width, height }], format } = JSON.parse(sortie);
  return { largeur: width, hauteur: height, duree: Number(format?.duration ?? 0) };
};

const nomDe = (cle, suffixe) => `${cle.replace(/-(.)/g, (_, c) => c.toUpperCase())}${suffixe}`;

/** `captures/index.js` : chaque clé, ses fichiers et ses mesures, d'après ce qui est dans le dossier. */
export function ecrireIndex(dossier, cles) {
  const imports = [];
  const entrees = [];
  const importer = (cle, ext, suffixe) => {
    const nom = nomDe(cle, suffixe);
    imports.push(`import ${nom} from './${cle}.${ext}';`);
    return nom;
  };
  for (const cle of cles) {
    const fichier = (ext) => path.join(dossier, `${cle}.${ext}`);
    if (!existsSync(fichier('webp'))) continue;
    if (existsSync(fichier('mp4'))) {
      const { largeur, hauteur, duree } = mesurer(fichier('mp4'));
      const [mp4, affiche] = [importer(cle, 'mp4', 'Mp4'), importer(cle, 'webp', 'Affiche')];
      entrees.push(`  '${cle}': { mp4: ${mp4}, affiche: ${affiche}, largeur: ${largeur}, hauteur: ${hauteur}, duree: ${duree.toFixed(2)} },`);
    } else {
      const { largeur, hauteur } = mesurer(fichier('webp'));
      entrees.push(`  '${cle}': { image: ${importer(cle, 'webp', 'Image')}, largeur: ${largeur}, hauteur: ${hauteur} },`);
    }
  }
  writeFileSync(path.join(dossier, 'index.js'), [
    '/* Écrit par scripts/vitrine/captures.mjs : ne pas modifier à la main. */', ...imports, '',
    '/** Les vraies captures de l\'application : `{ mp4, affiche }` pour une animation, `{ image }` pour une image fixe. */',
    'export const CAPTURES = {', ...entrees, '};', '',
  ].join('\n'));
}
