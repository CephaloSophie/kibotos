# Journal des versions

Une entrée par version de Kibôtos. La version est une seule, partout : celle du
`package.json` racine (`npm run version:set`, `CLAUDE.md` section 20).

## 2.0.5 — 19 décembre 2026

### Booster par série

- L'**administration** règle, série par série, combien de cartes un lot
  d'ajout accepte avant validation : de 1 à 50, **50 sans réglage**.
- Elle choisit aussi si une **carte répétée compte** à chaque fois (tous les
  exemplaires) ou une seule (cartes différentes).
- Le propriétaire d'une **série privée** règle le sien : dans les réglages de
  la série, ou par `booster` dans le JSON d'import.
- Le **serveur fait foi** : il refuse un lot trop lourd avant toute écriture,
  série par série dans un lot mêlé. Une correction de lot n'est refusée que si
  elle l'alourdit.
- La fenêtre d'ajout du web et l'écran Ajouter des sept thèmes mobiles (clavier,
  boutons +, caméra) s'arrêtent au booster.

### Classeurs et couvertures

- Une série faite N fois, ce sont **N classeurs**. Le 1ᵉʳ exemplaire d'une
  carte garnit le premier, le 2ᵉ le second : une carte n'est jamais dans deux
  classeurs, et rien n'est à reprendre dans les données.
- **Mes séries** : l'étagère repliée montre un classeur par série, marqué ×N ;
  dépliée, un classeur par fois, chacun à sa couverture. Sur mobile, le choix
  se fait dans les Réglages.
- **24 couvertures** : seize couleurs et huit matières (or, argent, cuir,
  kraft, carbone, holographique, denim, marbre). Leur contraste est mesuré par
  un test.
- Pour **chaque classeur**, on choisit :
  - sa couleur ou sa matière ;
  - un titre libre ;
  - les informations affichées : série, code, pourcentage, cartes, ×N, valeur ;
  - la mise en page : classique, bandeau, tranche ou centrée — sur le web
    seulement, les thèmes mobiles gardant leur forme.
- Sur mobile, **ouvrir le classeur 2** montre la série au niveau 2, sous un
  bandeau qui le rappelle.

### Données

- **Migration au premier démarrage** (`server/src/migrate-boosters.js`) :
  jusqu'à la 2.0.4, tout lot s'arrêtait à 10 cartes différentes. Les séries qui
  existaient avant, dont **Règne Delta**, gardent donc ce booster de 10.
- Elle ne passe qu'une fois (collection `migrations`). Au journal de
  l'administration, elle est signée « Système ».
- Nouveaux champs : `series.booster`, `userSeries.covers`. Aucune donnée de
  collection n'est modifiée.

### Exploitation

- `npm run deploy` fait une **sauvegarde complète** de la base du serveur avant
  de copier et de relancer.
- **MongoDB local** :
  - limite de fichiers ouverts portée à 64 000 (`docker-compose.yml`) ;
  - à 1 024, il s'était arrêté deux fois pendant les tests.
- **Tests** :
  - une seule base jetable par exécution de `npm test`, vidée par chaque
    fichier ;
  - les bases laissées par une exécution interrompue sont supprimées à la
    suivante.

## 2.0.4 — 18 décembre 2026

- Kibôtos **en ligne** sur <https://kibotos.cephalosophie.com> (PM2, Nginx,
  Let's Encrypt), à côté des autres applications du serveur, sans les toucher.
- L'**APK** joint ce serveur.
- Une **version unique**, affichée dans le web, l'administration et le
  mobile, écrite partout par `npm run version:set`.
- **Lecteur de cartes** par caméra dans l'application mobile ; un
  **identifiant** par carte (`DLR-fr-007/103`).
