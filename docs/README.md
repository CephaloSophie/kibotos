# Documentation technique de Kibôtos

Ce dossier décrit **comment Kibôtos est construit** : de quoi est fait
chaque morceau, comment les morceaux se parlent, et ce qu'il ne faut pas
casser en les modifiant. Il s'adresse à un développeur ou à une IA qui
reprend le projet pour le faire évoluer, le corriger ou le restructurer.

Tout ce qui est écrit ici a été relevé dans le code de la **version 2.6.0**
(23 décembre 2026), puis complété pour la **2.8.0** (31 décembre 2026) : les
objectifs d'une série, la bibliothèque et le rideau du lecteur. `npm run
docs:check` vérifie que chaque fichier cité existe. Quand le code et ce dossier divergent, **le code fait
foi** : corrigez alors le document dans la même modification.

## Par où commencer

| Vous voulez… | Lisez |
|---|---|
| comprendre le projet en dix minutes | [architecture.md](architecture.md) |
| connaître les règles à ne jamais casser | `CLAUDE.md` à la racine (sections 2, 5, 6, 10), puis [regles-metier.md](regles-metier.md) |
| savoir où vit une donnée | [donnees.md](donnees.md) |
| appeler ou modifier une route | [api.md](api.md), puis [serveur.md](serveur.md) |
| toucher aux comptes, aux droits, aux en-têtes | [securite.md](securite.md) |
| modifier un écran du web | [web.md](web.md) |
| modifier le back-office : catalogue, joueurs, boutique, intégrations | [backoffice/README.md](backoffice/README.md) |
| modifier l'application mobile | [mobile.md](mobile.md) |
| modifier la page d'accueil publique | [vitrine.md](vitrine.md) |
| savoir dans quel environnement on travaille, en changer | [environnements.md](environnements.md) |
| écrire ou lancer des tests | [tests.md](tests.md) |
| lancer, sauvegarder, mettre en ligne | [exploitation.md](exploitation.md) |
| ajouter une fonction ou restructurer sans rien casser | [contribuer.md](contribuer.md) |

## Les documents du dépôt

| Document | Ce qu'il contient |
|---|---|
| `CLAUDE.md` (et sa copie `AGENTS.md`) | les **règles du projet**, son vocabulaire, ses décisions, l'historique des demandes. Toute IA le lit avant de coder |
| `README.md` | le mode d'emploi pour l'utilisateur : démarrer, ce que fait l'application, formats d'import |
| `OBJECTIF.md` | le produit visé, les questions ouvertes, le tableau des décisions de l'architecte |
| `CHANGELOG.md` | une entrée par version |
| `docs/` (ce dossier) | la documentation technique |
| `docs/backoffice/` | le back-office : architecture, modules, données, économie, intégrations, sécurité, exploitation |
| `docs/juridique.md` | ce qu'il faut régler avant une publication grand public |
| `docs/identification-des-cartes.md` | l'étude de la reconnaissance des cartes (fiche, OCR téléphone ou serveur) |
| `client/src/templates/README.md` | les modèles d'affichage du web : jetons, profils d'appareil, dupliquer un modèle |
| `mobile/README.md` | l'application mobile côté usage : thèmes, Android, navigateur |
| `mobile/LECTEUR.md` | le lecteur de cartes par caméra : objectif, choix, mesures |
| `mobile/designs/BRIEF.md` | le cahier des charges des sept maquettes mobiles |
| `deploy/README.md` | le serveur en ligne : mise à jour, pièges, retour arrière |

## Ce qu'il faut savoir avant tout

1. **Les données de collection ne se suppriment jamais sans accord
   explicite.** MongoDB tourne en *standalone* : pas d'oplog, pas de
   retour en arrière. Sauvegardez avant toute écriture (`npm run backup`).
2. **Toute donnée d'un collectionneur porte `userId`**, et chacun de ses
   index commence par `userId`. Une requête ne lit que les lignes de celui
   qui la fait.
3. **Le serveur fait foi** : le client vérifie pour le confort, le serveur
   vérifie toujours (booster, limite de classeurs, droits, visibilité).
4. **Aucune ressource externe** : ni CDN, ni police, ni image d'ailleurs.
   La politique de contenu (CSP) l'interdit d'ailleurs au navigateur.
5. **Français** pour l'interface, les messages d'erreur, les commentaires
   et les documents ; **anglais** pour les messages de commit, sans
   guillemets doubles.
6. **Commits, push et mise en ligne appartiennent à l'architecte** : on les
   prépare, on ne les lance que sur sa demande.

## Glossaire

| Terme | Sens dans le code |
|---|---|
| catégorie | un jeu de cartes (Pokémon, One Piece…) : `categories` |
| série | un set de cartes : `series` ; **du catalogue** si `ownerId` est `null`, **privée** sinon |
| carte | une carte du catalogue : `cards` |
| ligne de collection, item | ce qu'un compte possède d'une carte : `items` |
| exemplaire | une copie physique, datée : `items.copies[]` |
| suivre une série | `userSeries.tracked = true` : elle apparaît dans « Mes séries » |
| fois, niveau, run | une série peut être faite plusieurs fois : `userSeries.runs` ; le niveau N = les cartes détenues au moins N fois |
| classeur | une série suivie faite une fois ; une série faite trois fois = trois classeurs |
| pochette | une case d'un classeur, comptée à partir de 0 d'une page à l'autre ; ce qui y est rangé : `planPockets()` |
| tome | la suite d'un classeur quand toutes ses feuilles sont pleines |
| emplacement d'un classeur | où il est posé chez soi (« Salon, étagère 2 ») : `binder.place` ; rien à voir avec l'emplacement de l'économie |
| carnet | ce qu'on cherche et ce qu'on peut échanger : `tradebook` |
| couverture | l'apparence d'un classeur : `userSeries.theme` (classeur 1), `userSeries.covers[n]` |
| lot | un ajout de cartes, annulable : `batches` |
| booster | le nombre maximum de cartes d'un lot pour une série : `series.booster` |
| mouvement | échange, don, vente ou perte : `movements` |
| pointage | un inventaire physique : `inventories` |
| diamants | la monnaie gagnée en ouvrant Kibôtos : `wallets.diamonds` |
| emplacement | la place d'un classeur, avec sa capacité en cartes ([backoffice/economie.md](backoffice/economie.md)) |
| publication | les réglages de l'économie envoyés par le back-office : `settings` `economie` |
| canal de service | l'API que seul le back-office appelle : `127.0.0.1:4010` |
| validation | l'envoi d'un brouillon à un validateur : `reviews` |
| valeur retenue | le prix source + 60 % : `priceEur` ; le prix source est `basePriceEur` |
| périmètre, scope | `req.scope = { userId, categoryId }`, posé sur chaque requête |
| environnement | `local`, `dev`, `test`, `recette`, `prod` : un jeu de ports et de bases (`config/environments/`) |
| module, fonctionnalité | un dossier par sujet : `server/src/modules/<module>/`, `client/src/features/<fonction>/` |
| cas d'usage | ce qu'une route fait faire : une fonction par fichier, dans `services/` |
| domaine | les règles métier, en fonctions pures : `domain/` |
| modèle d'affichage | l'habillage du web : Studio, Atelier (`client/src/templates/`) |
| thème mobile | l'une des sept applications mobiles : électrique, plante, mer, sable, feu, craft, arcade |
| noyau mobile | `mobile/app/www/kb/`, partagé par les sept thèmes |
| grand classeur, mur | sur le téléphone : le classeur plein écran, une ou deux pages ; tous les classeurs en petit |
| vitrine | la page publique en forme de classeur, à `/` sans session |
