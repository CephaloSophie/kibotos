import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

/*
 * Les visuels des deux séries montrées, pris chez TCGdex, en 600 × 825.
 * Ils restent dans un dossier de travail, jamais dans le dépôt ni dans
 * `public/images` : ce ne sont pas les nôtres (docs/juridique.md).
 */
const API = 'https://api.tcgdex.net/v2/fr';
const ENSEMBLE = 6;

/** Série de Kibôtos → identifiant du set chez TCGdex et nombre de cartes numérotées. */
export const SETS = { delta: { id: 'me06', cartes: 141 }, 30: { id: '30th', cartes: 158 } };

const lireJson = async (url) => {
  const reponse = await fetch(url);
  if (!reponse.ok) throw new Error(`${url} : ${reponse.status}`);
  return reponse.json();
};

async function prendreCarte(resume, dossier, id) {
  const fichier = path.join(dossier, `${resume.localId}.webp`);
  const detail = await lireJson(`${API}/cards/${resume.id}`);
  if (!existsSync(fichier) && resume.image) {
    const image = await fetch(`${resume.image}/high.webp`);
    if (image.ok) writeFileSync(fichier, Buffer.from(await image.arrayBuffer()));
  }
  return {
    localId: resume.localId, name: resume.name, rarity: detail.rarity, prix: detail.pricing?.cardmarket?.avg ?? null,
    image: existsSync(fichier) ? `${id}/${resume.localId}.webp` : null, variants: detail.variants,
  };
}

async function prendreSet(id, visuels) {
  const dossier = path.join(visuels, id);
  mkdirSync(dossier, { recursive: true });
  const set = await lireJson(`${API}/sets/${id}`);
  const cartes = [];
  let suivante = 0;
  const suivre = async () => {
    while (suivante < set.cards.length) {
      const n = suivante;
      suivante += 1;
      cartes[n] = await prendreCarte(set.cards[n], dossier, id);
    }
  };
  await Promise.all(Array.from({ length: ENSEMBLE }, suivre));
  writeFileSync(path.join(visuels, `${id}.json`), JSON.stringify({ id, name: set.name, cards: cartes }, null, 1));
}

const complet = ({ id, cartes }, visuels) => existsSync(path.join(visuels, `${id}.json`))
  && Array.from({ length: cartes }, (_, i) => `${String(i + 1).padStart(3, '0')}.webp`).every((f) => existsSync(path.join(visuels, id, f)));

/** Les fiches des deux séries, visuels présents sur le disque ; ce qui manque est téléchargé (derrière un proxy : NODE_USE_ENV_PROXY=1). */
export async function visuelsPrets(visuels) {
  const fiches = {};
  for (const [cle, set] of Object.entries(SETS)) {
    if (!complet(set, visuels)) {
      console.log(`Visuels de ${set.id} : téléchargement chez TCGdex…`);
      await prendreSet(set.id, visuels);
    }
    const { cards } = JSON.parse(readFileSync(path.join(visuels, `${set.id}.json`), 'utf8'));
    fiches[cle] = cards.filter((c) => /^\d+$/.test(c.localId)).slice(0, set.cartes)
      .map((c) => ({ nom: c.name, rarete: c.rarity, prix: c.prix, fichier: path.join(visuels, set.id, `${c.localId}.webp`) }));
  }
  return fiches;
}
