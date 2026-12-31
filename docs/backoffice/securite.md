# Sécurité

## Rôles

| Permission | Ouvre | Rôle minimum |
|---|---|---|
| `catalog.edit` | préparer séries et catégories | Contributeur |
| `review.decide` | valider les séries qu'on lui confie | Administrateur |
| `audit.readAll` | lire tout le journal | Administrateur |
| `category.manage` · `player.manage` · `economy.manage` · `payments.manage` · `staff.manage` | catégories, joueurs, économie, stores, équipe | Super administrateur |

Écrits une fois, dans `core/access/permissions.ts`. L'interface
cache, **le serveur refuse**, et Kibôtos revérifie. Il reste toujours un super
administrateur actif.

Un compte de l'équipe **n'est pas** un compte de joueur : autre base, autre
mot de passe, autre session. Les anciens rôles des comptes de Kibôtos
(`editor`, `admin`, `superadmin`) n'ouvrent plus rien.

## Sessions

Mots de passe par scrypt. Jeton opaque dont seule l'empreinte est en base,
cookie `HttpOnly`, `SameSite=Strict`, `Secure` si `BACKOFFICE_COOKIE_SECURE=1`,
12 heures. Dix essais manqués bloquent l'adresse. Désactiver un membre ou
changer son mot de passe ferme ses sessions.

## Secrets

| Secret | Où | Perdu, alors… |
|---|---|---|
| `KIBOTOS_SERVICE_KEY` | les deux `.env`, la même | on en écrit une neuve dans les deux |
| `BACKOFFICE_MASTER_KEY` | `backoffice/server/.env` | **les clés de stores sont illisibles** : il faut les ressaisir |

Les clés de stores sont chiffrées en AES-256-GCM, liées à leur store et à leur
champ. **Conserver la clé maître ailleurs que les sauvegardes** : ensemble,
elles s'ouvrent.

## Le reste

- Écoute sur `127.0.0.1` ; CSP `'self'`, aucune ressource externe.
- Une écriture doit venir du même site (`csrfGuard`).
- Tout ce qui entre passe par un schéma zod.
- Chaque écriture est journalisée ; une clé n'apparaît jamais au journal.

**Pas fait** : double authentification. À ajouter avant d'ouvrir le
back-office à d'autres personnes par Internet.
