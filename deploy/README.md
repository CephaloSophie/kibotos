# Kibôtos en ligne — https://kibotos.cephalosophie.com

Mis en ligne le 18 décembre 2026 (2.0.4), mis à jour le 19 décembre (2.0.5),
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
NODE_ENV=production
PORT=4300
HOST=127.0.0.1
MONGO_URL=mongodb://kibotos:<mot de passe>@127.0.0.1:27017/?authSource=kibotos
MONGO_DB=kibotos
KIBOTOS_COOKIE_SECURE=1
KIBOTOS_MEDIA_SECRET=<64 caractères hexadécimaux>
```

## Mettre à jour

```bash
npm run version:set -- 2.0.5   # si la version change : partout d'un coup
npm test
npm run deploy                 # construit, copie, installe, relance, contrôle
JAVA_HOME=/opt/android-studio/jbr npm run mobile:android   # l'APK, si le mobile a changé
```

`npm run deploy -- --essai` montre ce qui serait copié, sans rien changer.

Le script :

1. refuse de partir si la version n'est pas la même partout ;
2. fait une **sauvegarde complète** de la base du serveur (`npm run
   backup:full`, dans `/opt/kibotos/backups/raw/`), puis construit le front
   ici (le serveur n'a pas les outils de build) ;
3. copie par `rsync` ce que git suit, plus `client/dist` ; **ne copie ni
   n'efface** `.env`, `backups/`, `logs/`, `storage/`, `public/images/s/`,
   `node_modules/` du serveur ;
4. `npm ci --omit=dev` avec Node 24 ;
5. `pm2 startOrReload deploy/ecosystem.config.cjs --only kibotos` — jamais
   `restart all`, jamais `pm2 update` ;
6. attend que `https://kibotos.cephalosophie.com/api/health` réponde avec la
   nouvelle version.

**Les migrations de données** passent au démarrage du serveur, donc à l'étape
5, après la sauvegarde complète de l'étape 2 et la sauvegarde automatique du
démarrage. Chacune ne passe qu'une fois (collection `migrations`, ou ses
données la reconnaissent).

La 2.0.5 a donné un booster de 10 cartes différentes aux séries d'avant
(`server/src/migrate-boosters.js`) : son passage se lit dans `logs/` (« Booster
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
suit la version (2.0.5 → 20005) : Android refuse une mise à jour qui le fait
reculer.

Sur `https://kibotos.cephalosophie.com/mobile/`, la caméra marche aussi dans le
navigateur du téléphone : la page est sécurisée.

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

- à chaque démarrage, une par compte, dans `/opt/kibotos/backups/` ;
- à la main : `ssh root@217.160.186.250 'cd /opt/kibotos && PATH=/root/.nvm/versions/node/v24.21.0/bin:$PATH npm run backup:full'`.

Aucune sauvegarde n'est planifiée (cron) : à décider.

## Pièges rencontrés

- **`rsync --delete` a effacé le `.env` au premier envoi.** Les règles lues
  dans `.gitignore` ne protègent de l'effacement que si le serveur a déjà son
  propre `.gitignore`. D'où les protections explicites (`--filter=P`) et
  `--delete-after` dans `scripts/deploy.mjs`.
- **Sans `.env`, le lanceur a tenté `docker compose up -d`** (il retombait sur
  la base locale du port 27019). L'essai a échoué faute de `docker-compose`, et
  rien n'a été créé. Désormais, `KIBOTOS_SANS_DOCKER=1`
  (`deploy/ecosystem.config.cjs`) interdit Docker, et le lanceur ne le démarre
  jamais pour une autre adresse que la base locale.
- **PM2 ne reconnaît une configuration qu'à son nom** : `*.config.cjs`.
- **Sur ce serveur, l'authentification de MongoDB n'est pas activée**
  (`#security:` dans `/etc/mongod.conf`) : le mot de passe de `kibotos` ne
  protège rien tant qu'elle ne l'est pas. MongoDB n'écoute qu'en local, ce qui
  limite le risque. L'activer concerne toutes les applications du serveur :
  ce n'est pas à Kibôtos d'en décider.
- `admin.kantoaplo.com` répondait déjà 502 avant l'arrivée de Kibôtos (les
  applications « epoptes », ports 3000 à 3050, ne tournent pas).

## Revenir en arrière

Tout ce qui a été ajouté au serveur, et rien d'autre :

```bash
pm2 delete kibotos && pm2 save          # le processus
rm /etc/nginx/conf.d/kibotos.cephalosophie.com.conf && nginx -t && systemctl reload nginx
certbot delete --cert-name kibotos.cephalosophie.com
# La base `kibotos` et l'utilisateur `kibotos` : seulement après sauvegarde,
# et sur accord explicite — ce sont des données de collection.
```

Sauvegardes prises avant l'installation : `/root/nginx-avant-kibotos-20261218-222219.tgz`
(tout `/etc/nginx`) et `/root/.pm2/dump.pm2.avant-kibotos-*` (la liste PM2).
