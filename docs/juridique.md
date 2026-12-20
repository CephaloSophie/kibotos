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
| 1 | Visuels et textes des cartes | **oui** | à vérifier — avocat |
| 2 | Catalogues récupérés (PokéCardex, TCGdex, Cardmarket) | **oui** | à vérifier — avocat |
| 3 | Marques : Pokémon, Yu-Gi-Oh!, Panini, Topps… et Kibôtos | oui (Kibôtos) | à vérifier |
| 4 | ML Kit : mesures d'usage envoyées à Google | non, si déclaré | décidé, à faire |
| 5 | Données personnelles (RGPD), mineurs compris | **oui** | à faire |
| 6 | Supprimer son compte (Google Play, RGPD) | **oui** (Google Play) | à faire |
| 7 | Mentions légales, CGU, CGV | **oui** | à faire |
| 8 | Contenus importés par les utilisateurs (DSA) | non | à vérifier |
| 9 | Abonnements et paiements | **oui** (avant d'encaisser) | à faire — avocat |
| 10 | Licences des logiciels libres | non, mais obligatoire | à faire |
| 11 | Règles de Google Play (permissions, fiche) | oui (Google Play) | à faire |
| 12 | Accessibilité (directive européenne) | probablement non | à vérifier |

---

## 1. Visuels et textes des cartes

**Statut : à vérifier — avocat. Bloquant.**

**Le problème.** Chaque carte porte la mention de ses ayants droit (sur la
Démétéros : « ©2026 Pokémon/Nintendo/Creatures/GAME FREAK »). Kibôtos
**stocke et sert** les visuels des cartes (`public/images/`), et les montre
en grand (classeur, fiche, confirmation du lecteur). Ces visuels viennent de
PokéCardex (Règne Delta) et de TCGdex (30ᵉ Anniversaire).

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

**Lié à** : `OBJECTIF.md`, Q2 (d'où viendront les catalogues ?).

**Sources** : [TCGdex, conditions](https://ko.tcgdex.net/terms-and-conditions),
[TCGdex, FAQ](https://tcgdex.dev/faq),
[dépôt des cartes TCGdex (MIT)](https://www.github.com/tcgdex/cards-database),
fiches d'applications de collection sur l'App Store (par exemple
[TCG Companion](https://apps.apple.com/us/app/id1536768130),
[DittoDex](https://apps.apple.com/us/app/-/id1578380789)).

## 2. Catalogues récupérés (PokéCardex, TCGdex, Cardmarket)

**Statut : à vérifier — avocat. Bloquant.**

**Le problème.** Les séries du prototype ont été **récupérées
automatiquement** :

- Règne Delta : depuis PokéCardex (`scripts/scrape.mjs`), prix compris
  (`priceSource: 'Cardmarket (via PokéCardex)'`) ;
- 30ᵉ Anniversaire : depuis TCGdex, avec les prix de Cardmarket.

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

## 3. Marques : Pokémon, Yu-Gi-Oh!, Panini, Topps… et Kibôtos

**Statut : à vérifier.**

- **Les noms des jeux** : les catégories et leurs éditeurs (2.2.0) citent
  des marques. Les citer pour **désigner** les cartes qu'on collectionne est
  en général admis, à condition de ne pas laisser croire à un partenariat :
  pas de logo, et une mention « Kibôtos n'est ni affilié à ni approuvé par
  The Pokémon Company, Nintendo, Konami, Panini ou Topps » dans les
  mentions légales et la fiche du magasin.
- **Le nom Kibôtos** : jamais recherché comme marque. Il faut consulter
  l'INPI et l'EUIPO (classes 9 et 42), puis le déposer et réserver les noms
  sur les magasins d'applications. C'est la question Q6 de `OBJECTIF.md`.

## 4. ML Kit : mesures d'usage envoyées à Google

**Statut : décidé (20 décembre 2026), à faire.**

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

1. Afficher dans l'application, **avant la première lecture**, ce que ML
   Kit envoie à Google, avec « Accepter » et « Refuser ». En cas de refus,
   le bouton caméra n'ouvre pas le viseur et renvoie au clavier.
2. Retenir ce choix et pouvoir le **changer dans les Réglages**.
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

**Ce qui manque.**

- une **politique de confidentialité** : qui traite quoi, pourquoi, sur
  quelle base légale (le contrat, pour la collection), combien de temps,
  chez quel **hébergeur** (le prestataire du serveur, à nommer), et les
  droits de chacun ;
- la **suppression de son compte** par l'utilisateur lui-même (sujet 6) ;
  l'export de la collection existe déjà ;
- un **registre des traitements** : l'allègement des entreprises de moins
  de 250 personnes ne vaut pas pour un traitement régulier, et celui de
  Kibôtos l'est ;
- la **sécurité** : l'authentification de **MongoDB n'est pas activée** sur
  le serveur (`OBJECTIF.md`, Q7) ; aucune sauvegarde n'y est planifiée ;
- une procédure en cas de **fuite** : prévenir la CNIL sous 72 heures ;
- **les mineurs** : en France, avant **15 ans**, le consentement doit être
  donné conjointement par le mineur et par un titulaire de l'autorité
  parentale (article 45 de la loi Informatique et Libertés). Beaucoup de
  collectionneurs de cartes Pokémon sont des enfants. Il faut décider :
  réserver Kibôtos aux 15 ans et plus dans les CGU, ou prévoir l'accord des
  parents.

**Sources** : [CNIL, les droits numériques des mineurs](https://www.cnil.fr/fr/les-droits-numeriques-des-mineurs),
[CNIL, encadrer la capacité d'agir des mineurs en ligne](https://www.cnil.fr/fr/recommandation-1-encadrer-la-capacite-dagir-des-mineurs-en-ligne).

## 6. Supprimer son compte (Google Play, RGPD)

**Statut : à faire. Bloquant pour Google Play.**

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

**Statut : à faire.**

L'APK et le site redistribuent des logiciels sous licence :

- **Tesseract.js** et **CameraX / AndroidX** : Apache 2.0 ;
- **Capacitor**, **React** et la plupart des paquets npm : MIT ;
- les **polices** embarquées : à recenser, souvent SIL Open Font License ;
- **ML Kit** : ses propres conditions (sujet 4), pas une licence libre.

Les licences Apache 2.0 et MIT exigent de joindre leur texte (et, pour
Apache, le fichier NOTICE s'il existe) à toute copie distribuée. Les
licences de Tesseract sont déjà copiées dans `www/vendor/tesseract/`.

**Ce qu'il faut faire.** Un écran « Licences » (Réglages du mobile, pied de
page du web), produit automatiquement à partir des dépendances.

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
