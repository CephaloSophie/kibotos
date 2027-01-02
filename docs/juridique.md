# Kibôtos — ce qu'il faut assurer juridiquement

Kibôtos n'est plus seulement l'outil de l'architecte : il veut **le publier au
grand public**, un jour, avec des **abonnements et des services payants**
(décision du 20 décembre 2026, `OBJECTIF.md`). Ce document recense tout ce qui
peut **limiter ou empêcher** cette publication, et ce qu'il faut faire pour
chaque point.

**Comment le tenir.**

- Un sujet par titre, numéroté. Les numéros ne changent jamais.
- Chaque sujet a un **statut** : *à vérifier* (on ne sait pas encore),
  *à faire* (on sait ce qu'il faut faire), *décidé* (l'architecte a tranché,
  il reste à l'appliquer), *résolu*.
- Un sujet résolu garde sa place : son titre est **barré**
  (`## ~~4. Titre~~`), et une ligne dit quand et comment il l'a été. On
  n'efface rien.
- Les sujets sont rangés du plus bloquant au moins bloquant pour une
  publication payante.

**Limite de ce document.** Il a été écrit par Claude à partir de pages
publiques lues le 20 décembre 2026, citées à chaque sujet. Ce qui n'a pas de
source citée vient des connaissances de Claude, non revérifiées ce jour-là :
le droit des bases de données, les mentions légales, le délai de 72 heures,
le registre et l'accessibilité. Ce n'est **pas un avis juridique** : les
sujets marqués **avocat** demandent un professionnel (propriété
intellectuelle, droit de la consommation), avant tout lancement payant.

## Vue d'ensemble

| # | Sujet | Bloque une publication payante ? | Statut |
|---|---|---|---|
| 1 | Visuels et textes des cartes | **oui** | usage décidé (21 décembre), vitrine publique comprise (1er janvier 2027) ; accord des éditeurs à vérifier — avocat |
| 2 | Catalogues récupérés (PokéCardex, TCGdex, Cardmarket, Bandai, Scryfall, YGOPRODeck, Lorcast) | **oui** | usage décidé (21 décembre) ; accord des éditeurs à vérifier — avocat |
| 3 | Marques : Pokémon, Yu-Gi-Oh!, One Piece, Dragon Ball, Magic, Lorcana, Panini, Topps… et Kibôtos | oui (Kibôtos) | à vérifier |
| 4 | ML Kit : mesures d'usage envoyées à Google | non, si déclaré | accord demandé dans l'application (2.8.0) ; à déclarer |
| 5 | Données personnelles (RGPD), mineurs compris | **oui** | à faire |
| 6 | ~~Supprimer son compte (Google Play, RGPD)~~ | **oui** (Google Play) | résolu (2.8.0) |
| 7 | Mentions légales, CGU, CGV | **oui** | à faire |
| 8 | Contenus importés par les utilisateurs (DSA) | non | à vérifier |
| 9 | Abonnements et paiements | **oui** (avant d'encaisser) | à faire — avocat |
| 10 | Licences des logiciels libres | non, mais obligatoire | écrans faits (2.8.0) ; liste Android à vérifier sur l'APK |
| 11 | Règles de Google Play (permissions, fiche) | oui (Google Play) | à faire |
| 12 | Accessibilité (directive européenne) | probablement non | à vérifier |
| 13 | Boutique : diamants, classeurs, VIP, scans, publicité | **oui** (avant d'encaisser ou d'afficher une annonce) | à trancher — architecte, puis avocat |

---

## Les visuels et les catalogues, expliqués simplement

*Écrit le 21 décembre 2026, à la demande de l'architecte, quand les séries de
test de huit catégories ont été ajoutées.*

**Le souci, en deux phrases.** Une carte à collectionner est une œuvre : son
illustration, son texte et sa mise en page appartiennent à son éditeur
(The Pokémon Company, Bandai, Wizards of the Coast, Konami, Ravensburger et
Disney…). Copier ces visuels sur le serveur de Kibôtos et les **montrer à
d'autres personnes**, c'est les reproduire et les diffuser. Sans l'accord de
l'éditeur, c'est de la **contrefaçon**. Pour les listes de cartes (noms,
numéros, raretés, prix), copier en bloc la base d'un site peut en plus
violer son **droit de producteur de base de données** (sujet 2).

**Pourquoi le test est différent.** Aujourd'hui, ces séries servent à
**deux personnes, pour tester**, sans rien vendre (décision de l'architecte,
21 décembre 2026). Le risque est **faible en pratique** : un éditeur
poursuit une application publique ou payante, rarement un prototype que
personne ne voit. Mais faible ne veut pas dire nul : **rien de tout cela
n'est une autorisation**.

**L'inscription ouverte n'y change rien** (décision de l'architecte,
21 décembre 2026). Tous les comptes du serveur sont ceux de l'architecte et
de son testeur ; une autre personne qui s'inscrit est forcément un testeur.
Les cartes de ces comptes sont des données de test, inventées.

**Ce que dit chaque source**, lue le 21 décembre 2026 :

| Jeu (séries de test) | Source | Ce qu'elle permet | Ce qu'elle interdit |
|---|---|---|---|
| Pokémon (Règne Delta, 30ᵉ Anniversaire) | PokéCardex, TCGdex | TCGdex : son code et ses données sous licence MIT | les visuels et textes restent à The Pokémon Company ; PokéCardex exclut les robots d'Anthropic |
| One Piece (OP-18, OP-17) | site officiel de Bandai | rien | « All images, text and data on this website may not be reproduced without permission » |
| Dragon Ball (FB12, FB11) | site officiel de Bandai | rien | « Unauthorized use, reproduction or reprinting of any images, text, or data on this website is prohibited » |
| Magic (Star Trek, Reality Fracture) | Scryfall, sous la *Fan Content Policy* de Wizards | données et visuels gratuits pour créer un logiciel autour de Magic, avec la mention « non approuvé par Wizards » | **le rendre payant** : « You may not "paywall" access to Scryfall data » ; exiger un abonnement ; **modifier les visuels** : les recadrer, les flouter, les ternir, les déformer ou y ajouter un logo ; republier les données telles quelles, sans rien y ajouter |
| Yu-Gi-Oh! (Magnificent Maestros, Glorious Victors) | YGOPRODeck | télécharger les données et les visuels, puis les garder chez soi (« download and store all data ») | aller chercher les visuels chez eux à chaque affichage ; dépasser 20 requêtes par seconde. Ne dit rien d'un usage commercial ; les visuels restent à Konami |
| Disney Lorcana (Hyperia City, Attack of the Vine!) | Lorcast, sous le *Community Code* de Ravensburger | ce que permet le *Community Code* (non lu : le fichier n'a pas pu être ouvert) | le site officiel interdit de reproduire ou de diffuser son contenu ; Lorcast n'a pas le droit de faire payer l'accès à ces données |

**Ce qui est interdit à Kibôtos**, tant qu'aucun accord n'est signé :

1. **Publier** l'application (magasin d'applications, inscription ouverte au
   public) avec les visuels et les listes de One Piece, Dragon Ball et
   Pokémon. Leurs éditeurs n'en ont rien autorisé.
2. **Faire payer** quoi que ce soit qui donne accès aux cartes Magic : la
   *Fan Content Policy* de Wizards et Scryfall l'interdisent. Dans un
   Kibôtos payant, Magic devrait rester gratuit.
3. **Modifier les visuels Magic** : le classeur transparent floute les
   cartes vues au travers, et les cartes manquantes sont ternies. Pour
   Magic, il faudrait montrer ces cartes sans les altérer, ou ne pas les
   montrer du tout.
4. Se servir des **logos** des jeux, ou laisser croire que Kibôtos est une
   application officielle.

**Ce qui reste possible aujourd'hui** : le test à deux, gratuit et non
public. Il reste toléré tant qu'il ne s'ouvre pas au public.

**Comment le résoudre avant de publier**, du plus simple au plus solide :

1. **Mentions** : dans l'application, pour chaque jeu, « Kibôtos n'est ni
   affilié à <éditeur> ni approuvé par lui ; les visuels et les textes des
   cartes appartiennent à <éditeur> » (exigé par Wizards, utile partout).
2. **Magic gratuit** : le garder hors de tout abonnement, et montrer ses
   visuels sans flou ni effet.
3. **Sans visuel de l'éditeur** : à la place, la photo que l'utilisateur
   prend de sa propre carte (le lecteur la prend déjà), avec le nom et le
   numéro. Aucune image de l'éditeur n'est alors copiée.
4. **Des accords** : demander à chaque éditeur (Bandai, The Pokémon
   Company, Konami, Ravensburger) ses conditions pour une application de
   collection, ou passer par une source sous licence commerciale.
5. **Un avocat** en propriété intellectuelle, avant la première mise en
   vente (sujets 1 et 2).

**Décision de l'architecte (21 décembre 2026)** : les séries de test
servent à deux personnes, en test, sans être exposées au grand public. Ce
qui est interdit ci-dessus doit être résolu, ou ces séries retirées, avant
toute publication.

**Comment Kibôtos utilisera les cartes des éditeurs** (réponse de
l'architecte, 21 décembre 2026) :

- Les données et les visuels servent **seulement de référence** : aider
  l'utilisateur à **identifier** la carte qu'il scanne, et montrer chaque
  série **telle que l'éditeur la présente**.
- **Rien n'est vendu** : aucune information de carte n'est donnée contre
  un paiement, ni réservée à certains utilisateurs comme une faveur ou un
  avantage. Cela vaut pour Magic comme pour les autres jeux.
- **Rien n'est changé** : pas de retouche, de modification ni de
  traduction, aucune information cachée, rien d'ajouté ni de retiré. Les
  visuels et les textes s'affichent à l'identique.

**Ce que cette réponse règle** :

- **Magic, accès payant** : réglé. Les cartes restent accessibles à tous,
  sans abonnement. C'est la règle de Scryfall et de Wizards.
- **Magic, retouche des visuels** : réglé sur le principe, mais
  **l'application ne le respecte pas encore**. Dans le web, une carte
  manquante est passée en gris et pâlie (`.missing-visual` dans
  `client/src/styles/index.css`). Une carte vue au travers d'une pochette
  transparente est floutée, pâlie et ternie, dans le web (`DEPTH_BLUR`,
  `DEPTH_FADE` et `saturate`, dans `Binder.jsx`) comme dans le mobile
  (`.kb-fantome` dans `kb.js`). Les thèmes mobiles ont aussi leurs filtres
  sur les cartes. Pour suivre la règle, il faut montrer ces cartes sans
  filtre (un cache posé à côté de la carte, pas sur l'image), ou ne pas les
  montrer. **À faire, sur décision de l'architecte.**
- **Les données de test** : depuis le 21 décembre, les raretés et les noms
  des séries sont ceux de la source, sans traduction (`C`, `SR`, `SEC`,
  `Mythic`, `Super Rare`…, et le nom officiel du produit : « BOOSTER PACK
  -THE DOMINANCE OF GOD- [OP-18] »). Trois écarts restent, faute de mieux :
  - les cartes parallèles portent `P1` ou `P2` après leur numéro
    (`OP18-001 P1`), comme dans l'adresse du site officiel. Sans cela,
    Kibôtos ne distingue pas deux cartes au même numéro ;
  - un nom Lorcana réunit le nom et la version sur une ligne (« Fru Fru –
    VIP Guest »), que la carte imprime sur deux lignes ;
  - l'interface de Kibôtos, ses menus et ses compteurs restent en français
    autour des cartes.

**Ce qu'elle ne règle pas** : l'**autorisation** de reproduire. Afficher
une carte à l'identique, c'est encore la reproduire. Copier une photo de
presse sur son site sans y toucher reste une contrefaçon, même sans la
modifier. Or Bandai écrit que ses images, textes et données « may not be
reproduced without permission ». Respecter la carte à la lettre est
nécessaire, mais ne suffit pas : pour One Piece, Dragon Ball et Pokémon, il
faudra la **permission** de l'éditeur, ou l'avis d'un avocat, avant de
publier (sujets 1 et 2). Pour le test d'aujourd'hui, rien ne change.

## 1. Visuels et textes des cartes

**Statut : à vérifier — avocat. Bloquant.**

**Le problème.** Chaque carte porte la mention de ses ayants droit (sur la
Démétéros : « ©2026 Pokémon/Nintendo/Creatures/GAME FREAK »). Kibôtos
**stocke et sert** les visuels des cartes (`public/images/`), et les montre
en grand (classeur, fiche, confirmation du lecteur). Ces visuels viennent de
PokéCardex (Règne Delta) et de TCGdex (30ᵉ Anniversaire). Depuis le
21 décembre 2026, s'y ajoutent ceux de dix séries de test : One Piece et
Dragon Ball (sites officiels de Bandai), Magic (Scryfall), Yu-Gi-Oh!
(YGOPRODeck) et Lorcana (Lorcast). Ce que chaque source permet est détaillé
plus haut, dans « Les visuels et les catalogues, expliqués simplement ».

- TCGdex publie son code et ses données sous licence MIT, mais ses propres
  conditions disent que les informations et les images des cartes relèvent
  de The Pokémon Company : la licence MIT ne donne **aucun droit** sur les
  illustrations.
- Beaucoup d'applications de collection montrent ces visuels avec un
  avertissement « non officiel, non affilié à The Pokémon Company ». C'est
  une **pratique répandue**, pas une autorisation ; aucune règle publiée de
  The Pokémon Company pour ces applications n'a été trouvée.
- Un service **payant** aggrave l'exposition : l'usage n'est plus
  personnel, il est commercial.

**Ce qu'il faut faire.**

1. Consulter un avocat en propriété intellectuelle sur : montrer les
   visuels, les stocker, s'en servir pour reconnaître une carte.
2. Demander à The Pokémon Company International (et à chaque éditeur des
   autres catégories) ses conditions pour une application de collection.
3. Préparer les solutions de repli :
   - **sans visuel du catalogue** : la photo prise par l'utilisateur
     lui-même, le nom, le numéro ;
   - un visuel sous **licence** ;
   - des visuels réservés au compte qui les importe (séries privées).

   La règle 4 du projet interdit d'afficher une image hébergée ailleurs.

**La vitrine montre de vraies cartes depuis la 2.10.0 (1er janvier 2027).**
Décision de l'architecte : « des images des classeurs vrais, sans flouter les
images des cartes ». Jusque-là, chaque carte n'y était qu'une grille de couleurs.

Ce que cela change, dit clairement :

- la vitrine est la seule page **publique** de Kibôtos, ouverte à tous et aux
  moteurs de recherche. Elle publie **29 cartes en grand** (Règne Delta et
  30ᵉ Anniversaire) et des animations où l'on voit des pages entières des deux
  séries ;
- c'est une **reproduction** d'œuvres de The Pokémon Company, dans une page qui
  **fait la promotion** d'un produit : le cas le plus exposé de ce sujet, plus
  que le catalogue derrière un compte. L'exception de courte citation ne couvre
  pas, à notre avis, une illustration montrée en entier ;
- le risque concret : une demande de retrait, à laquelle il faut pouvoir
  répondre le jour même ; au pire, une action en contrefaçon ;
- la page 12 dit que Pokémon et les noms des séries appartiennent à leurs
  éditeurs et que Kibôtos n'est affilié à aucun. C'est une mention, **pas une
  autorisation**.

**Comment s'en protéger.**

1. Poser la question à l'avocat **avant de mettre cette version en ligne**, ou
   au plus tard avant d'ouvrir au grand public.
2. Repli prêt : les cartes et les animations sont deux dossiers
   (`client/src/vitrine/cartes/`, `client/src/vitrine/captures/`), écrits par
   deux scripts. Donner à ces scripts les visuels d'une série **autorisée**, ou
   photographiée par l'architecte, refait toute la vitrine sans toucher au code.
3. En cas de demande de retrait, la vitrine d'avant (2.9.0) se remet par un
   `git revert` et une mise en ligne.

**Lié à** : `OBJECTIF.md`, Q2 (d'où viendront les catalogues ?).

**Sources** : [Scryfall, documentation de l'API (« Use of Scryfall Data and Images »)](https://scryfall.com/docs/api),
[Wizards of the Coast, Fan Content Policy](https://company.wizards.com/en/legal/fancontentpolicy),
[YGOPRODeck, guide de l'API](https://ygoprodeck.com/api-guide/),
[Lorcast, documentation de l'API](https://lorcast.com/docs/api),
[Ravensburger, Community Code (non lu)](https://cdn.ravensburger.com/lorcana/community-code-en),
[Disney Lorcana, mentions légales](https://disneylorcana.com/en/legal-notice/),
[ONE PIECE CARD GAME, site officiel](https://en.onepiece-cardgame.com/),
[Dragon Ball Super Card Game Fusion World, site officiel](https://www.dbs-cardgame.com/fw/en/),
[TCGdex, conditions](https://ko.tcgdex.net/terms-and-conditions),
[TCGdex, FAQ](https://tcgdex.dev/faq),
[dépôt des cartes TCGdex (MIT)](https://www.github.com/tcgdex/cards-database),
fiches d'applications de collection sur l'App Store (par exemple
[TCG Companion](https://apps.apple.com/us/app/id1536768130),
[DittoDex](https://apps.apple.com/us/app/-/id1578380789)).

## 2. Catalogues récupérés (PokéCardex, TCGdex, Cardmarket, Bandai, Scryfall, YGOPRODeck, Lorcast)

**Statut : à vérifier — avocat. Bloquant.**

**Le problème.** Les séries du prototype ont été **récupérées
automatiquement** :

- Règne Delta : depuis PokéCardex (`scripts/scrape.mjs`), prix compris
  (`priceSource: 'Cardmarket (via PokéCardex)'`) ;
- 30ᵉ Anniversaire : depuis TCGdex, avec les prix de Cardmarket ;
- 30 décembre 2026 : les listes de tirages (reverses), les dates de sortie et
  trois illustrateurs ont été recoupés avec le dépôt ouvert de TCGdex
  (licence MIT) ; aucun visuel nouveau n'a été copié ;
- 1er janvier 2027 (2.10.0) : les 29 cartes de la vitrine et celles de ses
  captures viennent des visuels en haute définition de TCGdex ;
- les dix séries de test du 21 décembre 2026 : listes officielles de Bandai
  (One Piece, Dragon Ball, sans prix), Scryfall (Magic, prix Cardmarket),
  YGOPRODeck (Yu-Gi-Oh!, prix Cardmarket) et Lorcast (Lorcana, prix
  TCGplayer convertis en euros).

En Europe, une base de données dont la constitution a demandé un
investissement substantiel est protégée en elle-même (droit *sui generis*,
directive 96/9/CE ; en France, articles L341-1 et suivants du Code de la
propriété intellectuelle) : en extraire une partie substantielle sans
autorisation est interdit, même si chaque donnée isolée est libre. Le
`robots.txt` de PokéCardex exclut déjà les robots d'Anthropic (décision du
19 décembre).

**Ce qu'il faut faire.**

1. Lire les conditions de chaque source (PokéCardex, TCGdex, Cardmarket) :
   la réutilisation commerciale des données et des **prix** est-elle
   permise ?
2. Pour le produit public, ne garder que des sources **autorisées** (API
   sous licence, contributions des utilisateurs, imports de fichiers).
3. Ne jamais redistribuer les séries récupérées pour l'usage du prototype.

**Lié à** : `OBJECTIF.md`, Q2.

## 3. Marques : Pokémon, Yu-Gi-Oh!, One Piece, Dragon Ball, Magic, Lorcana, Panini, Topps… et Kibôtos

**Statut : à vérifier.**

- **Les noms des jeux** : les catégories et leurs éditeurs (2.2.0) citent
  des marques. Les citer pour **désigner** les cartes qu'on collectionne est
  en général admis, à condition de ne pas laisser croire à un partenariat :
  pas de logo, et une mention « Kibôtos n'est ni affilié à ni approuvé par
  The Pokémon Company, Nintendo, Konami, Bandai, Wizards of the Coast,
  Ravensburger, Disney, Panini ou Topps » dans les
  mentions légales et la fiche du magasin.
- **La vitrine** (2.10.0) cite Pokémon et deux de ses séries, sans logo ajouté
  (celui de l'éditeur figure sur les cartes montrées), avec la mention
  « Pokémon et les noms des séries appartiennent à leurs éditeurs. Kibôtos
  n'est affilié à aucun d'eux. » (page 12, en français et en anglais).
- **Le nom Kibôtos** : jamais recherché comme marque. Il faut consulter
  l'INPI et l'EUIPO (classes 9 et 42), puis le déposer et réserver les noms
  sur les magasins d'applications. C'est la question Q6 de `OBJECTIF.md`.

## 4. ML Kit : mesures d'usage envoyées à Google

**Statut : décidé (20 décembre 2026) ; points 1 et 2 faits (2.8.0), points 3 et 4 à faire.**

**Le problème.** Depuis la 2.3.0, l'APK lit les cartes avec **ML Kit Text
Recognition v2** de Google, embarqué (`mobile/LECTEUR.md`, section 17).

- **Gratuit**, sans redevance. Ses conditions intègrent les conditions des
  API Google, et interdisent de décompiler les modèles.
- **Les images ne quittent pas le téléphone** : ML Kit « does not send that
  data and the resultant outputs to Google servers ».
- En revanche, ML Kit envoie à Google des **mesures de diagnostic et
  d'usage** : fabricant et modèle du téléphone, version du système, nom et
  version de l'application, latence, réglages de l'API, types d'événements,
  codes d'erreur, identifiant d'installation. Le transport est chiffré, et
  ces données ne sont pas partagées avec des tiers. **Aucune option ne les
  coupe.** C'est à l'application d'en informer ses utilisateurs.

**La question de l'architecte : y a-t-il des limites d'usage, ou un
empêchement à le publier et à le faire payer ?**

- **Aucun quota** ni **aucune interdiction d'usage commercial** n'a été
  trouvé dans les pages lues. Google présente ML Kit comme gratuit, et la
  lecture se fait sur le téléphone : aucun serveur de Google n'est sollicité
  pour lire une carte, il n'y a donc rien à compter.
- **Ce qui reste à confirmer** :
  - relire en entier les conditions de ML Kit et des API Google ;
  - un guide de Google présente la reconnaissance v2 comme une **bêta**.
    Google pourrait alors la modifier ou l'arrêter. Le modèle est figé dans
    l'APK : une version publiée continue de marcher, mais il faudrait
    changer de moteur pour les mises à jour suivantes.

**La décision de l'architecte (20 décembre 2026).**

- Il le **déclare à Google Play**, dans la fiche *Data safety*, et **aux
  utilisateurs**, dans la politique de confidentialité.
- **Un utilisateur qui refuse n'a pas la lecture par la caméra.** Il garde
  la saisie du numéro de la carte au clavier.

**Ce qu'il faut faire.**

1. ~~Afficher dans l'application, **avant la première lecture**, ce que ML
   Kit envoie à Google, avec « Accepter » et « Refuser ». En cas de refus,
   le bouton caméra n'ouvre pas le viseur et renvoie au clavier.~~ Fait
   (2.8.0, `mobile/app/www/kb/accord.js`).
2. ~~Retenir ce choix et pouvoir le **changer dans les Réglages**.~~ Fait.
   **À vérifier sur le téléphone** : le moteur n'est créé qu'à l'ouverture du
   viseur, mais la bibliothèque de Google se prépare toute seule au lancement
   de l'application (`MlKitInitProvider`). Si elle envoie quelque chose à ce
   moment-là, il faudra retirer ce démarrage du manifeste Android et l'appeler
   après l'accord.
3. Le décrire dans la politique de confidentialité (sujet 5) et dans la
   fiche *Data safety* de Google Play (sujet 11).
4. Relire en entier les conditions de ML Kit et des API Google.
5. Rejouer la comparaison avec le moteur de secours (Tesseract, libre,
   Apache 2.0) si Google arrête la v2.

Quand les points 1 à 4 seront faits, le titre de ce sujet sera barré.

**Sources** : [conditions de ML Kit](https://developers.google.com/ml-kit/terms),
[données envoyées par ML Kit sur Android](https://developers.google.com/ml-kit/android-data-disclosure),
[reconnaissance de texte v2 sur Android](https://developers.google.com/ml-kit/vision/text-recognition/v2/android).

## 5. Données personnelles (RGPD), mineurs compris

**Statut : à faire. Bloquant.**

**Ce que Kibôtos traite.** Identifiant, nom affiché, mot de passe (haché par
scrypt), sessions (empreinte du jeton, navigateur), collection, listes,
mouvements (avec les personnes et les lieux saisis), journal de
l'administration, adresses IP dans les journaux du serveur, mesures de ML
Kit (sujet 4).

**La vitrine** (2.4.0) ne pose aucun cookie et ne mesure rien : elle garde
seulement la langue choisie dans le navigateur (`localStorage`,
`kb.vitrine.langue`). Un réglage demandé par le visiteur lui-même relève à
notre avis des traceurs exemptés de consentement ; c'est à confirmer.

**Sur le téléphone** (2.9.0) : pour marcher dans un salon sans réseau, le
carnet d'échange garde sur l'appareil la liste des cartes du compte (IndexedDB
`kibotos-carnet`), et le temps d'une session la personne et le lieu du dernier
échange noté. Rien ne part ailleurs que vers Kibôtos ; tout s'efface à la
déconnexion. À dire dans la politique de confidentialité.

**Ce qui manque.**

- une **politique de confidentialité** : qui traite quoi, pourquoi, sur
  quelle base légale (le contrat, pour la collection), combien de temps,
  chez quel **hébergeur** (le prestataire du serveur, à nommer), et les
  droits de chacun ;
- ~~la **suppression de son compte** par l'utilisateur lui-même~~ : fait
  (sujet 6) ; l'export de la collection existe aussi ;
- un **registre des traitements** : l'allègement des entreprises de moins
  de 250 personnes ne vaut pas pour un traitement régulier, et celui de
  Kibôtos l'est ;
- la **sécurité** : l'authentification de **MongoDB n'est pas activée** sur
  le serveur (`OBJECTIF.md`, Q7) ; la base est copiée chaque jour depuis la
  2.8.0, mais **sur le même disque** : une copie ailleurs reste à organiser ;
- une procédure en cas de **fuite** : prévenir la CNIL sous 72 heures ;
- **les mineurs** : en France, avant **15 ans**, le consentement doit être
  donné conjointement par le mineur et par un titulaire de l'autorité
  parentale (article 45 de la loi Informatique et Libertés). Beaucoup de
  collectionneurs de cartes Pokémon sont des enfants. Il faut décider :
  réserver Kibôtos aux 15 ans et plus dans les CGU, ou prévoir l'accord des
  parents.

**Sources** : [CNIL, les droits numériques des mineurs](https://www.cnil.fr/fr/les-droits-numeriques-des-mineurs),
[CNIL, encadrer la capacité d'agir des mineurs en ligne](https://www.cnil.fr/fr/recommandation-1-encadrer-la-capacite-dagir-des-mineurs-en-ligne).

## 6. ~~Supprimer son compte (Google Play, RGPD)~~

**Statut : résolu (2.8.0, 31 décembre 2026).** « Supprimer mon compte » dans
« Mon compte » (web) et dans les Réglages (mobile), avec mot de passe,
identifiant à retaper et copie proposée avant ; page publique, en français et
en anglais : <https://kibotos.cephalosophie.com/supprimer-mon-compte> (après la
mise en ligne de la 2.8.0). Reste une ligne au journal, sans nom, et les
sauvegardes complètes, 30 jours au plus. **À faire par l'architecte** : donner
cette adresse dans la fiche *Data safety* de Google Play. Quand il y aura des
achats en euros, les factures devront être gardées dix ans : à ajouter à la
page ce jour-là (sujet 9).

**Le problème.** Google Play exige de toute application qui permet de créer
un compte :

- un chemin **dans l'application** pour supprimer son compte ;
- **une page web**, dont le lien est donné dans la fiche *Data safety*, pour
  le demander sans réinstaller l'application ;
- la suppression des **données du compte** : seules peuvent être gardées
  celles qu'une raison légitime impose (sécurité, fraude, obligations
  légales).

Sinon, Google Play **refuse les nouvelles versions**. Le RGPD donne le même
droit à l'effacement.

Kibôtos n'a pas cette fonction : seul un super administrateur peut agir sur
un compte. La règle 1 du projet (ne jamais supprimer de données sans accord)
vise les actions de Claude et des administrateurs. Une suppression demandée
par l'utilisateur lui-même est son droit.

**Ce qu'il faut faire.** « Supprimer mon compte » dans « Mon compte » (web)
et les Réglages (mobile), avec confirmation et export proposé avant ; une
page publique pour en faire la demande ; décider ce qui reste et combien de
temps (journal d'administration, factures).

**Sources** : [Google Play, suppression de compte](https://support.google.com/googleplay/android-developer/answer/13327111),
[Android Developers, concevoir la suppression de compte](https://android-developers.googleblog.com/2024/03/designing-your-account-deletion-experience-google-play.html).

## 7. Mentions légales, CGU, CGV

**Statut : à faire. Bloquant.**

Kibôtos n'a aujourd'hui ni mentions légales, ni conditions d'utilisation, ni
conditions de vente.

- **Mentions légales** (loi pour la confiance dans l'économie numérique) :
  l'éditeur (Cephalo Sophie : dénomination, forme, siège, numéro
  d'immatriculation, directeur de la publication) et l'**hébergeur** (nom,
  adresse, téléphone). À afficher sur le site et dans l'application.
- **CGU** :
  - les règles d'usage ;
  - les séries privées importées par les utilisateurs (sujet 8) ;
  - l'âge minimum (sujet 5) ;
  - la limite de classeurs ;
  - la suspension d'un compte ;
  - la **valeur affichée** : la « valeur retenue » est le prix source
    majoré de 60 % (`CLAUDE.md`, section 10). Ce n'est **pas un prix de
    marché**, et il faut le dire, pour ne pas induire en erreur.
- **CGV** dès qu'un service est payant (sujet 9).
- **Où les afficher** : la vitrine (2.4.0) est la première page que voit un
  visiteur, à l'adresse du site ; ses liens vers les mentions légales, les
  CGU et la politique de confidentialité iront au **dos du classeur**, à
  côté de Cephalo Sophie, et sur la page 0, sous la création de compte.

## 8. Contenus importés par les utilisateurs (DSA)

**Statut : à vérifier.**

Un utilisateur peut importer **sa propre série**, avec ses visuels, stockée
sur le serveur de Kibôtos. Kibôtos est alors un **hébergeur** au sens du
règlement européen sur les services numériques (DSA).

- Pour un hébergeur, même petit, il faut un **point de contact** (articles 11
  et 12) et un moyen de **signaler un contenu illicite** (article 16).
- Les allègements des micro et petites entreprises (moins de 50 personnes,
  10 M€) portent surtout sur les obligations des plateformes.
- Les séries privées ne sont montrées qu'à leur propriétaire : Kibôtos ne
  les diffuse pas au public. Ce n'est donc probablement pas une
  « plateforme en ligne », mais c'est à confirmer.

**Ce qu'il faut faire.** Une adresse de contact et un formulaire de
signalement ; relire les articles 11, 12, 16 et 17 du règlement (UE)
2022/2065.

**Sources** : [guide DSA pour les micro et petites entreprises (Luxembourg)](https://concurrence.public.lu/dam-assets/fr/publications/documents-information/digital-services-act/guide-dsa-micro-et-petites-entreprises.pdf),
[Taylor Wessing, vue d'ensemble du DSA](https://www.taylorwessing.com/de/interface/2022/the-eus-digital-services-act/digital-services-act---an-overview).

## 9. Abonnements et paiements

**Statut : à faire — avocat, avant d'encaisser le premier euro.**

- **Dans l'application Android**, un abonnement à un service numérique
  passe par la **facturation de Google Play**, ou, pour les utilisateurs de
  l'Espace économique européen, par une **facturation alternative** ou un
  **lien vers le web** (programmes de Google, sous conditions). Commissions
  annoncées par Google en juin 2026 pour les États-Unis, l'EEE et le
  Royaume-Uni : 10 % de frais de service sur les abonnements, plus 5 % de
  facturation si elle passe par Google Play. Les montants sont à vérifier
  au moment du lancement.
- **Sur le web** : un prestataire de paiement (Stripe ou autre).
- **Ce qui peut être payant** : pas l'accès aux cartes Magic. Scryfall et
  la *Fan Content Policy* de Wizards interdisent de le faire payer (voir
  « Les visuels et les catalogues, expliqués simplement »). Un abonnement
  devra porter sur des services (statistiques, classeurs en plus…) qui ne
  ferment pas l'accès aux cartes de ce jeu.
- **Droit de la consommation** :
  - informations avant la vente, et prix toutes taxes comprises ;
  - **droit de rétractation de 14 jours**. Pour un service numérique fourni
    tout de suite, il faut l'accord exprès du client pour y renoncer ;
  - **résiliation « en trois clics »** (article L215-1-1 du Code de la
    consommation, depuis le 1ᵉʳ juin 2023). Une fonction de résiliation
    permanente, directe et facile d'accès est exigée dans le site et dans
    l'application ; à défaut, l'amende peut atteindre 75 000 € ;
  - information sur la tacite reconduction (loi Chatel).
- **TVA** : sur les ventes de services numériques aux particuliers d'autres
  pays de l'UE, la TVA du pays du client (guichet unique OSS).
- **iOS**, le jour venu : les règles de l'App Store, différentes.

**Sources** : [Google Play, facturation alternative dans l'EEE](https://support.google.com/googleplay/android-developer/answer/12348241),
[Android Developers, nouveaux choix de facturation (juin 2026)](https://android-developers.googleblog.com/2026/06/play-expanded-billing.html),
[DGCCRF, résilier ses contrats conclus sur Internet](https://www.economie.gouv.fr/dgccrf/resilier-ses-contrats-conclus-sur-internet-est-desormais-plus-facile).

## 10. Licences des logiciels libres

**Statut : fait (2.8.0), une liste à vérifier sur l'APK construite.**

L'APK et le site redistribuent des logiciels sous licence :

- **Tesseract.js** et **CameraX / AndroidX** : Apache 2.0 ;
- **Capacitor**, **React** et la plupart des paquets npm : MIT ;
- les **polices** embarquées : par npm sur le web (Inter, Outfit,
  Commissioner) ; dix-sept dans l'application mobile, toutes sous SIL Open Font
  License 1.1 sauf Special Elite (Craft), sous Apache 2.0 ;
- **ML Kit** : ses propres conditions (sujet 4), pas une licence libre.

Les licences Apache 2.0 et MIT exigent de joindre leur texte (et, pour
Apache, le fichier NOTICE s'il existe) à toute copie distribuée. Les
licences de Tesseract sont déjà copiées dans `www/vendor/tesseract/`.

**Fait (2.8.0).** `npm run licences` écrit la page publique `/licences` (lien
au dos du classeur de la vitrine et dans « Fonctionnalités ») et la liste de
l'application mobile (Réglages, « À propos », lisible sans réseau) : un texte
par licence, chaque paquet avec sa version et ses droits. La liste vient des
verrous npm ; les droits des polices sont ceux inscrits dans leurs fichiers.
`npm run check` échoue si une dépendance distribuée ou une police change sans
que la page suive. Le back-office, réservé à l'équipe, et ce qui tourne sur le
serveur ne sont pas distribués : ils n'y sont pas.

**À vérifier.** Les bibliothèques Android de l'APK (AndroidX, Kotlin, Guava) sont
écrites à la main dans `mobile/app/tools/tiers.json` : npm ne les connaît pas.
À la prochaine construction de l'APK, comparer avec
`./gradlew :app:dependencies --configuration releaseRuntimeClasspath`.

## 11. Règles de Google Play (permissions, fiche)

**Statut : à faire. Bloquant pour Google Play.**

- **Politique de confidentialité** : une adresse publique est exigée, à plus
  forte raison avec la permission **caméra**.
- **Fiche *Data safety*** : les données du compte, la collection, les
  mesures de ML Kit (sujet 4) et le lien de suppression de compte
  (sujet 6).
- **Permissions** : n'en garder que ce qu'il faut à la version publiée.
  `ACCESS_LOCAL_NETWORK` ne sert qu'à joindre un serveur de la maison
  pendant le développement (`CLAUDE.md`, section 19). Elle n'a pas sa place
  dans l'APK du magasin.
- **Version publiée** : seule l'APK de débogage a été essayée ; la version
  de publication (`minifyEnabled`, signature) ne l'a jamais été.

## 12. Accessibilité (directive européenne)

**Statut : à vérifier.**

L'acte européen sur l'accessibilité s'applique depuis le 28 juin 2025 à
certains services en ligne vendus aux consommateurs. Les
**microentreprises** de services (moins de 10 personnes, 2 M€ au plus) en
sont exemptées. Kibôtos l'est probablement aujourd'hui, ce qui reste à
confirmer à mesure qu'il grandit. Les contrastes mesurés (4,5:1) et les
cibles tactiles de 40 px vont déjà dans ce sens.

## 13. Boutique : diamants, classeurs, VIP, scans, publicité

**Statut : à trancher — l'architecte, puis un avocat, avant d'encaisser ou
d'afficher une annonce.** Écrit le 23 décembre 2026, avec la 2.5.0.

Le back-office sait vendre des classeurs, des jours VIP et des scans, et
régler des annonces. Aujourd'hui rien n'est payé en argent et aucune annonce
ne s'affiche. Points ouverts :

- **Accès payant aux cartes de certains jeux.** La politique de Wizards
  (Magic) interdit de faire payer l'accès à son contenu, et la décision du
  21 décembre dit qu'aucune information de carte n'est réservée à certains.
  Or une limite de classeurs, ou de scans, qu'on lève en payant peut être lue
  comme un accès payant, et des annonces comme un usage commercial. **Ce qui
  reste gratuit et sans limite** : consulter le catalogue et saisir ses cartes
  au clavier. Piste : exempter les séries des jeux concernés, ou les retirer.
- **Diamants.** Monnaie virtuelle gratuite, ni achetable ni remboursable
  aujourd'hui. Vendus un jour contre des euros, ils demandent un prix
  réel affiché et des règles de remboursement.
- **Pas de tirage au sort payant** (coffres, boosters à contenu inconnu) :
  chaque offre dit exactement ce qu'elle contient. À conserver : le hasard
  payant relève de règles bien plus strictes, surtout pour les mineurs.
- **Publicité** : consentement avant toute annonce en Europe, annonces non
  personnalisées pour les mineurs, déclaration dans les fiches des stores.
- **Paiements** : voir le sujet 9.
