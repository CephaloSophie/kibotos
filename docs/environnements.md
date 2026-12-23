# Les environnements

Kibôtos tourne dans cinq environnements. Chacun a **ses ports, sa base et ses
dossiers**, décrits dans un profil versionné et sans secret :
`config/environments/<nom>.env`. Les autres documents renvoient ici.

| Environnement | Pour quoi | Kibôtos | Base | Back-office | Base |
|---|---|---|---|---|---|
| `local` (par défaut) | **votre collection**, sur votre ordinateur | 4000 | `pokedex` | 4050 | `kibotos_backoffice` |
| `dev` | écrire du code, en rechargement à chaud | 4200 (Vite : 5173) | `pokedex_dev` | 4240 (`ng serve` : 4250) | `kibotos_backoffice_dev` |
| `test` | essayer à la main, sans risque, l'application compilée | 4100 | `pokedex_test` | 4150 | `kibotos_backoffice_test` |
| `recette` | la répétition générale : le code et les réglages de la production, inscription fermée | 4400 | `kibotos_recette` | 4450 | `kibotos_backoffice_recette` |
| `prod` | <https://kibotos.cephalosophie.com> | 4300 | `kibotos` | 4350 | `kibotos_backoffice` |

Le **canal de service** de chacun est au port de Kibôtos + 10.

Les tests automatiques ne sont pas un environnement : `npm test`, `npm run
check` et `npm run e2e` créent des bases jetables et les suppriment
([tests.md](tests.md)).

## Choisir

| Commande | Environnement |
|---|---|
| `npm start` · `npm run backoffice` · `npm run pm2:start` | `local` |
| `npm run dev` · `npm run backoffice:dev` | `dev` |
| `npm run pm2:test` | `test` |
| `npm run pm2:recette` | `recette` |
| `npm run deploy` | `prod` |
| `KIBOTOS_ENV=test npm start` | celui qu'on nomme |

**Où suis-je ?** `npm run env` dit l'environnement, chaque réglage et d'où il
vient ; il masque les secrets et n'ouvre rien. `KIBOTOS_ENV=recette npm run env`
regarde un autre environnement que le sien.

## D'où vient un réglage

Trois sources ; la première qui le définit l'emporte :

1. une variable **déjà définie** : le shell, PM2, un script ;
2. le **profil** de l'environnement, `config/environments/<nom>.env` ;
3. le **`.env`** de la machine, jamais versionné : adresse de MongoDB, clés.

Le profil passe avant le `.env` exprès. Un `MONGO_DB=pokedex` oublié dans un
`.env` enverrait sinon l'environnement de test écrire dans la vraie collection.

Le back-office suit la même règle, avec les mêmes profils et son propre
`backoffice/server/.env`.

| Va dans le profil | Va dans le `.env` |
|---|---|
| ports, noms de bases, dossiers, inscription ouverte ou fermée, cookie sécurisé | adresse et mot de passe de MongoDB, `KIBOTOS_SERVICE_KEY`, `KIBOTOS_MEDIA_SECRET`, `BACKOFFICE_MASTER_KEY` |

Toutes les variables : [serveur.md](serveur.md#configuration) pour Kibôtos,
[backoffice/exploitation.md](backoffice/exploitation.md) pour le back-office.

## Ce qui refuse de démarrer

Le contrôle a lieu avant toute connexion (`server/src/core/config/environment.js`,
`backoffice/server/src/core/config/loadEnv.ts`).

| Cas | Réponse |
|---|---|
| un nom d'environnement inconnu | refusé, avec la liste |
| `dev`, `test` ou `recette` sur une base qui n'en porte pas le nom | refusé : on ne touche pas de vraies données |
| `prod` sur une base de travail | refusé |
| `prod` sans `KIBOTOS_COOKIE_SECURE=1` | refusé : une session ne part pas en clair |

`local` n'a pas ce contrôle de nom : il accepte la base qu'on lui donne. C'est
donc `KIBOTOS_ENV=test` qu'il faut écrire pour un essai, pas seulement un autre
port. Vérifié par `environment.test.js`.

## Remplir une base de travail

| Commande | Copie |
|---|---|
| `npm run env:clone -- --to dev` | toute la base locale, votre collection comprise |
| `npm run env:clone -- --to test` | la même chose |
| `npm run env:clone -- --to recette` | le catalogue publié **seul** : ni compte, ni collection, ni courriel |

- La base locale est seulement **lue**. Une destination déjà remplie est
  refusée, sauf avec `--replace` ; `local` et `prod` ne sont jamais des
  destinations.
- Les sessions ne sont pas copiées, ni les visuels des séries privées.

## Créer un environnement

1. `config/environments/<nom>.env`, avec des ports et des bases à lui.
2. Son nom dans `ENVIRONMENTS`, et la forme de sa base dans `WORK_DATABASES`
   (`environment.js`) ; la même chose dans `loadEnv.ts`.
3. S'il tourne sous PM2 : une ligne dans `ecosystem.config.cjs`.
4. `npm test -- server/test/environment.test.js`.

## Ce qui n'existe pas encore

La **recette** est prête mais n'est installée nulle part : elle se lance sur ce
poste. L'ouvrir sur le serveur partagé demanderait un sous-domaine, un site
Nginx et deux bases de plus, donc l'accord de l'architecte (`CLAUDE.md`,
règle 7).
