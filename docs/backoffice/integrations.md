# Intégrations

## AdMob

Réglages : identifiant d'application et blocs d'annonces (bannière,
interstitiel, ouverture), pour **Android** et pour **iPhone** ; emplacements ;
délai entre deux interstitiels ; mode test ; aucune annonce pour les VIP.

Ce ne sont pas des secrets : ces identifiants sont lisibles dans toute
application publiée. Ils partent avec les publications.

**Reste à faire pour qu'une annonce s'affiche** :

1. le SDK AdMob dans `mobile/app` (greffon Capacitor), Android puis iOS ;
2. le recueil du **consentement** avant toute annonce (Google UMP), exigé en
   Europe, et l'autorisation de suivi d'Apple ;
3. la déclaration dans Google Play et l'App Store ([juridique.md](../juridique.md)) ;
4. la version iPhone de l'application elle-même, qui n'existe pas.

Garder le **mode test** jusque-là : cliquer ses propres annonces fait fermer
un compte AdMob.

## Google Play et App Store

| | Google Play | App Store |
|---|---|---|
| Identifiant | nom de paquet | bundle |
| Clé | fichier JSON du compte de service | fichier `.p8`, avec Issuer ID et Key ID |
| Où l'obtenir | Google Cloud → compte de service, invité ensuite dans la Play Console | App Store Connect → Utilisateurs et accès → Intégrations |
| Test | jeton OAuth, puis lecture de l'application | jeton signé ES256, puis appel à l'API |

- La clé est **chiffrée** avant d'être écrite et n'est **jamais renvoyée** :
  l'écran en montre l'empreinte. Champ laissé vide = clé gardée.
- « Tester la clé enregistrée » appelle Google ou Apple. Ces tests sont
  écrits d'après leur documentation, **jamais essayés avec un vrai compte**.
- Chaque offre en euros porte son identifiant de produit Android et iOS ; un
  produit ne sert qu'à une offre.

**Reste à faire pour encaisser** :

1. Play Billing et StoreKit dans l'application mobile ;
2. la **vérification du reçu** par le back-office auprès du store, puis la
   livraison par le portefeuille, avec l'identifiant de transaction comme
   `opId` : un reçu rejoué ne livre pas deux fois ;
3. les notifications de remboursement de Google et d'Apple ;
4. les points de [juridique.md](../juridique.md) : CGV, rétractation, TVA.
