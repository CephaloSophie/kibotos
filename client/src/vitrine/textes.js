/*
 * Les textes de la vitrine, en français et en anglais. Chaque page du
 * classeur a les siens ; `typo()` pose les espaces insécables du français.
 */

export const LANGUES = ['fr', 'en'];

export const TEXTES = {
  fr: {
    titreDoc: 'Kibôtos — le coffre de vos cartes à collectionner',
    description: 'Kibôtos range votre collection de cartes comme un vrai classeur : chaque carte à sa place, chaque page qu’on tourne, chaque manque visible d’un coup d’œil.',
    nav: {
      precedent: 'Précédent',
      suivant: 'Suivant',
      menu: 'Aller à une page',
      langue: 'Langue',
      entrer: 'Se connecter',
      ouvrir: 'Ma collection',
      pageSur: (a, n) => `${a} sur ${n}`,
      annonce: (titre) => `Page : ${titre}`,
      onglets: 'Intercalaires du classeur',
    },
    indice: {
      molette: 'Faites défiler pour ouvrir le classeur',
      balayer: 'Balayez pour tourner la page',
    },
    onglets: ['Entrer', 'Classeurs', 'Thèmes', 'Lecteur', 'Collections', 'Partout'],
    pages: {
      couverture: 'Couverture',
      p0: 'Entrer',
      p1: 'Bienvenue',
      p2: 'Vos classeurs',
      p3: 'Plusieurs fois',
      p4: 'Sept thèmes',
      p5: 'Démonstration',
      p6: 'Lecteur de cartes',
      p7: 'Tableaux de bord',
      p8: 'Collections',
      p9: 'Échanges',
      p10: 'Partout',
      p11: 'Commencer',
      dos: 'Cephalo Sophie',
    },
    couverture: {
      sous: 'Le coffre de vos cartes',
      edition: 'Édition',
    },
    entrer: {
      kicker: 'Entrer',
      titre: 'Votre classeur vous attend',
      connexion: 'Se connecter',
      inscription: 'Créer un compte',
      identifiant: 'Identifiant',
      nom: 'Nom affiché',
      nomAide: 'Facultatif : ce que les autres verront.',
      motDePasse: 'Mot de passe',
      motDePasseAide: '8 caractères au moins.',
      seConnecter: 'Ouvrir mon classeur',
      creer: 'Créer mon compte',
      attente: 'Un instant…',
      fermee: 'Les inscriptions sont fermées : demandez un compte à un administrateur.',
      installation: 'Aucun compte n’existe encore : créez le super administrateur sur le serveur (npm run setup:admin).',
      connecte: (nom) => `Bonjour, ${nom}.`,
      ouvrir: 'Ouvrir ma collection',
      deconnecter: 'Se déconnecter',
      expiree: 'Votre session a expiré : reconnectez-vous.',
      erreurs: {},
      version: (v) => `Kibôtos ${v}`,
    },
    p1: {
      kicker: 'Bienvenue',
      titre: 'Le coffre de vos cartes',
      lede: 'Kibôtos — κιβωτός, le coffre, l’arche — range votre collection comme un vrai classeur : chaque carte à sa place, chaque page qu’on tourne, chaque manque visible d’un coup d’œil.',
      atouts: [
        { t: 'Chaque exemplaire compté', d: 'Doublons, manquantes, cartes en un seul exemplaire : les comptes tombent juste.' },
        { t: 'Une série, plusieurs fois', d: 'Le deuxième exemplaire garnit le deuxième classeur, tout seul.' },
        { t: 'Sept thèmes sur mobile', d: 'Un même classeur, sept façons de le tenir en main.' },
        { t: 'Un lecteur de cartes', d: 'Montrez la carte à la caméra : elle rejoint le lot.' },
      ],
      suite: 'Tournez la page',
    },
    p2: {
      kicker: 'Vos classeurs',
      titre: 'Un classeur, pas un tableur',
      texte: 'Vos cartes rangées dans l’ordre des numéros, pochette après pochette, du 2 × 2 au 4 × 4. On tourne la page comme une vraie feuille, on va droit à la page d’une carte, les pages complètes portent leur marque.',
      transparentT: 'Pochettes transparentes',
      transparentD: 'Une pochette vide laisse voir au travers : le dos de la carte rangée de l’autre côté de la feuille, ou plus loin, floue, la suivante.',
      legende: ['carte détenue', 'vue au travers', 'pochette vide'],
    },
    p3: {
      kicker: 'Plusieurs fois',
      titre: 'Une série deux fois, trois fois…',
      texte: 'Le premier exemplaire d’une carte garnit le classeur 1, le deuxième le classeur 2. Rien à ranger à la main : vos saisies d’hier remplissent déjà vos classeurs de demain.',
      couverturesT: '24 couvertures',
      couverturesD: 'Seize couleurs et huit matières — or, cuir, holographique, marbre… — avec le titre et les chiffres que vous choisissez.',
    },
    p4: {
      kicker: 'Sept thèmes',
      titre: 'Sept univers pour un même classeur',
      texte: 'Sur téléphone, le classeur change d’habit : menu, gestes, sons et animations propres à chaque thème. Choisissez-en un, il s’ouvre en face.',
      choisir: 'Voir ce thème',
      themes: {
        electrique: 'Panneau de contrôle et éclairs d’arc.',
        plante: 'Planches d’herbier et mine de plomb.',
        mer: 'Hublots, sable et vague qui tourne la page.',
        sable: 'Grès, sceaux et vent du désert.',
        feu: 'Fonte, braises et bord incandescent.',
        craft: 'Carnets, kraft et coins qui se soulèvent.',
        arcade: 'Borne, néons et pixels.',
      },
    },
    p5: {
      kicker: 'Démonstration',
      titre: 'Un vrai classeur, en transparence',
      texte: 'Un classeur de 141 cartes tel que le montre l’application, pochettes transparentes : là où une carte manque, on voit au travers. Les cartes sont floutées.',
      pause: 'Mettre en pause',
      lecture: 'Reprendre',
      precedente: 'Page précédente du classeur',
      suivante: 'Page suivante du classeur',
      theme: 'Thème',
    },
    p6: {
      kicker: 'Lecteur de cartes',
      titre: 'Montrez la carte, elle entre au lot',
      texte: 'La caméra lit la carte — son nom et son numéro — et l’image est lue sur le téléphone. Des couleurs plutôt que des phrases : vert, reconnue ; orange, à refaire. Chaque carte s’affiche en grand avant d’être gardée.',
      clavier: 'Pas de caméra ? La saisie au clavier reste là.',
      etats: ['Reconnue', 'À refaire', 'Autre série'],
    },
    p7: {
      kicker: 'Tableaux de bord',
      titre: 'Votre collection, en chiffres justes',
      texte: 'Cartes différentes, exemplaires, doublons, exemplaires en trop, manquantes : un tableau de bord pour toute la collection, un par série, un par liste de favoris.',
      progression: 'cartes différentes',
      repartition: 'Cartes détenues…',
      fois: (n) => (n === '1' ? '1 fois' : `${n} fois`),
    },
    p8: {
      kicker: 'Collections',
      titre: 'Toutes vos collections, une seule arche',
      texte: 'Chaque jeu a sa catégorie, son éditeur, ses séries — et vous passez de l’une à l’autre d’un geste.',
      priveeT: 'Votre propre série',
      priveeD: 'Une série absente ? Importez-la : elle reste privée, à vous seul.',
      mention: 'Les noms des jeux appartiennent à leurs éditeurs. Kibôtos n’est affilié à aucun d’eux.',
    },
    p9: {
      kicker: 'Échanges',
      titre: 'La collection telle qu’elle est vraiment',
      items: [
        { t: 'Échanger, donner, vendre', d: 'Depuis la fiche d’une carte, confirmé avant d’être écrit, annulable ensuite.' },
        { t: 'Inventaire', d: 'Comptez vos vraies cartes : Kibôtos montre les écarts, vous tranchez.' },
        { t: 'Historique', d: 'Chaque lot ajouté, chaque carte cédée, retrouvés et annulables.' },
      ],
    },
    p10: {
      kicker: 'Partout',
      titre: 'Sur l’ordinateur et dans la poche',
      texte: 'Le web pour ranger en grand, le téléphone pour ajouter sur le vif. Votre collection vous appartient : exportez-la quand vous voulez.',
      web: 'Version web',
      mobile: 'Version mobile',
    },
    p11: {
      titre: 'Prêt à ranger vos cartes ?',
      texte: 'Un compte, et votre premier classeur s’ouvre.',
      bouton: 'Entrer dans Kibôtos',
      boutonConnecte: 'Ouvrir ma collection',
    },
    dos: {
      maison: 'la maison de Kibôtos',
      lien: 'cephalosophie.com',
      lienAide: 'Le site de Cephalo Sophie (nouvel onglet)',
    },
    simulation: 'Simulation d’un classeur dans le thème',
  },

  en: {
    titreDoc: 'Kibôtos — the chest for your trading cards',
    description: 'Kibôtos keeps your trading card collection like a real binder: every card in its pocket, every page to turn, every gap visible at a glance.',
    nav: {
      precedent: 'Previous',
      suivant: 'Next',
      menu: 'Go to a page',
      langue: 'Language',
      entrer: 'Sign in',
      ouvrir: 'My collection',
      pageSur: (a, n) => `${a} of ${n}`,
      annonce: (titre) => `Page: ${titre}`,
      onglets: 'Binder dividers',
    },
    indice: {
      molette: 'Scroll to open the binder',
      balayer: 'Swipe to turn the page',
    },
    onglets: ['Sign in', 'Binders', 'Themes', 'Reader', 'Collections', 'Anywhere'],
    pages: {
      couverture: 'Cover',
      p0: 'Sign in',
      p1: 'Welcome',
      p2: 'Your binders',
      p3: 'Many times',
      p4: 'Seven themes',
      p5: 'Demo',
      p6: 'Card reader',
      p7: 'Dashboards',
      p8: 'Collections',
      p9: 'Trades',
      p10: 'Anywhere',
      p11: 'Get started',
      dos: 'Cephalo Sophie',
    },
    couverture: {
      sous: 'The chest for your cards',
      edition: 'Edition',
    },
    entrer: {
      kicker: 'Sign in',
      titre: 'Your binder is waiting',
      connexion: 'Sign in',
      inscription: 'Create an account',
      identifiant: 'Username',
      nom: 'Display name',
      nomAide: 'Optional: what others will see.',
      motDePasse: 'Password',
      motDePasseAide: 'At least 8 characters.',
      seConnecter: 'Open my binder',
      creer: 'Create my account',
      attente: 'One moment…',
      fermee: 'Sign-ups are closed: ask an administrator for an account.',
      installation: 'No account exists yet: create the super administrator on the server (npm run setup:admin).',
      connecte: (nom) => `Hello, ${nom}.`,
      ouvrir: 'Open my collection',
      deconnecter: 'Sign out',
      expiree: 'Your session has expired: please sign in again.',
      erreurs: {
        400: 'Please check the username and password.',
        401: 'Wrong username or password.',
        403: 'This action is not allowed for this account.',
        409: 'This username is already taken.',
        429: 'Too many attempts: please wait a moment.',
      },
      version: (v) => `Kibôtos ${v}`,
    },
    p1: {
      kicker: 'Welcome',
      titre: 'The chest for your cards',
      lede: 'Kibôtos — κιβωτός, the chest, the ark — keeps your collection like a real binder: every card in its pocket, every page to turn, every gap visible at a glance.',
      atouts: [
        { t: 'Every copy counted', d: 'Duplicates, missing cards, singles: the numbers always add up.' },
        { t: 'One set, many times', d: 'Your second copy fills your second binder, on its own.' },
        { t: 'Seven mobile themes', d: 'One binder, seven ways to hold it.' },
        { t: 'A card reader', d: 'Show the card to the camera: it joins your batch.' },
      ],
      suite: 'Turn the page',
    },
    p2: {
      kicker: 'Your binders',
      titre: 'A binder, not a spreadsheet',
      texte: 'Your cards in number order, pocket after pocket, from 2 × 2 to 4 × 4. Turn the page like a real sheet, jump straight to any card’s page, and see complete pages marked.',
      transparentT: 'See-through pockets',
      transparentD: 'An empty pocket lets you see through: the back of the card stored on the other side of the sheet or, further away and blurred, the next one.',
      legende: ['card owned', 'seen through', 'empty pocket'],
    },
    p3: {
      kicker: 'Many times',
      titre: 'One set, twice, three times…',
      texte: 'The first copy of a card fills binder 1, the second fills binder 2. Nothing to sort by hand: what you entered yesterday already fills tomorrow’s binders.',
      couverturesT: '24 covers',
      couverturesD: 'Sixteen colours and eight materials — gold, leather, holographic, marble… — with the title and figures you choose.',
    },
    p4: {
      kicker: 'Seven themes',
      titre: 'Seven worlds, one binder',
      texte: 'On your phone, the binder changes clothes: menu, gestures, sounds and animations unique to each theme. Pick one and it opens on the facing page.',
      choisir: 'Show this theme',
      themes: {
        electrique: 'Control panel and arc flashes.',
        plante: 'Herbarium sheets and pencil lines.',
        mer: 'Portholes, sand, and a wave that turns the page.',
        sable: 'Sandstone, seals and desert wind.',
        feu: 'Cast iron, embers and a glowing edge.',
        craft: 'Notebooks, kraft paper and lifting corners.',
        arcade: 'Cabinet, neon and pixels.',
      },
    },
    p5: {
      kicker: 'Demo',
      titre: 'A real binder, see-through',
      texte: 'A 141-card binder as the app shows it, with see-through pockets: where a card is missing, you see through. The cards are blurred.',
      pause: 'Pause',
      lecture: 'Play',
      precedente: 'Previous binder page',
      suivante: 'Next binder page',
      theme: 'Theme',
    },
    p6: {
      kicker: 'Card reader',
      titre: 'Show the card, it joins your batch',
      texte: 'The camera reads the card — its name and number — and the picture is read on the phone. Colours rather than sentences: green, recognised; orange, try again. Every card is shown large before it is kept.',
      clavier: 'No camera? Typing still works.',
      etats: ['Recognised', 'Try again', 'Other set'],
    },
    p7: {
      kicker: 'Dashboards',
      titre: 'Your collection, by the right numbers',
      texte: 'Different cards, copies, duplicates, spare copies, missing cards: one dashboard for the whole collection, one per set, one per favourites list.',
      progression: 'different cards',
      repartition: 'Cards owned…',
      fois: (n) => (n === '1' ? 'once' : `${n} times`),
    },
    p8: {
      kicker: 'Collections',
      titre: 'All your collections, one ark',
      texte: 'Each game has its category, its publisher, its sets — and you switch from one to another in a tap.',
      priveeT: 'Your own set',
      priveeD: 'A set is missing? Import it: it stays private, yours alone.',
      mention: 'Game names belong to their publishers. Kibôtos is not affiliated with any of them.',
    },
    p9: {
      kicker: 'Trades',
      titre: 'Your collection as it really is',
      items: [
        { t: 'Trade, give, sell', d: 'From a card’s page, confirmed before it is saved, and undoable afterwards.' },
        { t: 'Stocktake', d: 'Count your real cards: Kibôtos shows the gaps, you decide.' },
        { t: 'History', d: 'Every batch added, every card given away, found again and undoable.' },
      ],
    },
    p10: {
      kicker: 'Anywhere',
      titre: 'On your computer and in your pocket',
      texte: 'The web to sort things out on a big screen, the phone to add cards on the spot. Your collection is yours: export it whenever you like.',
      web: 'Web version',
      mobile: 'Mobile version',
    },
    p11: {
      titre: 'Ready to file your cards?',
      texte: 'One account, and your first binder opens.',
      bouton: 'Enter Kibôtos',
      boutonConnecte: 'Open my collection',
    },
    dos: {
      maison: 'the home of Kibôtos',
      lien: 'cephalosophie.com',
      lienAide: 'Cephalo Sophie’s website (new tab)',
    },
    simulation: 'Simulated binder in the theme',
  },
};

/** Espaces insécables du français : fines avant ; ! ? et dans les guillemets, normales avant les deux-points. */
export function typo(texte, langue) {
  if (langue !== 'fr' || typeof texte !== 'string') return texte;
  return texte
    .replace(/ ([;!?»])/g, '\u202f$1')
    .replace(/« /g, '«\u202f')
    .replace(/ :/g, '\u00a0:')
    .replace(/(\d) × (\d)/g, '$1\u00a0×\u00a0$2');
}

export function langueInitiale() {
  try {
    const param = new URLSearchParams(window.location.search).get('lang');
    if (LANGUES.includes(param)) return param;
    const gardee = window.localStorage.getItem('kb.vitrine.langue');
    if (LANGUES.includes(gardee)) return gardee;
  } catch { /* stockage refusé : la langue du navigateur décide */ }
  const nav = (navigator.languages?.[0] || navigator.language || 'fr').toLowerCase();
  return nav.startsWith('fr') ? 'fr' : 'en';
}
