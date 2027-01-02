# Architecture

## Qui possède quoi

| Donnée | Propriétaire | Base |
|---|---|---|
| Équipe, sessions, journal du back-office | back-office | `kibotos_backoffice` |
| Réglages des comptes, récompenses, modèles de classeurs, offres, AdMob | back-office | `kibotos_backoffice` |
| Comptes de stores (clés chiffrées) | back-office | `kibotos_backoffice` |
| Catalogue, validations, journal du catalogue | Kibôtos | `pokedex` (local), `kibotos` (en ligne) |
| Joueurs, collections, portefeuilles, scans | Kibôtos | la même |

**Un seul écrivain par donnée.** Le back-office n'ouvre jamais la base de
Kibôtos, et Kibôtos n'ouvre jamais celle du back-office.

```
 équipe ─► backoffice/front (Angular 22) ─► backoffice/server (Express, Mongoose) ─► kibotos_backoffice
                                                     │
                       canal de service 127.0.0.1:4010 (clé partagée + auteur signé)
                                                     ▼
 joueurs ─► web, mobile ─────────────────────► server/ (Kibôtos) ─────────────────► pokedex
```

## Le canal de service

- **Une écoute à part** dans le processus de Kibôtos (`server/src/app/serviceApp.js`),
  sur `127.0.0.1` seulement, port de Kibôtos + 10 (4010 en local). Elle n'est
  jamais montée sous `/api` : aucun chemin public n'y mène, et Nginx ne la
  relaie pas. Sans `KIBOTOS_SERVICE_KEY`, elle ne s'ouvre pas ;
  port déjà pris, elle reste fermée et le site des joueurs s'ouvre quand même.
- Chaque appel porte `X-Kibotos-Service-Key` et `X-Kibotos-Actor`
  (l'auteur : identifiant, nom, rôle, en JSON base64url). **Kibôtos
  revérifie les droits** de ce rôle (`auth/domain/roles.js`) et signe le journal.
- Kibôtos garde ses règles : circuit de validation, prix, instantanés. Le
  back-office ne les recopie pas.
- Catalogue : le module `catalog` relaie ces routes telles quelles, sur une
  **liste fermée** de chemins ; un import part en flux, sans passer en
  mémoire.

## Les publications

Un réglage de l'économie (comptes, récompenses, classeurs, offres, AdMob)
arrive chez Kibôtos par une **publication** :

1. l'enregistrement est écrit dans la base du back-office ;
2. `PublicationService` assemble **toutes** les sections, calcule une
   empreinte (SHA-256 du JSON aux clés triées) et crée une révision
   numérotée, sauf si rien n'a changé ;
3. la révision part par `PUT /service/economy/publication`. Kibôtos contrôle
   le contenu entier avant d'écrire, et refuse une révision plus ancienne
   que la sienne ;
4. Kibôtos la garde dans `settings` (`_id: 'economie'`) et **en mémoire** :
   aucune lecture de plus par requête.

| Il arrive que… | Alors |
|---|---|
| Kibôtos ne réponde pas | la révision reste en attente, renvoyée toutes les 30 s (`BACKOFFICE_PUBLISH_EVERY_MS`) |
| le back-office soit arrêté | rien ne change pour les joueurs : Kibôtos ne l'appelle jamais |
| le back-office s'arrête entre l'enregistrement et l'envoi | rattrapé à son démarrage, ou dès que Kibôtos répond (`catchUp`) |
| la base de Kibôtos soit restaurée d'une copie ancienne | rattrapé de même, avec un numéro plus haut |
| « Compte gratuit et VIP » n'ait jamais été enregistré, et que Kibôtos ne réponde pas | aucune limite n'est **devinée** : la dernière publiée est reprise, sinon l'envoi attend |
| rien n'ait jamais été publié | Kibôtos fonctionne comme avant la 2.5.0 |
| deux personnes modifient le même réglage ou la même offre | la seconde reçoit 409 : chacun porte une version |

L'écran **Envoi des réglages** montre l'état et l'historique.

## Dans le code

```
backoffice/server/src/
  main.ts · Backoffice.ts   démarrage ; assemblage : le seul endroit qui connaît tous les modules
  core/                     config, base, HTTP, sécurité, réglages versionnés : aucun métier
    access/                 rôles, permissions, auteur d'une requête : lus par tous les modules
  cli/                      setupAdmin, seedEconomy, backup
  modules/<module>/
    <Module>Module.ts       ses routes et ses services
    controllers/            HTTP → service
    services/               les règles
    repositories/           l'accès aux données
    models/                 schémas Mongoose, avec leurs index
    dtos/                   contrôle de ce qui entre (zod)
    enums/ · types/ · middlewares/
backoffice/front/src/app/
  core/                     session, coque, appels
    navigation/             le menu : components/ (barres, arbre, recherche) ·
                            services/ (favoris, visites, repli) · domain/ (règles pures)
  shared/                   briques d'interface et leurs services
  modules/<module>/         pages/ components/ services/ models/ enums/
backoffice/front/src/styles/   les feuilles communes, une par sujet
```

Une classe, un modèle, une énumération **par fichier** ; un répertoire par
type. Un module qui n'a pas de collection n'a pas de `models/`. Côté interface,
un composant long a son gabarit et ses styles dans leurs propres fichiers.

Les frontières (socle sans métier, interface et serveur séparés, aucun code
partagé avec Kibôtos) sont vérifiées par `npm run architecture`
([architecture.md](../architecture.md#les-couches-et-ce-qui-les-garde)).

Un module en reçoit un autre **par son constructeur**, dans `Backoffice.ts` ;
les droits, dont tous ont besoin, sont dans `core/access/`. `publication` ne connaît aucun des
modules qu'il publie : ce sont eux qui s'inscrivent (`register`).

## Charge

- Listes paginées et bornées, triées sur un index. Recherche de joueurs par
  **début** de nom : elle suit un index, une recherche « contient » lirait
  tous les comptes.
- Les courbes lisent `economyDays`, des agrégats tenus à l'écriture : aucun
  parcours des joueurs.
- Une retouche de prix marque la série ; un seul recalcul part, quelques
  secondes après la dernière retouche (`series/services/statsQueue.js`).

Mesuré le 23 décembre 2026, sur le poste de développement, avec 20 001
joueurs, 50 000 cartes, 200 000 lignes de collection et 100 000 opérations ;
200 requêtes par écran, 20 à la fois, **aucun échec** :

| Écran | 95 % des réponses sous |
|---|---|
| fiche d'un joueur · opérations d'un joueur | 65 ms · 19 ms |
| joueurs, page 1 · page 700 | 192 ms · 293 ms |
| joueurs, recherche | 403 ms |
| séries · cartes d'une série | 60 ms · 57 ms |
| tableau de bord | 245 ms |
| journal de Kibôtos, page 1 · page 1 500 | 325 ms · 567 ms |

**Limite connue** : une page lointaine relit ce qui la précède (`skip`). À
partir de centaines de milliers de lignes, le journal demandera une
pagination par curseur.
