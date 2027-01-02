import { fakeNativeCamera } from '../../e2e/support/phone.mjs';

/* Les écrans du noyau mobile qui demandent un geste avant la photo : le mur, le carnet, le lecteur. */

/** Le livre du milieu sort du rayon : on en choisit un qui a des voisins des deux côtés. */
export async function ouvrirLeRayon(page) {
  await page.dans((titre) => {
    const livres = [...document.querySelectorAll('[data-kb-livre]')];
    const livre = livres.find((l) => l.textContent.includes(titre)) ?? livres[3];
    livre.kbRayon.aller(livre, 'auto');
  }, '30ᵉ Anniversaire');
  await page.avancer(1200);
}

export async function ouvrirLeMur(page) {
  await page.dans(() => window.KB.aller('tous-les-classeurs'));
  await page.avancer(1500);
}

export async function ouvrirLeCarnet(page) {
  await page.dans(() => window.KB.aller('carnet'));
  await page.avancer(2000);
}

/** La carte montrée à la caméra : Évoli, illustration rare de Règne Delta. */
const CARTE = { index: 114, nom: 'Évoli', numero: 'DLRFR 114/103' };

/*
 * Ce que l'objectif verrait : la carte posée sur une table, un peu de travers.
 * Dans l'APK, cette image est celle de CameraX, sous la page rendue transparente ;
 * ici, seule la caméra est remplacée, le viseur est le vrai.
 */
const POSER_LA_CARTE = (index) => {
  const { image } = window.KIBOTOS.cards.find((c) => c.index === index);
  const cadre = document.querySelector('.kb-lecteur-hote').shadowRoot.querySelector('.cadre').getBoundingClientRect();
  const table = document.createElement('div');
  table.style.cssText = 'position:fixed;inset:0;z-index:0;visibility:visible!important;'
    + 'background:radial-gradient(120% 80% at 30% 20%,#8d7a63,#5b4a3a 55%,#33291f)';
  const carte = document.createElement('img');
  carte.src = image;
  carte.style.cssText = `position:absolute;left:${cadre.left}px;top:${cadre.top}px;width:${cadre.width}px;height:${cadre.height}px;`
    + 'object-fit:contain;transform:rotate(-2.2deg) scale(.93);border-radius:12px;filter:drop-shadow(0 10px 14px rgba(0,0,0,.55)) brightness(.97)';
  table.append(carte);
  document.body.prepend(table);
};

const VISEUR_PRET = () => Boolean(window.KBLecteur?.actif() && window.KBLecteur.diagnostic() && document.querySelector('.kb-lecteur-hote'));

async function ouvrirLeViseur(page, mode) {
  await page.dans(fakeNativeCamera);
  await page.dans((m) => { window.KB.lecteur.accorder(true); window.KB.lecteur[m](); }, mode);
  await page.jusqua(VISEUR_PRET);
  await page.avancer(600);
  await page.dans(POSER_LA_CARTE, CARTE.index);
  await page.avancer(400);
}

const montrer = (page) => page.dans((nom, numero) => window.montrer(nom, numero), CARTE.nom, CARTE.numero);

/** Le lecteur, à chacun de ses moments : on vise, on peut relâcher, la carte est trouvée ; et « Vérifier ». */
export function scenesDuLecteur({ ecran, photo, adresse, pret }) {
  const scene = (cle, theme, avant) => ({ cle, ecran, serie: 'delta', adresse: adresse(theme), pret, avant, repos: 0, ...photo });
  return [
    scene('lecteur-vise', 'mer', async (page) => {
      await ouvrirLeViseur(page, 'ouvrir');
      // La rafale est lancée, ses images ne sont pas encore prises.
      await page.dans(() => { window.Capacitor.Plugins.KbCamera.rafale = () => Promise.resolve({ rafale: 1 }); });
      await montrer(page);
      await page.avancer(500);
    }),
    scene('lecteur-rideau', 'mer', async (page) => {
      await ouvrirLeViseur(page, 'ouvrir');
      await montrer(page);
      await page.avancer(520);
    }),
    scene('lecteur-trouvee', 'mer', async (page) => {
      await ouvrirLeViseur(page, 'ouvrir');
      await montrer(page);
      await page.avancer(2600);
    }),
    scene('verifier', 'mer', async (page) => {
      await ouvrirLeViseur(page, 'verifier');
      await montrer(page);
      await page.avancer(1800);
    }),
  ];
}
