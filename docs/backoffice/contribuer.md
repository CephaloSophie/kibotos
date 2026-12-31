# Faire évoluer le back-office

## Un module de plus

1. **Serveur** : `modules/<nom>/<Nom>Module.ts`, qui implémente
   `BackofficeModule` (`name`, `path`, `router`), puis `controllers/`,
   `services/`, et `repositories/` + `models/` s'il a une collection. Un
   fichier par classe.
2. L'assembler dans `Backoffice.ts` : c'est là qu'on lit ses dépendances.
3. Sa permission dans `core/access/` (`Permission.ts` **et** `permissions.ts`) ; la poser sur le
   routeur (`requirePermission`).
4. Chaque écriture appelle `audit` ; l'action s'ajoute à `AuditAction.ts`, son
   libellé à `audit-labels.ts`.
5. **Interface** : `modules/<nom>/` avec `pages/`, `services/`, `models/` ; la
   route dans `app.routes.ts` ; l'entrée dans `navigation.catalog.json`.
6. Un test par règle, dans `backoffice/server/test/`, droits refusés compris.

## Un réglage publié de plus

1. Le champ dans le schéma zod du module.
2. Le même contrôle côté Kibôtos : `validatePayload`
   (`server/src/modules/economy/domain/publicationSchema.js`). **Livrer Kibôtos d'abord** : il
   refuserait une forme qu'il ne connaît pas.
3. Un champ facultatif d'abord : la dernière publication en base ne l'a pas.

## À ne pas faire

| Non | Pourquoi |
|---|---|
| ouvrir la base de Kibôtos depuis le back-office | deux écrivains, et les règles de Kibôtos contournées |
| faire appeler le back-office par Kibôtos | un back-office arrêté bloquerait les joueurs |
| débiter et livrer en deux écritures | un arrêt entre les deux ferait payer sans livrer |
| parcourir `wallets` ou `users` pour un chiffre | l'incrémenter dans `economyDays` |
| supprimer une offre ou un modèle vendu | l'archiver |
| `import` entre modules en dehors de leurs services et types | la frontière du module |

## Vérifier

```sh
npm run check                   # tout le projet, back-office compris
npm run backoffice:test         # seulement le serveur et l'interface du back-office
```

| Fichier de test | Ce qu'il couvre |
|---|---|
| `auth.test.ts` | connexion, droits, équipe, dernier super administrateur |
| `catalog.test.ts` | circuit d'une série, import, objectifs, joueurs et dons |
| `economy.test.ts` | réglages, versions, offres, publication vers un vrai Kibôtos |
| `payments.test.ts` | clés chiffrées, jamais renvoyées, tests de clés simulés |
| `publication.test.ts` | Kibôtos arrêté : rien de deviné, reprise ; base revenue en arrière |
| `front/test/catalog/goals.test.ts` | les objectifs d'une série : positions, tirages, compte, proposition |
| `front/test/navigation/` | le catalogue du menu (chaque page existe, son icône et sa permission aussi), la recherche, les favoris, l'arbre, les touches |
| `front/test/shared/errors.test.ts` | ce qu'on montre d'une erreur du serveur |

Les tests du serveur lancent un vrai Kibôtos sur des bases jetables.
`npm run e2e` ouvre chaque page du menu dans un vrai Chrome ; ce que fait
chaque bouton n'est pas couvert.
