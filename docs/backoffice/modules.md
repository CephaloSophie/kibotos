# Les modules

Routes du serveur sous `/api`. Toutes exigent une session, sauf
`GET /health`, `POST /auth/login` et `GET /auth/me` (401 sans session).

| Module | Rôle | Reçoit |
|---|---|---|
| `kibotos` | client HTTP du canal de service, visuels du catalogue | — |
| `audit` | journal du back-office, lecture de celui de Kibôtos | `kibotos` |
| `staff` | comptes de l'équipe, rôles, permissions | `audit` |
| `auth` | connexion, session, droits | `staff`, `audit` |
| `publication` | assembler, numéroter, envoyer, renvoyer | `kibotos`, `audit` |
| `accounts` | compte gratuit et VIP | `publication`, `audit`, `kibotos` |
| `rewards` | diamants de connexion | `publication`, `audit` |
| `binders` | modèles de classeurs | `publication`, `audit` |
| `shop` | offres et plans | `binders`, `publication`, `audit` |
| `ads` | AdMob | `publication`, `audit` |
| `payments` | comptes Google Play et App Store | `audit` |
| `catalog` | séries, cartes, catégories, validations | `kibotos`, `staff` |
| `players` | joueurs, portefeuilles, dons | `kibotos` |
| `dashboard` | chiffres d'ensemble | `kibotos` |

## Routes

| Méthode | Chemin | Permission | Effet |
|---|---|---|---|
| GET | `/health` | — | 200, ou 503 si la base ne répond pas |
| POST | `/auth/login` · `/auth/logout` · `/auth/password` | — · session · session | connexion, déconnexion, son mot de passe |
| GET | `/auth/me` | session | le compte et ses permissions |
| GET | `/dashboard` | session | chiffres et courbes |
| GET | `/audit` · `/audit/kibotos` | session | les deux journaux ; sans `audit.readAll`, ses propres actions |
| GET, POST | `/staff` | `staff.manage` | liste, création |
| PATCH, POST | `/staff/:id` · `/staff/:id/password` | `staff.manage` | rôle, état ; mot de passe |
| GET, PUT | `/accounts` · `/rewards` · `/ads` | `economy.manage` | lire ; enregistrer `{ version, value }` et publier |
| GET, POST, PUT | `/binders` · `/binders/:id` | `economy.manage` | modèles de classeurs |
| GET, POST, PUT | `/offers` · `/offers/:id` | `economy.manage` | offres |
| POST | `/offers/:id/status` · `/offers/:id/duplicate` | `economy.manage` | vendre, suspendre, archiver ; dupliquer |
| GET, POST | `/publication` · `/publication/send` | `economy.manage` | état et historique ; renvoyer |
| GET, PUT, POST | `/payments` · `/payments/:provider` · `/payments/:provider/check` | `payments.manage` | comptes de stores ; tester la clé |
| GET, POST, PATCH | `/players` · `/players/:id` | `player.manage` | chercher, créer, désactiver, limite de classeurs |
| POST | `/players/:id/password` · `/players/:id/grants` | `player.manage` | mot de passe ; don (motif exigé) |
| GET | `/players/:id/operations` | `player.manage` | le grand livre d'un joueur |
| GET | `/kibotos/images/*` | session | visuels du catalogue |

**Catalogue** (`catalog.edit`), relayé à Kibôtos sous `/catalog` :
`/series`, `/series/import`, `/series/:id`, `/series/:id/cards`,
`/series/cards/:cardId`, `/series/:id/{prices,publish,withdraw,history,goals}`,
`/categories`, `/categories/:id`, `/reviews`, `/reviews/:id/{approve,reject}`.
Trois routes passent par le back-office, qui seul connaît l'équipe :
`/reviewers`, `/{series,categories}/:id/submit` et `/reviews/:id/reassign`.

## Conventions

- Une liste répond `{ data, meta }`, `meta` = `{ page, limit, total, pages, hasPrev, hasNext }`.
- Une erreur répond `{ error, details?, code? }`, en français. Codes :
  `version-depassee`, `revision-depassee`.
- **Toute modification porte la version lue** : réglages, offres, modèles,
  comptes de stores. Si quelqu'un a enregistré entre-temps, 409.
- Un mot de passe oublié se remplace dans **Équipe** ; en dernier recours,
  par `npm run backoffice:admin -- --username <id> --reset-password`.

## Le circuit d'une série

Brouillon → envoi à **une personne précise**, de rang supérieur → publiée,
ou refusée avec un commentaire. Personne ne valide son propre envoi. Une
catégorie se valide par un super administrateur. Chaque réponse porte
`rights`, calculé par Kibôtos : un bouton absent est un bouton qui serait
refusé. Détail des règles : [regles-metier.md](../regles-metier.md).

## Les objectifs d'une série

Onglet « Objectifs » de la fiche : le set principal, le master set et le master
ultra set. Pour chacun, **quelles cartes** (des positions, « 1-103, 141 », ou
« * »), **quels tirages** (un seul exemplaire suffit, ceux qu'on choisit, ou
tous) et une phrase facultative. L'écran compte pendant qu'on règle ; Kibôtos
refait le compte, et refuse un objectif qui ne désigne aucune carte.

- « Proposer les objectifs habituels » part du total imprimé et des tirages des
  cartes. Il n'existe pas de définition officielle : **à relire avant
  d'enregistrer**.
- Enregistrer passe par `PATCH /series/:id { goals }` : mêmes droits que le
  reste de la fiche, journalisé.
- Les règles pures sont dans `services/card-positions.ts` et
  `services/goal-draft.ts` du module `catalog` de l'interface, testées par
  `front/test/catalog/goals.test.ts` sur la même série que
  `server/test/goals.test.js`.

## L'interface

- **`navigation.catalog.json`** décrit tout le menu : rubriques, pages,
  onglets, créations, raccourcis, mots de recherche, permission. Une page qui
  n'y est pas ne se trouve ni dans le menu, ni dans la recherche.
- **`ActionService`** porte chaque appel : message de réussite, erreur en
  français, `running` pour ne pas afficher « vide » pendant un chargement.
- **`SettingEditor`** et la barre d'enregistrement servent les écrans de
  réglages : version, annulation, conflit.
