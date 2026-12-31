#!/usr/bin/env bash
# Première mise en ligne de Kibôtos AVEC son back-office, d'une seule commande.
#
#   bash deploy/installer-backoffice.sh <identifiant du premier membre de l'équipe>
#
# À lancer depuis l'ordinateur qui a l'accès SSH au serveur, sur main à jour. Chaque
# étape regarde d'abord ce qui est déjà fait : en cas d'arrêt, corriger puis relancer.
#
#   1. prépare le serveur : KIBOTOS_ENV, clés, base et utilisateur MongoDB du back-office
#   2. « npm run deploy -- --avec-backoffice » : sauvegarde, copie, migrations, relance
#   3. crée le premier membre de l'équipe (mot de passe saisi masqué)
#   4. ouvre https://backoffice.kibotos.cephalosophie.com : certificat et site Nginx
#
# Ne touche qu'à ce qui est à Kibôtos (CLAUDE.md, règle 7) et vérifie, à la fin, que
# les autres applications du serveur n'ont pas redémarré. N'envoie JAMAIS la base
# locale : celle du serveur reste en place, sauvegardée puis migrée.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

HOTE=${KIBOTOS_DEPLOY_HOTE:-root@217.160.186.250}
DOSSIER=${KIBOTOS_DEPLOY_DOSSIER:-/opt/kibotos}
DOMAINE=${KIBOTOS_BACKOFFICE_DOMAINE:-backoffice.kibotos.cephalosophie.com}
NODE_BIN=/root/.nvm/versions/node/v24.21.0/bin
MEMBRE=${1:-}

etape() { printf '\n\033[36m›\033[0m %s\n' "$1"; }
ok() { printf '\033[32m✔\033[0m %s\n' "$1"; }
stop() { printf '\033[31m✖\033[0m %s\n' "$1" >&2; exit 1; }

# Exécute sur le serveur le script lu sur l'entrée standard.
serveur() { ssh -o BatchMode=yes "$HOTE" "export PATH=$NODE_BIN:\$PATH DOSSIER='$DOSSIER' DOMAINE='$DOMAINE'; $1 bash -s"; }
# Les autres applications : nom, processus et nombre de relances.
autres() {
  serveur '' <<'DISTANT'
pm2 jlist 2>/dev/null | node -e '
  const apps = JSON.parse(require("fs").readFileSync(0, "utf8").replace(/^[^[]*/, ""));
  for (const a of apps.filter((x) => !/^kibotos(-backoffice)?$/.test(x.name)).sort((x, y) => x.pm_id - y.pm_id))
    console.log(a.pm_id, a.name, a.pid, a.pm2_env.restart_time);'
DISTANT
}

[[ $MEMBRE =~ ^[a-z0-9._-]{3,}$ ]] || stop "Donnez l'identifiant du premier membre : bash deploy/installer-backoffice.sh ameur"
serveur '' <<<'test -f "$DOSSIER/.env" && command -v pm2 >/dev/null' || stop "$HOTE ne répond pas en SSH, ou $DOSSIER/.env ou PM2 y manque."
AVANT=$(autres)

etape 'Préparation du serveur'
serveur '' <<'DISTANT'
set -euo pipefail
cd "$DOSSIER"
umask 077

if ! pm2 jlist 2>/dev/null | grep -q '"name":"kibotos-backoffice"'; then
  for port in 4310 4350; do
    # 4310 est à Kibôtos dès que sa clé de service est posée.
    [ "$port" = 4310 ] && grep -q '^KIBOTOS_SERVICE_KEY=.' .env && continue
    if ss -ltn | awk '{print $4}' | grep -q ":$port\$"; then echo "Le port $port est déjà pris par une autre application." >&2; exit 1; fi
  done
fi

if ! grep -q '^KIBOTOS_ENV=prod$' .env || ! grep -q '^KIBOTOS_SERVICE_KEY=.' .env; then
  mkdir -p backups && cp -p .env "backups/env-avant-backoffice-$(date +%Y%m%d-%H%M%S)"
fi
ajouter() { [ -z "$(tail -c1 "$1")" ] || echo >> "$1"; echo "$2" >> "$1"; }
grep -q '^KIBOTOS_ENV=prod$' .env || { ! grep -q '^KIBOTOS_ENV=' .env || { echo 'KIBOTOS_ENV ne vaut pas prod dans .env' >&2; exit 1; }; ajouter .env 'KIBOTOS_ENV=prod'; echo '  KIBOTOS_ENV=prod ajouté'; }
grep -q '^KIBOTOS_SERVICE_KEY=.' .env || { ajouter .env "KIBOTOS_SERVICE_KEY=$(openssl rand -hex 32)"; echo '  clé de service créée'; }
chmod 600 .env

mkdir -p backoffice/server
if [ ! -s backoffice/server/.env ]; then
  MDP=$(openssl rand -hex 24)
  # Le mot de passe passe par l'environnement : il n'apparaît pas dans la liste des processus.
  MDP=$MDP node --input-type=module -e '
    const { createRequire } = await import("node:module");
    const { MongoClient } = createRequire(process.env.DOSSIER + "/package.json")("mongodb");
    const client = await MongoClient.connect("mongodb://127.0.0.1:27017", { serverSelectionTimeoutMS: 5000 });
    const db = client.db("kibotos_backoffice");
    const { users } = await db.command({ usersInfo: "kibotos_backoffice" });
    const roles = [{ role: "readWrite", db: "kibotos_backoffice" }];
    await db.command({ [users.length ? "updateUser" : "createUser"]: "kibotos_backoffice", pwd: process.env.MDP, roles });
    await client.close();'
  {
    echo 'KIBOTOS_ENV=prod'
    echo "BACKOFFICE_MONGO_URL=mongodb://kibotos_backoffice:$MDP@127.0.0.1:27017/?authSource=kibotos_backoffice"
    echo "BACKOFFICE_MASTER_KEY=$(openssl rand -base64 32)"
    grep '^KIBOTOS_SERVICE_KEY=' .env
  } > backoffice/server/.env.neuf
  mv backoffice/server/.env.neuf backoffice/server/.env
  echo '  base, utilisateur et clés du back-office créés'
fi
[ "$(grep '^KIBOTOS_SERVICE_KEY=' .env)" = "$(grep '^KIBOTOS_SERVICE_KEY=' backoffice/server/.env)" ] || { echo 'KIBOTOS_SERVICE_KEY diffère entre les deux .env' >&2; exit 1; }
DISTANT
ok 'Serveur prêt'

# Sans clavier : ses connexions SSH avaleraient le mot de passe demandé juste après.
npm run --silent deploy -- --avec-backoffice </dev/null

etape 'Premier membre du back-office'
MEMBRES=$(serveur '' <<'DISTANT'
cd "$DOSSIER/backoffice/server"
node --input-type=module --env-file=.env -e '
  const { createRequire } = await import("node:module");
  const { MongoClient } = createRequire(process.cwd() + "/package.json")("mongodb");
  const client = await MongoClient.connect(process.env.BACKOFFICE_MONGO_URL);
  console.log(await client.db("kibotos_backoffice").collection("staff").countDocuments({}));
  await client.close();'
DISTANT
)
if [ "$MEMBRES" = 0 ]; then
  while :; do
    read -rsp "Mot de passe de $MEMBRE (12 caractères au moins) : " MDP || stop 'Aucun mot de passe saisi.'; echo
    read -rsp 'Le même, encore une fois : ' MDP2 || stop 'Aucun mot de passe saisi.'; echo
    [ "$MDP" = "$MDP2" ] && [ "${#MDP}" -ge 12 ] && break
    echo 'Trop court, ou différents : recommencez.'
  done
  # Par l'entrée standard : ni dans l'historique, ni dans la liste des processus.
  printf '%s\n' "$MDP" | ssh -o BatchMode=yes "$HOTE" "export PATH=$NODE_BIN:\$PATH KIBOTOS_ENV=prod; cd $DOSSIER/backoffice/server; IFS= read -r BACKOFFICE_ADMIN_PASSWORD; export BACKOFFICE_ADMIN_PASSWORD; node dist/cli/setupAdmin.js --username $MEMBRE" \
    || stop "Le compte n'a pas été créé : corrigez, puis relancez cette commande."
else
  ok "$MEMBRES membre(s) déjà là : rien à créer"
fi

etape "Adresse : https://$DOMAINE"
serveur '' <<'DISTANT'
set -euo pipefail
# Nginx sert les adresses inconnues par le premier fichier dans l'ordre alphabétique :
# « backoffice… » passerait devant les autres sites, « kibotos… » reste à sa place.
SITE=/etc/nginx/conf.d/kibotos.cephalosophie.com_backoffice.conf
PRECEDENT=/root/kibotos-backoffice.conf.precedent
SOURCE=$DOSSIER/deploy/nginx/$DOMAINE.conf
CERTIFICAT=/etc/letsencrypt/live/$DOMAINE/fullchain.pem
nginx -t 2>/dev/null || { echo 'La configuration de Nginx est déjà en erreur, avant Kibôtos : rien n’a été touché.' >&2; exit 1; }

defaut() { echo | openssl s_client -connect 127.0.0.1:443 2>/dev/null | openssl x509 -noout -fingerprint 2>/dev/null || true; }
DEFAUT=$(defaut)
rm -f "$PRECEDENT"

poser() {
  [ ! -f "$SITE" ] || cp -p "$SITE" "$PRECEDENT"
  cat > "$SITE"
  if nginx -t 2>/tmp/kibotos-nginx.txt; then systemctl reload nginx; return; fi
  cat /tmp/kibotos-nginx.txt >&2
  if [ -f "$PRECEDENT" ]; then mv "$PRECEDENT" "$SITE"; else rm -f "$SITE"; fi
  echo 'Site refusé par Nginx : retiré, les autres sites n’ont pas été rechargés.' >&2; exit 1
}

if [ ! -s "$CERTIFICAT" ]; then
  ICI=$(getent ahostsv4 kibotos.cephalosophie.com | awk 'NR==1{print $1}')
  LA=$(getent ahostsv4 "$DOMAINE" | awk 'NR==1{print $1}' || true)
  if [ -z "$LA" ] || [ "$LA" != "$ICI" ]; then
    echo "Il manque l'enregistrement DNS : $DOMAINE, type A, vers ${ICI:-l’adresse du serveur} (trouvé : ${LA:-rien})." >&2
    echo 'Kibôtos est en ligne et le back-office tourne. Créez cet enregistrement, attendez quelques minutes, puis relancez cette commande.' >&2
    exit 3
  fi
  mkdir -p /var/www/certbot
  # Le site complet exige le certificat, et le certificat exige un site : d'abord le port 80 seul.
  poser <<CONF
server {
    listen 80;
    server_name $DOMAINE;
    location ^~ /.well-known/acme-challenge/ { root /var/www/certbot; default_type "text/plain"; }
    location / { return 404; }
}
CONF
  certbot certonly --webroot -w /var/www/certbot -d "$DOMAINE" --non-interactive
fi
cmp -s "$SOURCE" "$SITE" || poser < "$SOURCE"
sleep 2 # Nginx recharge en arrière-plan
if [ "$DEFAUT" != "$(defaut)" ]; then
  rm -f "$SITE"; systemctl reload nginx
  echo 'Le back-office devenait le site par défaut du serveur, à la place d’un autre : site retiré.' >&2; exit 1
fi
for _ in $(seq 1 15); do
  CODE=$(curl -s -o /dev/null -w '%{http_code}' "https://$DOMAINE/" || true)
  [ "$CODE" = 200 ] && exit 0
  sleep 2
done
echo "https://$DOMAINE répond $CODE : pm2 logs kibotos-backoffice --lines 50" >&2; exit 1
DISTANT
ok "Back-office ouvert : https://$DOMAINE"

serveur '' <<<'pm2 save >/dev/null'
if [ "$AVANT" = "$(autres)" ]; then ok 'Les autres applications du serveur n’ont pas bougé'; else
  printf '\033[33m!\033[0m Une autre application a changé pendant l’installation. Avant :\n%s\nAprès :\n%s\n' "$AVANT" "$(autres)"
fi
printf '\nGardez BACKOFFICE_MASTER_KEY ailleurs aussi : perdue, les clés des stores sont illisibles.\n  ssh %s grep MASTER_KEY %s/backoffice/server/.env\n' "$HOTE" "$DOSSIER"
