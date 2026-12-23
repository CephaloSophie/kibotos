/** Les sept thèmes de l'application mobile, et trois couleurs de chacun. */
export const THEMES_SIM = [
  { id: 'electrique', nom: 'Haute tension', matiere: 'Électrique', nuancier: ['#0A0C0F', '#FFD60A', '#A6E1FF'] },
  { id: 'plante', nom: 'L’herbier', matiere: 'Plante', nuancier: ['#F4EDDB', '#3E6837', '#A54C26'] },
  { id: 'mer', nom: 'Le grand large', matiere: 'Mer', nuancier: ['#0B5A7E', '#DCC9A0', '#FF7A62'] },
  { id: 'sable', nom: 'Les dunes', matiere: 'Sable', nuancier: ['#F4ECDF', '#CB9871', '#A8441D'] },
  { id: 'feu', nom: 'La forge', matiere: 'Feu', nuancier: ['#120C0A', '#FF7A1F', '#FFC24A'] },
  { id: 'craft', nom: 'L’atelier papier', matiere: 'Craft', nuancier: ['#B48A5A', '#DDE7EC', '#B0362B'] },
  { id: 'arcade', nom: 'La borne', matiere: 'Arcade', nuancier: ['#0C0A15', '#FFD23F', '#FF5CCF'] },
];

/** Durée du tour de page de chaque thème, en ms, reprise de son app.js. */
export const DUREES = { electrique: 480, plante: 620, mer: 800, sable: 760, feu: 640, craft: 700, arcade: 620 };
