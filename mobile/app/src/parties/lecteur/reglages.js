/** Les seuils du lecteur, mesurés sur de vraies cartes (mobile/LECTEUR.md). */
export const KB = window.KB;
export const VENDOR = KB.racine + 'vendor/tesseract/';

export const RAFALE_N = 6, RAFALE_MS = 900;     // 6 images en 0,9 s, la demande de l'architecte
export const PRESENCE_LIGNES = 3;               // lignes de texte dans le cadre : une carte est là
export const PRESENCE_TOURS = 2;                // deux veilles de suite (≈ 0,4 s) avant la rafale
export const SEUIL_FLOU_NATIF = 30;             // netteté de la rafale sous laquelle on conseille de s'éloigner
export const DIFFERENTE_MOTS = 0.3;             // mots communs sous lesquels la carte a changé

/* Une carte fait 63 × 88 mm ; la référence est en bas à gauche. Trois bandes, à tour de
   rôle : la carte n'est jamais posée au millimètre, ni toujours à la taille du cadre. */
export const BANDES = [
  { x0: 0.0, x1: 0.62, y0: 0.845, y1: 1.0 },
  { x0: 0.0, x1: 0.62, y0: 0.9, y1: 1.04 },
  { x0: 0.0, x1: 0.62, y0: 0.775, y1: 0.93 }
];
// Hauteur de la bande envoyée au moteur : celle de la caméra, entre ces deux bornes. Réduire
// une bande de 4K à 170 px ramenait le numéro à 17 px, quand la caméra en donnait 26.
export const HAUTEUR_BANDE_MIN = 170, HAUTEUR_BANDE_MAX = 320;
export const VOTES = 3;                         // la même carte sur 2 lectures des 3 dernières
export const DIFFERENTE = 0.55;                 // corrélation sous laquelle l'image a changé
export const SEUIL_FLOU = 45;                   // sous ce seuil, la bande est floue : voir nettete()
export const VEILLE_MS = 150;                   // la veille, au plus souvent (voir veille())
export const ILLISIBLE_MS = 4500;               // une carte lue sans succès depuis 4,5 s : illisible

export const PAUSE_MS = 120000;                 // la batterie compte (et la chaleur : section 16)
export const BULLE_MS = 2600;
export const RETOUR_MS = 1300;                  // un signal (illisible, floue) reste affiché
export const RIDEAU_MIN = 700;                  // le rideau reste au moins ce temps : plus court, il ferait un éclair
export const RIDEAU_TROUVEE = 280, RIDEAU_RIEN = 420; // sa fin : la carte arrive, ou c'est à refaire
export const RIDEAU_MAX = 9000;                 // sans réponse du moteur, il se relève de lui-même
export const CLICHES_N = 3, CLICHES_MS = 140;   // la rafale du navigateur : trois images de plus, puis le rideau
export const CLE_CAMERA = 'kb.lecteur.camera';
export const LANGUES = ['FR', 'EN', 'DE', 'IT', 'ES', 'PT', 'NL', 'PL', 'RU', 'JA', 'JP', 'KO', 'ZH', 'CN', 'TW', 'ID', 'TH'];
