# L'administration

Depuis la 2.5.0, Kibôtos **n'a plus d'administration dans son application web**.
`/admin`, `client/src/admin/` et `/api/admin` n'existent plus : l'équipe
travaille dans le **back-office**, une application à part, avec sa base.

Sa documentation est regroupée dans **[backoffice/](backoffice/README.md)**.

| Avant | Maintenant |
|---|---|
| `client/src/admin/` | `backoffice/front/` |
| `server/src/routes/admin/`, sous `/api/admin` | `server/src/modules/backoffice/`, sur le canal de service ([backoffice/architecture.md](backoffice/architecture.md)) |
| rôles portés par un compte de collectionneur | comptes de l'équipe, dans `kibotos_backoffice` |
| « Classeurs par compte » | « Compte gratuit et VIP » |
| `npm run setup:admin` | `npm run backoffice:admin` |
