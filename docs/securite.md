# Sécurité

Comptes, sessions, rôles, en-têtes et cloisonnement des données. Tout est
écrit sans dépendance, dans `server/src/modules/auth/` (qui, avec quels droits)
et `server/src/core/http/` (en-têtes, CORS, limiteur, taille des corps).
Les sujets juridiques (RGPD, mentions, droits des visuels) sont dans
[juridique.md](juridique.md).

## Mots de passe — `auth/domain/passwords.js`

- **scrypt** de Node : N = 2¹⁵ (32 Mo, environ 100 ms), r = 8, p = 1, clé de
  64 octets, sel aléatoire.
- Stocké sous la forme `scrypt$15$8$1$<sel>$<empreinte>` : les paramètres
  voyagent avec l'empreinte. Pour les durcir, changer les constantes :
  `needsRehash()` refait l'empreinte à la connexion suivante.
- Comparaison en temps constant (`timingSafeEqual`).
- Un identifiant inconnu est vérifié contre un **leurre** (`verifyDecoy`) :
  une connexion manquée prend le même temps, que le compte existe ou non,
  et le message est le même (« Identifiant ou mot de passe incorrect »).
- Règles (`passwordProblem`) : 8 à 200 caractères, différent de
  l'identifiant.
- Changer son mot de passe **ferme toutes ses autres sessions**.

## Sessions — `auth/services/sessions.js`

| Point | Règle |
|---|---|
| Jeton | 32 octets aléatoires, en base64url, remis **une seule fois** au client |
| Stockage | seule son empreinte **SHA-256** (`sessions.tokenHash`) ; une fuite de la base ne donne aucune session |
| Durée | glissante, `KIBOTOS_SESSION_DAYS` (30 j) ; prolongée au plus toutes les 5 minutes ; MongoDB efface les sessions expirées (index TTL) |
| Web | cookie `kibotos_session`, `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` si `KIBOTOS_COOKIE_SECURE` |
| Mobile | `{ token }` dans la réponse de connexion (`client: 'mobile'` ou en-tête `X-Kibotos-Client: mobile`), envoyé ensuite en `Authorization: Bearer` ; **aucun cookie** |
| Cache | 15 s par processus ; vidé pour un compte par `forgetUser()` (rôle changé, compte désactivé, mot de passe changé) |

`authenticate` lit d'abord le jeton `Bearer`, puis le cookie, et ne refuse
rien : c'est `requireAuth` qui répond 401.

## Rôles et permissions — `auth/domain/roles.js`

**Depuis la 2.5.0, un compte de Kibôtos n'administre plus rien**, quel que
soit son rôle. Ces rôles sont ceux que le **back-office** transmet avec chaque
appel de service ; Kibôtos les revérifie ici
([backoffice/securite.md](backoffice/securite.md)).

Chaque rôle a les droits de ceux d'en dessous. Les permissions sont écrites
**une seule fois**, dans `PERMISSIONS` (rôle minimum par permission).

| Rôle | Libellé | Rang |
|---|---|---|
| `user` | Collectionneur | 0 |
| `editor` | Contributeur | 1 |
| `admin` | Administrateur | 2 |
| `superadmin` | Super administrateur | 3 |

| Permission | Rôle minimum | Ouvre |
|---|---|---|
| `admin.access` | editor | le canal de service |
| `series.draft` | editor | préparer des séries du catalogue |
| `category.propose` | editor | proposer une catégorie |
| `series.review` | admin | valider les envois qu'on lui assigne |
| `drafts.editAny` | admin | modifier le brouillon d'un autre |
| `audit.readAll` | admin | lire tout le journal |
| `series.publish` | superadmin | publier directement |
| `series.editPublished` | superadmin | modifier une série publiée |
| `card.price` | superadmin | changer le prix d'une carte publiée |
| `category.review`, `category.manage` | superadmin | catégories |
| `user.manage` | superadmin | joueurs, limite de classeurs, dons |
| `economy.publish` | superadmin | publier les réglages de l'économie |

- `can(user, permission)` exige aussi `status === 'active'`.
- `canReview(reviewer, author, type)` : catégorie → super administrateur ;
  série → administrateur au moins **et de rang strictement supérieur** à
  l'auteur. Jamais soi-même.
- Le client reçoit `user.permissions` (`permissionsOf`) pour **afficher** ou
  cacher ; le serveur **vérifie** toujours (`requirePermission`, puis les
  règles de `modules/review/domain/editRights.js`).
- Premier membre de l'équipe : `npm run backoffice:admin -- --username <id>`.

## Cloisonnement des données

- `scope` pose `req.scope = { userId, categoryId }` sur chaque requête.
  **Chaque requête sur une collection d'un collectionneur filtre par
  `userId`** : c'est la seule barrière entre deux comptes.
- Visibilité des séries : `visibleSeriesFilter()` (`series/domain/visibility.js`). Une série
  ou une carte invisible répond **404, jamais 403**.
- Visuels privés : `/media/<compte>/<série>/<fichier>`, servis au seul
  propriétaire. Pour le mobile (une balise `<img>` n'envoie pas de jeton),
  des **liens signés HMAC** valables 24 h, par dossier
  (`media/services/signedLinks.js`). Sans `KIBOTOS_MEDIA_SECRET`, le secret est tiré au
  démarrage et les liens meurent au redémarrage.
- **Limite connue** : les visuels du catalogue (`public/images/`) sont
  publics, ceux d'un brouillon compris ; il faut deviner leur adresse.
- **Aucune route publique n'administre** : `/api/admin`, `/api/v1/admin` et
  `/api/service` répondent 404. Le canal de service écoute sur `127.0.0.1`,
  un port que Nginx ne relaie pas, et exige une clé comparée en temps
  constant (`server/src/app/serviceApp.js`). Vérifié par `api.test.js`.

## Supprimer son compte — `users/services/eraseAccount.js`

`DELETE /auth/me`, avec le mot de passe et l'identifiant retapé : un téléphone
prêté reste connecté, et rien ne revient ensuite. Dans l'ordre : le compte est
marqué `deleting` et ses sessions fermées ; tout ce qui porte `userId` part ;
puis ses séries privées, leurs cartes, leurs visuels ; ses sauvegardes ; enfin
le compte. Coupé en route, `finishDeletions()` reprend dans la minute.

- **Une nouvelle collection qui porte `userId` s'ajoute à `OWNED`** :
  `delete-account.test.js` cherche l'identifiant et le nom dans toute la base,
  et échoue si l'un d'eux reste.
- **Ce qui reste** : une ligne `user.delete` au journal, sans nom ; les
  sauvegardes complètes, 30 jours au plus ([exploitation.md](exploitation.md)).
- Une sauvegarde complète rechargée ferait revenir les comptes supprimés
  depuis : la refaire suivre des `user.delete` du journal, dont `target.id`
  donne le compte.
- Un compte d'avant la 2.5.0 qui administrait garde sa signature sur les
  séries du catalogue qu'il a publiées.

## Requêtes d'un autre site (CSRF) — `csrfGuard`

Seules les **écritures par cookie** sont contrôlées (un jeton `Bearer` ne
part jamais seul d'un autre site). Une écriture est acceptée si
`Sec-Fetch-Site` vaut `same-origin` ou `none`, ou, à défaut de cet en-tête,
si `Origin` est l'hôte lui-même ou figure dans `KIBOTOS_ALLOWED_ORIGINS`.
Sinon : 403. Le cookie `SameSite=Lax` est une seconde barrière.

## CORS — `appCors`

Ouvert **seulement** aux origines de l'application native
(`KIBOTOS_APP_ORIGINS` : `http://localhost`, `https://localhost`,
`capacitor://localhost`), **sans** `Access-Control-Allow-Credentials` : le
navigateur n'y joint jamais de cookie. En-têtes admis : `Authorization`,
`Content-Type`, `X-Kibotos-Category`, `X-Kibotos-Client`. Les visuels
(`/images`, `/media`) ont le même CORS : le lecteur de cartes lit leurs
pixels.

## En-têtes — `securityHeaders`

| En-tête | Valeur |
|---|---|
| `Content-Security-Policy` | `default-src 'self'` ; `script-src 'self'` ; `style-src 'self' 'unsafe-inline'` (attributs `style` de React) ; `img-src 'self' data: blob:` ; `font-src 'self' data:` ; `connect-src 'self'` ; `object-src 'none'` ; `base-uri 'self'` ; `form-action 'self'` ; `frame-ancestors 'none'` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `same-origin` |
| `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy` | `same-origin` (les visuels : `cross-origin`, pour l'application native) |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=()` |

Sous `/mobile` seulement (`mobilePageHeaders`) : `camera=(self)`,
`script-src 'self' 'wasm-unsafe-eval'` (le moteur de lecture), `worker-src
'self'`, `media-src 'self' blob: mediastream:`.

La CSP est aussi ce qui fait respecter la **règle 4** (aucune ressource
externe) : une police ou une image d'un autre site est bloquée par le
navigateur.

## Limiteurs — `rateLimiter`

En mémoire, fenêtre glissante, avec `Retry-After`.

| Limiteur | Clé | Seuil |
|---|---|---|
| connexion | adresse + identifiant | `KIBOTOS_LOGIN_MAX` (10) par `KIBOTOS_LOGIN_WINDOW_MIN` (15 min) ; remis à zéro par une connexion réussie |
| inscription | adresse | 10 par heure |

Derrière Nginx, `req.ip` lit l'adresse dans `X-Forwarded-For` grâce à
`KIBOTOS_TRUST_PROXY` (`loopback`).

## Fichiers reçus

- Corps JSON : 2 Mo, 400 Mo pour les routes d'import ; multipart : 300 Mo,
  2 fichiers (Multer en mémoire).
- Un visuel est reconnu **à ses octets** (`sniffImage`, `media/domain/imageFormats.js`), pas à
  son nom : PNG, JPEG, WebP, GIF ou AVIF. Un SVG ou un HTML déguisé est refusé
  (`KIBOTOS_MAX_IMAGE_MB`, 8 Mo).
- Les visuels privés d'un compte tiennent dans `KIBOTOS_MAX_STORAGE_MB` (300 Mo) :
  mesuré sur le disque avant d'en écrire un seul (`storageQuota.js`), 413
  au-delà. Ils partagent le disque du serveur avec d'autres applications.
- Les chemins d'un ZIP sont réduits à leur nom de fichier : rien ne s'écrit
  hors du dossier de la série.

## Secrets

- En local : `.env` (jamais commité ; `.env.example` sert de modèle). Les profils
  versionnés de `config/environments/` ne contiennent **aucun secret**
  ([environnements.md](environnements.md)).
- En ligne : `/opt/kibotos/.env`, **nulle part ailleurs**
  ([exploitation.md](exploitation.md#en-ligne)).
- Aucun mot de passe, jeton, secret ni adresse électronique dans le dépôt,
  la documentation ou les journaux. Le journal d'audit n'enregistre jamais
  `passwordHash`.

## Ce qui n'est pas fait

- Pas de double authentification, pas de réinitialisation de mot de passe
  par courriel (aucun envoi de courriel n'existe).
- Pas de verrouillage de compte : le limiteur ralentit par adresse.
- Le limiteur et le cache des sessions sont par processus : une seconde
  instance les contournerait.
- Aucun audit de sécurité extérieur n'a été mené.
