# Les données

## Base du back-office — `kibotos_backoffice`

| Collection | Contenu | Index |
|---|---|---|
| `staff` | un membre : identifiant, nom, rôle, état, empreinte du mot de passe | `username` unique, `email` unique s'il existe, `status + role` |
| `staffSessions` | empreinte SHA-256 du jeton, expiration | `tokenHash` unique, `staffId`, TTL sur `expiresAt` |
| `auditLogs` | qui, quoi, quand, avant → après | `at + _id`, `actor._id + at`, `target + at` |
| `settings` | un document par réglage : comptes, récompenses, AdMob ; `version`, `value` | `_id` |
| `binderModels` | modèle de classeur : `name`, `capacity` (`null` = sans limite), `priceDiamonds` (`null` = seulement dans une offre), `status`, `version` | `status + order` |
| `offers` | offre : `contents[]`, `currency`, `amount`, `audience`, `maxPerPlayer`, dates, `status`, `version` | `status + order`, un index unique par produit de store |
| `storeAccounts` | Google Play, App Store : identifiants, clé **chiffrée**, dernier test | `_id` = le store |
| `publications` | révisions envoyées à Kibôtos, avec leur contenu | `revision` unique, `status + revision` |

- Un modèle de classeur et une offre **s'archivent**, ils ne se suppriment
  pas : des joueurs les ont peut-être achetés.
- Un prix en euros est en **centimes** ; aucun montant n'est décimal.

## Ajouts dans la base de Kibôtos

`userId` est en tête de chaque index, comme partout.

| Collection | Contenu |
|---|---|
| `wallets` | un document par joueur : `diamonds`, `vipUntil`, `scanCredits`, `binders[]` (avec leur capacité), `streak`, `lastDailyDay`, `lastDailyAmount` |
| `walletOps` | le grand livre : une ligne par opération, `opId` unique par joueur |
| `scanDays` | scans d'un joueur pour un jour ; effacé après 90 jours |
| `economyDays` | totaux du jour, tous joueurs confondus |
| `settings` `_id: 'economie'` | la dernière publication reçue |

**`wallets` et `walletOps` sont des données de joueurs** : la règle 1 du
projet (ne rien supprimer sans accord) les couvre. `npm run backup` les écrit
dans `economie-<date>.ejson`.

## Une opération n'est jamais payée sans être livrée

MongoDB tourne sans transaction. Le débit et la livraison tiennent donc dans
**une seule écriture**, celle du document `wallets` :

1. `walletOps` reçoit la ligne `pending`, avec tout son effet figé ;
2. le portefeuille change en une écriture, à condition que le solde suffise
   et que cet `opId` n'y soit pas déjà ;
3. la ligne passe à `done`, et `economyDays` s'incrémente.

Un arrêt entre deux étapes se termine tout seul au redémarrage. Renvoyer le
même `opId` (réseau coupé, double toucher) rend le résultat de la première
fois, sans rien débiter de plus, même si le prix ou l'offre a changé depuis.
