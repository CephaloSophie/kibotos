# Kibôtos en ligne — https://kibotos.cephalosophie.com

Mis en ligne le 18 décembre 2026 (2.0.4), mis à jour le 19 décembre (2.0.5, puis 2.0.6),
sur le serveur de Cephalo Sophie. **Ce serveur héberge d'autres applications** (kydos, mantis, board…) :
Kibôtos s'y ajoute sans rien toucher d'autre. Toute intervention garde cette
règle.

## Le serveur

| | |
|---|---|
| Machine | VPS AlmaLinux 9, **217.160.186.250** (pas `.25`), accès `ssh root@217.160.186.250` |
| Dossier | `/opt/kibotos` — le code, son `.env`, `backups/`, `logs/` |
| Processus | PM2, **`kibotos`** seulement (`deploy/ecosystem.config.cjs`), Node 24 de nvm ; le `node` par défaut (22) est celui des autres |
| Port | `127.0.0.1:4300` — jamais ouvert dehors ; 4000 est pris par une autre application |
| Web | Nginx, `/etc/nginx/conf.d/kibotos.cephalosophie.com.conf` (copie de `deploy/nginx/`) |
| Certificat | Let's Encrypt par webroot (`/var/www/certbot`), renouvelé par certbot, Nginx rechargé par `renewal-hooks/deploy/reload-nginx.sh` |
| Base | le MongoDB 7 du serveur (`127.0.0.1:27017`), base **`kibotos`**, utilisateur **`kibotos`** limité à `readWrite` sur elle |
| Secrets | `/opt/kibotos/.env` (600) : `MONGO_URL` avec le mot de passe, `KIBOTOS_MEDIA_SECRET` ; nulle part ailleurs |

Le `.env` du serveur :

```
KIBOTOS_ENV=prod
MONGO_URL=mongodb://kibotos:<mot de passe>@127.0.0.1:27017/?authSource=kibotos
KIBOTOS_MEDIA_SECRET=<64 caractères hexadécimaux>
```

Port, base et cookie sécurisé sont dans `config/environments/prod.env`, versionné
(`docs/environnements.md`). **`KIBOTOS_ENV=prod` est exigé depuis la 2.6.0** : le
script s'arrête avant de rien copier si la ligne manque. À ajouter une fois, avant
la première mise en ligne de la 2.6.0 ; les anciennes lignes (`PORT`, `MONGO_DB`…)
peuvent rester, elles disent la même chose.

## Mettre à jour

**Ce qui part en ligne, c'est `main` tel qu'il est sur GitHub** — depuis la
2.0.6, jamais le contenu de ce dossier.

```bash
npm run version:set -- 2.6.1   # si la version change : partout d'un coup
npm run check && npm run e2e   # tests, compilations, règles, puis les parcours
git push origin main           # ce qui n'est pas sur GitHub ne part pas
npm run deploy -- --avec-backoffice   # construit, copie, installe, relance, contrôle
JAVA_HOME=/opt/android-studio/jbr npm run mobile:android   # l'APK, si le mobile a changé
```

`npm run deploy -- --essai` construit et montre ce qui serait copié, sans rien
changer sur le serveur.

Le script :

1. `git fetch`, puis **refuse de partir** si ce dossier n'est pas exactement
   `origin/main` : modifications non commitées, commits non poussés, ou retard
   sur GitHub. On sait ainsi toujours ce qui est en ligne ;
2. extrait ce commit par `git archive` dans un dossier temporaire, effacé à la
   fin, et y écrit `REVISION` (le commit) ; refuse si la version n'y est pas la
   même partout, ou si le `.env` du serveur ne dit pas `KIBOTOS_ENV=prod` ;
3. fait une **sauvegarde complète** de la base du serveur (`npm run
   backup:daily`, dans `/opt/kibotos/backups/kibotos/quotidiennes/`), puis construit le front
   dans le dossier temporaire, depuis les verrous du commit (`npm ci`) — le
   serveur n'a pas les outils de build ;
4. copie par `rsync --checksum` ce commit, plus `client/dist` ; **ne copie ni
   n'efface** `.env`, `backups/`, `logs/`, `storage/`, `public/images/s/`,
   `node_modules/` du serveur ;
5. `npm ci --omit=dev` avec Node 24 ;
6. `pm2 startOrReload deploy/ecosystem.config.cjs --only kibotos` — jamais
   `restart all`, jamais `pm2 update` ;
7. vérifie `/opt/kibotos/REVISION`, puis attend que
   `https://kibotos.cephalosophie.com/api/health` réponde avec la nouvelle
   version.

**Quel commit est en ligne** : `ssh root@217.160.186.250 cat
/opt/kibotos/REVISION`. Il n'est pas exposé par `/api/health` : un détail
interne n'a pas à être public. Le serveur n'a aucune clé GitHub : c'est ce
poste qui lit le dépôt et pousse les fichiers.

**Les migrations de données** passent au démarrage du serveur, donc à l'étape
6, après la sauvegarde complète de l'étape 3 et la sauvegarde automatique du
démarrage. Chacune ne passe qu'une fois (collection `migrations`, ou ses
données la reconnaissent).

La 2.0.5 a donné un booster de 10 cartes différentes aux séries d'avant
(`server/src/bootstrap/migrations/migrateBoosters.js`) : son passage se lit dans `logs/` (« Booster
de 10 cartes gardé ») et au journal de l'administration, signé « Système ».

## L'application Android

L'APK joint le serveur d'elle-même : son adresse est écrite dans
`mobile/app/www/kb/kb.js` par

```bash
npm run mobile:serveur -- https://kibotos.cephalosophie.com
```

Un serveur choisi dans l'application (« Changer de serveur ») garde la
priorité. Installer sur un téléphone branché : `adb install -r
mobile/app/android/app/build/outputs/apk/debug/app-debug.apk`. Le `versionCode`
suit la version (2.0.7 → 20007) : Android refuse une mise à jour qui le fait
reculer.

Sur `https://kibotos.cephalosophie.com/mobile/`, la caméra marche aussi dans le
navigateur du téléphone : la page est sécurisée.

## Le back-office

**Pas installé.** Depuis la 2.5.0, le site n'a plus d'administration sans lui :
`npm run deploy` refuse de partir tant qu'on n'a pas choisi `--avec-backoffice`
ou `--sans-backoffice`. Il ajoute au serveur partagé un processus, un site, un
sous-domaine et une base : **accord de l'architecte d'abord** (`CLAUDE.md`,
règle 7).

| | |
|---|---|
| Adresse proposée | `https://backoffice.kibotos.cephalosophie.com` |
| Processus | PM2 `kibotos-backoffice`, `127.0.0.1:4350` |
| Canal de service | `127.0.0.1:4310` (port de Kibôtos + 10), jamais relayé par Nginx |
| Base | `kibotos_backoffice`, utilisateur MongoDB à elle |

**D'une seule commande**, depuis l'ordinateur qui a l'accès SSH, sur `main` à
jour :

```bash
bash deploy/installer-backoffice.sh <identifiant du premier membre>
```

Elle prépare le serveur (`KIBOTOS_ENV`, clés, base et utilisateur MongoDB du
back-office), lance `npm run deploy -- --avec-backoffice`, demande le mot de
passe du premier membre, puis obtient le certificat et pose le site Nginx.
Chaque étape regarde ce qui est déjà fait : en cas d'arrêt, corriger et
relancer. **Une seule chose reste à la main** : l'enregistrement DNS, type A,
de `backoffice.kibotos.cephalosophie.com` vers 217.160.186.250. Sans lui, tout
le reste se fait quand même, et la commande dit de la relancer.

Répétée le 31 décembre 2026 sur un faux serveur (Ubuntu, Node 24, PM2, MongoDB
7, Nginx, une autre application), de la 2.4.0 à la 2.8.0 : collection
identique, autre application intacte, arrêts propres sans DNS, sans certificat,
port pris ou Nginx déjà en erreur. Jamais encore sur le vrai.

Ce qu'elle écrit, et qui ne doit être nulle part ailleurs :

- `/opt/kibotos/.env` : `KIBOTOS_ENV=prod` et `KIBOTOS_SERVICE_KEY`, l'ancien
  fichier copié dans `backups/` ;
- `/opt/kibotos/backoffice/server/.env` (600) : `BACKOFFICE_MONGO_URL`,
  `BACKOFFICE_MASTER_KEY` — **à garder ailleurs aussi** — et la même clé de
  service ;
- `/etc/nginx/conf.d/kibotos.cephalosophie.com_backoffice.conf`, copie de
  `deploy/nginx/backoffice.kibotos.cephalosophie.com.conf`. Ce nom compte :
  Nginx sert les adresses inconnues par le premier fichier dans l'ordre
  alphabétique, et `backoffice…` aurait pris cette place à un autre site.

Ensuite, chaque mise à jour se fait par `npm run deploy -- --avec-backoffice`.

Le retirer : `pm2 delete kibotos-backoffice && pm2 save`, ôter son fichier
Nginx et son certificat. Sa base, seulement après sauvegarde et sur accord.

## Les données

La base du serveur a été **copiée une fois** depuis la base locale le
18 décembre 2026 (`mongodump` sans les sessions, `mongorestore` vers
`kibotos`) : 12 collections, mêmes nombres de documents des deux côtés.

**Depuis, les deux bases vivent séparément.** Ce qui est saisi sur le
téléphone va au serveur ; ce qui est saisi sur l'ordinateur reste en local.
Recopier la base locale sur le serveur **écraserait** ce qui a été saisi en
ligne : ne jamais le refaire sans sauvegarde du serveur et sans l'accord de
l'architecte dans le message courant.

Sauvegardes du serveur :

- **chaque jour, toute la base**, dans `/opt/kibotos/backups/kibotos/quotidiennes/`,
  gardée 30 jours (`KIBOTOS_BACKUP_DAYS`, `config/environments/prod.env`) : le
  serveur s'en charge, sans cron ;
- à chaque démarrage, une par compte, dans `/opt/kibotos/backups/kibotos/` ;
- à chaque mise en ligne, une complète, dans la même rotation de 30 jours ;
- à la main : `ssh root@217.160.186.250 'cd /opt/kibotos && PATH=/root/.nvm/versions/node/v24.21.0/bin:$PATH npm run backup:full'`.

Toutes sont sur le disque du serveur : une panne du disque les emporterait
avec la base. En copier une ailleurs, chaque semaine par exemple, reste à
décider. Les copies complètes d'avant la 2.8.0 (`backups/raw/`) ne
s'effacent pas seules : passés 30 jours, à l'architecte de les effacer, car
`/supprimer-mon-compte` promet qu'un compte supprimé n'y reste pas davantage.

## Pièges rencontrés

- **`rsync --delete` a effacé le `.env` au premier envoi.** Les règles lues
  dans `.gitignore` ne protègent de l'effacement que si le serveur a déjà son
  propre `.gitignore`. D'où les protections explicites (`--filter=P`) et
  `--delete-after` dans `scripts/deploy.mjs`.
- **Sans `.env`, le lanceur a tenté `docker compose up -d`** (il retombait sur
  la base locale du port 27019). L'essai a échoué faute de `docker-compose`, et
  rien n'a été créé. Désormais, `KIBOTOS_SANS_DOCKER=1`
  (`config/environments/prod.env`) interdit Docker, et le lanceur ne le démarre
  jamais pour une autre adresse que la base locale.
- **PM2 ne reconnaît une configuration qu'à son nom** : `*.config.cjs`.
- **Sur ce serveur, l'authentification de MongoDB n'est pas activée**
  (`#security:` dans `/etc/mongod.conf`) : le mot de passe de `kibotos` ne
  protège rien tant qu'elle ne l'est pas. MongoDB n'écoute qu'en local, ce qui
  limite le risque. L'activer concerne toutes les applications du serveur :
  ce n'est pas à Kibôtos d'en décider. Le jour où elle le sera, donner à
  `kibotos` le droit de poser les règles de sa propre base (`docs/donnees.md`,
  « Ce que MongoDB vérifie ») :
  `db.getSiblingDB("kibotos").grantRolesToUser("kibotos", [{ role: "dbAdmin", db: "kibotos" }])`.
- `admin.kantoaplo.com` répondait déjà 502 avant l'arrivée de Kibôtos (les
  applications « epoptes », ports 3000 à 3050, ne tournent pas).

## Revenir en arrière

**Une version** : ce qui est en ligne suit `main`. On revient donc par git —
`git revert <commit>`, `git push origin main`, `npm run deploy` (avec son
option) —, jamais en
copiant un vieux dossier à la main. Une migration de données déjà passée ne se
défait pas ainsi : la sauvegarde complète prise par le déploiement
(`/opt/kibotos/backups/kibotos/quotidiennes/`) est là pour ça :
`npm run restore:full -- <fichier> --vers <base neuve>`.

**Kibôtos entier** — tout ce qui a été ajouté au serveur, et rien d'autre :

```bash
pm2 delete kibotos && pm2 save          # le processus
rm /etc/nginx/conf.d/kibotos.cephalosophie.com.conf && nginx -t && systemctl reload nginx
certbot delete --cert-name kibotos.cephalosophie.com
# La base `kibotos` et l'utilisateur `kibotos` : seulement après sauvegarde,
# et sur accord explicite — ce sont des données de collection.
```

Sauvegardes prises avant l'installation : `/root/nginx-avant-kibotos-20261218-222219.tgz`
(tout `/etc/nginx`) et `/root/.pm2/dump.pm2.avant-kibotos-*` (la liste PM2).
