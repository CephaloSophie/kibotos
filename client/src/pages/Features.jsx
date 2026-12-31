import { Link } from 'react-router-dom';
import {
  ArrowLeftRight, ArrowRight, BookOpen, Boxes, Calculator, ClipboardCheck, Copy,
  Download, Image, Layers, LayoutDashboard, Palette, Plus, Scan, Settings2, SlidersHorizontal,
  Shield, Smartphone, Sparkles, Star, Target, UserRound,
} from 'lucide-react';
import { Badge, cx } from '../components/ui.jsx';

/**
 * Tout ce que l'application sait faire, au même endroit.
 *
 * Cette page tient lieu de mémoire des besoins : chaque fonctionnalité
 * demandée y figure, pour qu'on voie d'un coup d'œil ce qui existe sans avoir
 * à fouiller les écrans.
 */
const SECTIONS = [
  {
    title: 'Compte et collections',
    icon: UserRound,
    to: '/compte',
    items: [
      ['Un compte par collectionneur', 'Connexion par identifiant et mot de passe ; chacun ne voit que sa propre collection, ses favoris, ses lots et ses échanges.'],
      ['Plusieurs collections', 'Pokémon, Yu-Gi-Oh!, Panini, Topps… Choisissez celles qui vous intéressent, ajoutez-en à tout moment depuis « Mon compte ». Chacune dit son éditeur : The Pokémon Company, Konami…'],
      ['Historique depuis son compte', '« Mon compte » mène aux lots d\'ajout et aux échanges, dons, ventes et pertes, chacun annulable.'],
      ['Passer de l\'une à l\'autre', 'Le sélecteur en haut de la navigation change de collection d\'un geste : séries, cartes et tableaux de bord suivent. « Toutes mes collections » les réunit.'],
      ['Appareils connectés', 'Voyez où vous êtes connecté et coupez une session. Changer de mot de passe déconnecte les autres appareils.'],
      ['Connexion sur téléphone', 'L\'API est aussi servie sous /api/v1 avec un jeton : l\'application mobile s\'y connecte, sans cookie.'],
    ],
  },
  {
    title: 'La vitrine',
    icon: BookOpen,
    items: [
      ['Kibôtos présenté comme un classeur', 'À l\'adresse du site, un visiteur sans compte voit un classeur fermé et l\'ouvre en tournant la couverture. Chaque double page présente une partie de Kibôtos ; se connecter et créer un compte se font sur l\'intérieur noir de la couverture, la page 0.'],
      ['Tourner les pages', 'Boutons Précédent et Suivant, menu déroulant des pages, molette, flèches du clavier, ou la feuille saisie à la souris ou au doigt : elle pivote sur les anneaux comme une vraie feuille. Plusieurs pages d\'un coup passent en rafale.'],
      ['Des intercalaires pour menu', 'Des onglets de couleur collés au bord des pages mènent aux sections : Entrer, Classeurs, Thèmes, Lecteur, Collections, Partout.'],
      ['Les sept thèmes en démonstration', 'Le classeur Règne Delta, pochettes transparentes, tel que le montre l\'application mobile, dans chacun des sept thèmes, avec son animation de page. Les cartes sont floutées : des taches de couleur, sans image, nom ni texte.'],
      ['Français et anglais', 'FR / EN en haut de la page ; le choix est retenu, sinon la langue du navigateur décide.'],
      ['Sur téléphone', 'Une seule page à la fois, qu\'on tourne en balayant à gauche ou à droite ; les intercalaires restent au bord.'],
      ['Le dos du classeur', 'Cephalo Sophie, la maison de Kibôtos, avec le lien vers cephalosophie.com.'],
      ['Toujours accessible', 'Connecté, l\'adresse du site ouvre la collection ; /decouvrir montre la vitrine. Une page de l\'application ouverte sans session y renvoie, et la connexion ramène à cette page.'],
    ],
  },
  {
    title: 'Administration',
    icon: Shield,
    items: [
      ['Un espace à part', 'L\'administration est une autre application, sous /admin. On y passe depuis son compte, on en revient par « Ma collection ».'],
      ['Trois rôles', 'Contributeur : prépare des séries, propose des catégories. Administrateur : valide les séries. Super administrateur : catégories, prix, publication directe, comptes.'],
      ['Circuit de validation', 'Une série préparée part en validation chez une personne précise, de rôle supérieur ; elle la valide (publication) ou la refuse avec un commentaire.'],
      ['Éditeur de séries', 'Liste paginée et filtrée, cartes dépliables pour les modifier, filtres par nom, numéro, rareté, visuel ou prix manquant.'],
      ['Qui a fait quoi, et quand', 'Chaque modification porte le nom de son auteur, la date et l\'heure ; le journal garde le détail avant → après.'],
      ['Prix des cartes', 'Fixés par le super administrateur ; la valeur retenue (+60 %) suit dans toutes les collections.'],
      ['Classeurs par compte', 'L\'inscription est libre ; chaque compte tient au plus 3 classeurs dans « Mes séries » (une série faite trois fois en prend trois). Le super administrateur change ce défaut, ou la limite d\'un compte précis. Rien n\'est jamais retiré à un compte qui la dépasse.'],
      ['Catégories et éditeurs', 'Le super administrateur crée les catégories et donne à chacune son éditeur (The Pokémon Company, Konami, Panini, Topps…), journalisé comme le reste. Yu-Gi-Oh!, Panini et Topps sont ouvertes depuis la 2.2.0.'],
      ['Objectifs d\'une série', 'Ce que demandent le set principal, le master set et le master ultra set de chaque série : quelles cartes (en intervalles, par rareté ou une par une), quels tirages, et combien cela fait. Tout se corrige, et l\'avancement de chaque collectionneur suit.'],
      ['Booster d\'une série', 'Combien de cartes un lot d\'ajout accepte pour cette série (1 à 50, 50 sans réglage), et si une carte répétée compte à chaque fois. Règne Delta : 10 cartes différentes.'],
    ],
  },
  {
    title: 'Séries et catalogue',
    icon: Boxes,
    to: '/series',
    items: [
      ['Importer sa propre série', 'Par JSON, visuels en ZIP ou en base64. Elle reste privée : vous seul la voyez. Le catalogue partagé est préparé et validé par l\'administration.'],
      ['Choisir les séries collectionnées', 'Une série « suivie » alimente « Mes séries », les statistiques et la fenêtre d\'ajout.'],
      ['Voir la série avec ses cartes', 'Le catalogue affiche un aperçu des visuels de chaque série, pas seulement des chiffres.'],
      ['Exporter une série', 'Au format d\'import, visuels inclus si besoin — réutilisable comme modèle.'],
      ['Séries personnelles', 'Créez une série à vous pour les cartes qu\'aucun import ne déclare ; son nom vous appartient, et elle reste privée.'],
      ['Couvertures de classeur', 'Vingt-quatre couvertures : seize couleurs et huit matières (or, argent, cuir, kraft, carbone, holographique, denim, marbre), toutes mesurées pour rester lisibles. Sans choix, une couleur stable est attribuée.'],
      ['Une couverture à votre goût', 'Pour chaque classeur : sa couleur ou sa matière, un titre libre, les informations affichées (série, code, pourcentage, cartes, nombre de fois, valeur) et la mise en page — classique, bandeau, tranche ou centrée.'],
    ],
  },
  {
    title: 'Faire une série plusieurs fois',
    icon: Layers,
    to: '/mes-series',
    items: [
      ['Déclarer combien de fois', 'Une série peut être faite 1, 2, 3 fois… jusqu\'à 20.'],
      ['Priorité automatique', 'Le 1ᵉʳ exemplaire d\'une carte garnit la série n° 1, le 2ᵉ la n° 2, et ainsi de suite.'],
      ['Niveau 2, 3, 4…', 'Le niveau N montre la série avec les cartes détenues au moins N fois.'],
      ['Mes séries en classeurs', 'Par défaut, vos séries sont rangées comme des classeurs sur une étagère : la couverture choisie, le titre, la progression. Un clic ouvre le classeur.'],
      ['Combien de classeurs', 'En tête de « Mes séries » : les classeurs occupés et la limite du compte. Une série de plus au-delà est refusée avec la raison ; importée, elle entre quand même, sans être suivie.'],
      ['Un classeur par fois', 'Une série faite deux fois, c\'est deux classeurs, chacun à sa couverture. Déplié, l\'étagère les montre tous ; replié, un seul classeur marqué ×2. Une carte ne garnit jamais deux classeurs à la fois : le 1ᵉʳ exemplaire va au premier, le 2ᵉ au second.'],
      ['Mes séries en liste, replié ou déplié', 'Replié : une ligne par série avec le nombre de fois. Déplié : une entrée par fois.'],
      ['Classeurs favoris', 'Un cœur sur chaque classeur, partagé avec le téléphone, et un filtre « Favoris » pour ne voir qu\'eux.'],
      ['Un nom par série et par fois', 'Surnom libre pour la série, et un nom pour chaque classeur. Le nom officiel reste affiché et non modifiable.'],
    ],
  },
  {
    title: 'Finir une série : trois objectifs',
    icon: Target,
    to: '/mes-series',
    items: [
      ['Set principal, master set, master ultra set', 'Trois façons de finir une série : les cartes du total imprimé ; toutes les cartes numérotées avec leurs reverses ; et tous les tirages spéciaux. Vous choisissez la vôtre, ou toute la série.'],
      ['Un pourcentage par objectif', 'Chaque objectif dit où vous en êtes et combien il reste à trouver, sur la fiche de la série, dans « Mes séries » et sur le téléphone.'],
      ['Le classeur de l\'objectif', 'Il ne contient que ses cartes, dans l\'ordre, sans pochette de trop. Les manquantes, la carte des pages et les pages complètes suivent.'],
      ['Standard ou reverse', 'Un exemplaire peut être une reverse. Une pochette garnie dont la reverse manque porte une marque ; la fiche de la carte ajoute un tirage, ou corrige l\'un des vôtres.'],
      ['Rien à ressaisir', 'Un exemplaire dont on n\'a rien dit compte comme le tirage standard. Vos totaux, vos doublons et votre valeur ne changent pas.'],
      ['Règne Delta et 30ᵉ Anniversaire', 'Déjà réglées : 103, 228 et 234 pour Règne Delta ; 128, 158 et 191 pour le 30ᵉ Anniversaire. Aucune définition officielle n\'existe : l\'administration peut les changer.'],
    ],
  },
  {
    title: 'Vue classeur',
    icon: BookOpen,
    to: '/mes-series',
    items: [
      ['Format des pochettes', '3 × 3, 4 × 4, 3 × 5, 4 × 3, 4 × 5, 2 × 2, 2 × 3.'],
      ['Une page ou double page', 'En double page, l\'écran reproduit un classeur ouvert, anneaux au milieu.'],
      ['Couvertures respectées', 'La page 1 est seule à droite ; si la dernière page tombe à gauche, le dos ferme la double page.'],
      ['Navigation page à page', 'Précédent / suivant, et saut direct à un numéro de page.'],
      ['Aller à la page d\'une carte', 'Par numéro ou par nom, qu\'elle soit possédée ou manquante.'],
      ['Sauter à la prochaine manquante', 'Dans un sens comme dans l\'autre, au format de classeur choisi.'],
      ['Feuilleter depuis la reliure', 'Les flèches de page sont au milieu du classeur, là où on met les doigts. La feuille part de chant, pivote sur la reliure et retombe à plat, avec son ombre ; la page d\'en face se découvre.'],
      ['Flèches du clavier et flèches flottantes', '← → feuillettent ; deux flèches restent aussi sur les côtés.'],
      ['Plein écran', 'Il ne reste que le classeur : ni réglages ni légende, la planche tient dans la fenêtre, rien à faire défiler. Échap pour sortir.'],
      ['Sur téléphone et tablette', 'Toujours une seule page : la double page est réservée aux grands écrans, votre préférence revient dès que l\'écran le permet. Une barre « ‹ Page N sur M › » aux boutons larges, et le balayage du doigt pour tourner.'],
      ['Réglages derrière une icône', 'Sur petit écran, le classeur ouvert ne garde qu\'une ligne : le numéro de page, « Réglages » et le plein écran. Les réglages s\'ouvrent dans une feuille, sans cacher la page.'],
      ['Pages complètes', 'Une option à cocher marque chaque page dont toutes les pochettes sont garnies, d\'une icône et d\'un liseré.'],
      ['Toutes les pages d\'un coup d\'œil', 'Le nombre de pages complètes, incomplètes et vides, et une case par page avec sa jauge de remplissage : un clic y mène.'],
      ['Pochettes vides opaques ou transparentes', 'Opaque : la carte manquante en noir. Transparent : on voit au travers, comme dans un vrai classeur, jusqu\'à la première pochette garnie.'],
      ['Une pochette, deux faces', 'La page 1 et la page 2 sont les deux côtés d\'une même feuille : en 3 × 3, la pochette 1 de la page 1 est la pochette 3 de la page 2. Le regard part donc vers l\'avant depuis une page impaire, vers l\'arrière depuis une page paire.'],
      ['Dos ou recto, selon la profondeur', 'Une feuille traversée montre le dos de la carte d\'en face ; deux feuilles, son recto ; et ainsi de suite. Si on sort du classeur sans rien trouver, la pochette reste noire.'],
      ['La profondeur se voit', 'L\'image s\'efface et se trouble à mesure qu\'elle s\'éloigne, et des points comptent les feuilles traversées.'],
      ['Repères de place', 'En transparent, une option assombrit les pochettes vides et numérote leur place dans la page.'],
    ],
  },
  {
    title: 'Tableaux de bord',
    icon: LayoutDashboard,
    to: '/',
    items: [
      ['Trois périmètres, un seul langage', 'Toute la collection, une série, une liste de favoris — mêmes mesures, mêmes mots.'],
      ['Les totaux', 'Cartes différentes, exemplaires, en un seul exemplaire, en double, manquantes, valeur possédée et valeur du catalogue.'],
      ['Exemplaires en trop', 'Ceux au-delà du premier : une carte détenue 3 fois en donne 2 — ce dont vous pouvez vous séparer.'],
      ['Pièces maîtresses', 'La plus chère, la plus répétée, la plus rare, la dernière arrivée, et la plus chère qui vous manque encore.'],
      ['Répartitions', 'Par nombre d\'exemplaires, par rareté, et les acquisitions dans le temps.'],
      ['Favoris et étiquettes chiffrés', 'Chaque liste et chaque étiquette avec ses cartes, ses exemplaires et sa valeur.'],
    ],
  },
  {
    title: 'Mes cartes',
    icon: Sparkles,
    to: '/collection',
    items: [
      ['Vue globale hors série', 'Toutes vos cartes d\'un coup, toutes séries confondues.'],
      ['Un menu sans détours', 'Doublons et favoris sont des filtres de « Mes cartes », plus des entrées de menu ; on cède une carte depuis sa fiche. Une rangée de liens mène aux doublons par série, aux listes de favoris, aux échanges et à l\'historique.'],
      ['Filtres', 'Possédées, manquantes, doublons, favorites, étiquetées, rareté, prix, date d\'obtention.'],
      ['Tris', 'Numéro, date d\'obtention, valeur, nom, exemplaires, rareté, série.'],
      ['Visuel en vraies couleurs', 'La fiche d\'une carte montre l\'illustration sans désaturation, et en plein écran avec zoom.'],
      ['Pagination réglable', '24, 48, 96, 150 ou 300 cartes par page, et deux densités d\'affichage.'],
    ],
  },
  {
    title: 'Doublons',
    icon: Copy,
    to: '/doublons',
    items: [
      ['Module dédié', 'Toutes les cartes détenues en plusieurs exemplaires, au même endroit.'],
      ['Filtrer par duplication', 'Au moins 2 fois, 3 fois, 4 fois… les niveaux sont cumulatifs.'],
      ['Filtrer par série', 'Avec le nombre de cartes et d\'exemplaires concernés.'],
      ['Valeur des doublons', 'Ce que représente la sélection, exemplaires compris.'],
    ],
  },
  {
    title: 'Inventaire',
    icon: ClipboardCheck,
    to: '/inventaire',
    items: [
      ['Synthèse', 'Exemplaires détenus, rangés en classeur, supplémentaires hors classeur, valeur, remplissage.'],
      ['Inventaire par série', 'Possédée ou non, connue ou personnelle, suivie ou non : catalogue, différentes, exemplaires, manquantes, valeur.'],
      ['Portées', 'Tout, en classeur, supplémentaires, en un seul exemplaire, en double ou plus.'],
      ['Filtres', 'Par série, par liste de favoris, par étiquette, par nom ou numéro.'],
      ['Pointage physique', 'L\'application fige ce qu\'elle croit détenir, vous comptez les vraies cartes, l\'écart se lit ligne par ligne.'],
      ['Clôture au choix', 'Aligner la collection sur ce qui est compté — les manques sortent comme pertes — ou laisser les écarts ouverts.'],
      ['Anomalies', 'Cartes perdues, écarts non tranchés, incohérences, valeurs désynchronisées, séries refaisables.'],
    ],
  },
  {
    title: 'Échanges et cessions',
    icon: ArrowLeftRight,
    to: '/echanges',
    items: [
      ['Échanger', 'Une carte part, une autre arrive : les deux mouvements sont enregistrés d\'un coup.'],
      ['Donner', 'La carte quitte la collection sans contrepartie.'],
      ['Vendre', 'Avec un prix facultatif — 10 centimes par défaut.'],
      ['Déclarer une perte', 'Pour une carte égarée, abîmée ou introuvable au pointage.'],
      ['Champs facultatifs', 'Avec qui, où, commentaire. La date et l\'heure sont enregistrées automatiquement.'],
      ['Confirmation', 'Un récapitulatif complet avant écriture ; rien n\'est enregistré avant.'],
      ['Annulation', 'Chaque mouvement est annulable : la collection revient exactement à son état d\'avant.'],
    ],
  },
  {
    title: 'Ajouter des cartes',
    icon: Plus,
    items: [
      ['Sans préciser la série', 'Tapez 51/103, DLR-51, 51 ou un nom : l\'application retrouve la carte et demande en cas d\'ambiguïté.'],
      ['Un lot à la taille du booster', 'Chaque série a son booster : 50 cartes par lot sans réglage, 10 pour Règne Delta. Une carte répétée compte ou non selon la série. Un lot peut mêler des séries, chacune garde sa limite ; le serveur la vérifie aussi.'],
      ['Une fenêtre qui reste ouverte', 'La liste défile à droite sur ordinateur et sous le champ sur mobile.'],
      ['La dernière saisie en tête', 'Chaque carte saisie — nouvelle ou ajoutée une fois de plus — remonte en haut de la liste, marquée « Dernière » : on la vérifie sans faire défiler.'],
      ['Pensée pour le téléphone', 'La fenêtre prend tout l\'écran, le champ de saisie reste en haut au-dessus du clavier, série et date tiennent sur une ligne repliée, et les boutons + / − sont assez larges pour le pouce.'],
      ['Révision après validation', 'Corriger une quantité, remplacer une carte, incrémenter, ou annuler le lot entier.'],
      ['Déclarer une carte inconnue', 'Si aucune série ne la contient, créez-la avec nom, numéro, valeur et visuel.'],
      ['Vérifier une carte', 'Un bouton dit si une carte est possédée, en combien d\'exemplaires, et ouvre sa fiche.'],
    ],
  },
  {
    title: 'Favoris et étiquettes',
    icon: Star,
    to: '/favoris',
    items: [
      ['Plusieurs listes de favoris', 'Nom, emoji et couleur par liste ; une carte peut être dans plusieurs listes.'],
      ['Étiquettes libres', 'Posez vos propres mots-clés et filtrez dessus partout.'],
    ],
  },
  {
    title: 'Sauvegarder et importer',
    icon: Download,
    to: '/import',
    items: [
      ['Exporter ma collection', 'Un fichier lisible : références, quantités, dates par exemplaire, étiquettes, favoris.'],
      ['Format d\'import exigé', '« format »: « pokedex-collection/1 » obligatoire ; un fichier non conforme est refusé en entier, sans rien écrire.'],
      ['Modèle téléchargeable', 'À remplir pour déclarer d\'un coup des cartes déjà possédées.'],
      ['Saisie en masse', 'Collez « 1 x5, 005 x8, 7 » : tout est ajouté, avec un rapport ligne par ligne.'],
      ['Exporter un classeur', 'Depuis une série : vos réglages et vos cartes, à recharger sur un autre compte ou une autre installation. Une série privée voyage avec sa définition et ses visuels.'],
      ['Importer un classeur', 'Rechargez un classeur déjà réalisé : recharger deux fois le même fichier ne double rien.'],
      ['Sauvegardes automatiques', 'Une par compte et par tranche de 6 h au démarrage, 40 conservées, restaurables en une commande ; la base entière en une autre.'],
    ],
  },
  {
    title: 'Affichage sur tous les écrans',
    icon: Palette,
    items: [
      ['Modèles d\'affichage', 'Couleurs, typographie, rayons, ombres et animations sont regroupés dans un modèle, séparé des écrans : on en édite un ou on en duplique un sans toucher au reste.'],
      ['Studio et Atelier', 'Studio, le modèle par défaut — sobre, très contrasté, l\'or réservé à l\'action et les données en bleu. Atelier — papier chaud, sarcelle, angles nets. Le choix se fait dans « Apparence » (icône palette).'],
      ['Une navigation par appareil', 'Barre latérale sur ordinateur, rail d\'icônes sur tablette, onglets en bas sur téléphone — debout comme couché.'],
      ['Fenêtres adaptées', 'Centrées sur grand écran, en feuille qui monte du bas sur téléphone, en plein écran pour la saisie de cartes ; elles s\'ouvrent et se ferment en douceur.'],
      ['Changement de page animé', 'Chaque écran apparaît par un léger glissement — désactivé si le système demande moins de mouvement.'],
      ['Contraste mesuré', 'Texte à 4,5:1 au moins, contours de contrôle et états à 3:1, dans le thème sombre comme dans le clair.'],
      ['Cibles tactiles', 'Sur écran tactile, chaque bouton offre au moins 44 px sous le doigt.'],
    ],
  },
  {
    title: 'Application mobile',
    icon: Smartphone,
    items: [
      ['En ligne', 'Kibôtos est servi sur https://kibotos.cephalosophie.com : l\'application, l\'administration (/admin) et l\'application mobile (/mobile/), en HTTPS.'],
      ['Dans un navigateur', 'Ouvrez /mobile/ sur votre téléphone : même compte, même collection, sans rien installer. En ligne, la caméra y marche aussi : la page est sécurisée.'],
      ['Sur Android', 'La même application, construite par Capacitor : elle joint d\'elle-même kibotos.cephalosophie.com ; « Changer de serveur » en choisit un autre.'],
      ['Sept thèmes', 'Haute tension, L\'herbier, Le grand large, Les dunes, La forge, L\'atelier papier, La borne : chacun avec son menu, son classeur et ses gestes. On en change à tout moment dans les Réglages, sans toucher aux cartes.'],
      ['L\'espace collectionneur, et lui seul', 'Tableau de bord, étagère des séries, classeur, cartes et filtres (doublons, favoris…), fiche d\'une carte, ajout par lots, historique. Ni inventaire ni import : ils restent sur ordinateur. Aucune administration : ni écran, ni lien, et le serveur la refuse au téléphone, même à un super administrateur.'],
      ['Réglages', 'Thème, sons et vibrations, série affichée, séries suivies, classeurs, collection, historique, déconnexion, et la version de l\'application et du serveur.'],
      ['Ce classeur, depuis le classeur', 'Une icône palette sur chaque classeur, dans les sept thèmes : sa couverture et son titre, le format des pochettes (3 × 3, 4 × 3, 3 × 4, 4 × 4, 2 × 3, 2 × 2) et les pochettes vides, opaques ou transparentes — on y voit alors le dos de la carte d\'en face, ou celles des pages suivantes, de plus en plus floues.'],
      ['Le classeur de l\'accueil', 'L\'accueil dit quel classeur il montre et en change d\'un toucher ; une étoile en fait celui sur lequel l\'application s\'ouvre. Un seul par collection, réglable aussi sur le web.'],
      ['Céder une carte sur le téléphone', 'Depuis sa fiche : échanger, donner, vendre ou déclarer perdue, avec la carte reçue, le prix, avec qui, où ; un récapitulatif à confirmer. L\'historique des ajouts et des sorties s\'ouvre depuis « Mes cartes » et les Réglages, chaque ligne annulable.'],
      ['Lisible par tous', 'Dans les sept thèmes, aucun texte sous 11 px, des mots simples sur les chiffres et les actions — le thème habille, il ne cache rien —, et les boutons disent ce qu\'ils ouvrent.'],
      ['Balayer d\'une carte à l\'autre', 'Sur la fiche d\'une carte, un geste du doigt vers la gauche ou la droite passe à la suivante ou à la précédente.'],
      ['Sons et vibrations', 'Chaque thème a sa voix — décharge électrique, papier, bulle, sable, enclume, tampon, bips 8 bits — pour une page tournée, une carte ajoutée, une carte prise à la caméra, un lot validé. Volume, moments et vibration se règlent dans les Réglages ; 0 % fait le silence. Aucun fichier de son : le téléphone les synthétise.'],
      ['Mes séries et Mes classeurs sur le téléphone', 'Deux écrans dans les sept thèmes : « Mes séries », un classeur par série marqué ×N ; « Mes classeurs », un par fois, chacun à sa couverture et marqué « Classeur 2 sur 3 », avec la limite du compte. Ils se rangent comme des livres sur un rayon qui défile à l\'horizontale : celui du milieu sort et montre sa couverture. Ouvrir le classeur 2 montre la série au niveau 2, sous un bandeau qui le rappelle.'],
      ['Retrouver un classeur', 'Recherche par nom, filtres (favoris, en cours, complets, à commencer) et tri (récents, avancement, nom, valeur). Un cœur garde vos classeurs préférés en tête.'],
      ['Revenir d\'une carte agrandie', 'Le bouton de la fiche ramène à la page d\'où vous l\'avez ouverte — la page du classeur, « Mes cartes »… — et dit laquelle, même après avoir fait défiler les cartes suivantes, et même après de longues séances.'],
      ['Beaucoup de cartes', 'L\'accueil groupe les cartes détenues de nombreuses fois par tranches (5–9, 10–19… 200+) ; les grandes valeurs et les marques d\'exemplaires tiennent dans l\'écran.'],
      ['La couverture de chaque classeur', 'Couleur ou matière, titre et informations se choisissent pour n\'importe quel classeur, depuis « Mes classeurs » ou les Réglages, quelle que soit la série affichée.'],
      ['Lot et booster', 'L\'écran Ajouter s\'arrête au booster de la série, au clavier comme à la caméra.'],
      ['Version', 'Une seule version pour tout Kibôtos (2.5.0), affichée dans le web, l\'administration et le mobile, et écrite partout par une seule commande.'],
      ['Lecteur de cartes', 'Sur l\'écran Ajouter, le bouton caméra ouvre un viseur plein écran. Posez une carte dans le cadre, même de travers : six images sont prises en une seconde, puis un rideau aux couleurs du thème cache la caméra, avec un déclic et une petite vibration : c\'est bon, vous pouvez relâcher. La carte reconnue entre dans le lot (« +1 » en vert, « +2 » si elle y est déjà) et s\'affiche en grand : Confirmer, ou Annuler. Couleurs et gestes guident, sans texte à lire : vert reconnue, orange à refaire, bleu autre série. Dans l\'application Android, ML Kit lit la carte sur le téléphone, nom compris ; aucune image ne quitte le téléphone.'],
      ['Identifiant de carte', 'Chaque carte porte sa référence complète, comme imprimée : DLR-fr-007/103 pour Apireine — code de la série, langue, numéro.'],
      ['Bouton retour', 'Sur Android, il referme d\'abord la caméra ou une feuille ouverte, puis revient à l\'écran précédent.'],
    ],
  },
  {
    title: 'Comment les cartes sont comptées',
    icon: Calculator,
    items: [
      ['Exemplaires au total', 'Tout ce que vous détenez, doublons compris. 5 + 8 + 3 + 9 = 25.'],
      ['Cartes différentes', 'Une carte compte une fois, quel que soit le nombre d\'exemplaires — c\'est la progression.'],
      ['En un seul exemplaire', 'Les cartes sans doublon.'],
      ['En double ou plus', 'Toute carte détenue plus d\'une fois, et on compte ses exemplaires : une carte en 2 exemplaires compte 2.'],
      ['Deux égalités toujours vraies', 'exemplaires = uniques + en double · cartes différentes = uniques + cartes en double.'],
      ['En classeur et supplémentaires', 'Une série faite N fois range min(quantité, N) exemplaires par carte ; le reste est supplémentaire.'],
      ['Valeur retenue', 'Toute valorisation applique prix de référence + 60 % : pc = p + (6 × p) / 10.'],
    ],
  },
];

const EXTRAS = [
  [Scan, 'Vérification instantanée', 'Dans une série ou dans la collection, sans quitter la page.'],
  [Image, 'Visuels locaux', 'Les images vivent dans le projet ; aucun lien externe n\'est nécessaire.'],
  [SlidersHorizontal, 'Filtres dans l\'URL', 'Un affichage se partage et survit au rafraîchissement.'],
  [Settings2, 'Thème clair ou sombre', 'Et une navigation pensée pour l\'ordinateur comme pour le téléphone.'],
];

export default function Features() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">Fonctionnalités</h1>
        <p className="mt-1 max-w-3xl text-[0.88rem] text-muted">
          Tout ce que l'application sait faire. Chaque besoin exprimé figure ici : si une
          fonctionnalité manque à cette liste, elle n'existe pas encore.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        {SECTIONS.map(({ title, icon: Icon, to, items }) => (
          <section key={title} className="surface rounded-2xl p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-volt-400/12 text-accent">
                <Icon className="size-[1.1rem]" />
              </span>
              <h2 className="min-w-0 flex-1 truncate font-display text-[1.05rem] font-semibold">{title}</h2>
              <Badge tone="neutral">{items.length}</Badge>
            </div>

            <ul className="space-y-2.5">
              {items.map(([label, detail]) => (
                <li key={label} className="flex gap-2.5">
                  <span className="mt-[0.45rem] size-1.5 shrink-0 rounded-full bg-volt-400/70" />
                  <div className="min-w-0">
                    <p className="text-[0.86rem] font-medium leading-snug">{label}</p>
                    <p className="text-[0.8rem] leading-snug text-muted">{detail}</p>
                  </div>
                </li>
              ))}
            </ul>

            {to && (
              <Link
                to={to}
                className={cx(
                  'mt-3.5 inline-flex items-center gap-1.5 text-[0.82rem] font-medium text-aqua',
                  'hover:underline',
                )}
              >
                Y aller <ArrowRight className="size-3.5" />
              </Link>
            )}
          </section>
        ))}
      </div>

      <section className="surface rounded-2xl p-4 sm:p-5">
        <h2 className="mb-3 font-display text-[1.05rem] font-semibold">Et aussi</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {EXTRAS.map(([Icon, label, detail]) => (
            <div key={label} className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)]/60 p-3">
              <Icon className="size-4 text-accent" />
              <p className="mt-1.5 text-[0.84rem] font-medium">{label}</p>
              <p className="text-[0.78rem] text-muted">{detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
