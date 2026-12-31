# L'administration

Une **application à part**, servie sur `/admin`, pour préparer, valider et
publier le catalogue, gérer les catégories et les comptes, et lire le
journal. Même connexion que l'application web, mais ses propres écrans, sa
propre navigation, son propre routeur.

- Page : `client/admin.html` → `client/src/admin/main.jsx`.
- Serveur : `server/src/routes/admin/`, monté sous `/api/admin`.
- **Jamais ouverte au mobile** : ni écran, ni lien, et l'API répond 404 à
  une session mobile (décision de l'architecte du 18 décembre 2026).
- Les règles du circuit de validation : [regles-metier.md](regles-metier.md#circuit-de-validation--18).
  Les rôles et permissions : [securite.md](securite.md#rôles-et-permissions--authrolesjs).
  Les routes : [api.md](api.md#administration--routesadmin).

## Qui y entre

| Rôle | Ce qu'il y fait |
|---|---|
| Collectionneur (`user`) | n'y entre pas : écran « Accès réservé » |
| Contributeur (`editor`) | prépare des séries (saisie ou JSON), propose des catégories, les envoie en validation à une personne précise ; ne voit que ses propres actions au journal |
| Administrateur (`admin`) | valide les envois qu'on lui assigne, modifie tout brouillon, lit tout le journal |
| Super administrateur (`superadmin`) | publie directement, modifie une série publiée et ses prix, crée et publie les catégories, gère les comptes et la limite de classeurs |

On y entre depuis « Mon compte » ou le bouclier en pied de barre latérale de
l'application ; on en sort par « Ma collection ».

## Structure du code

```
client/src/admin/
  main.jsx          BrowserRouter basename="/admin", mêmes fournisseurs que le web
  AdminApp.jsx      garde d'accès et routes
  AdminLayout.jsx   navigation, badge des envois en attente, thème, déconnexion
  adminApi.js       un appel par route de /api/admin, libellés et constantes
  common.jsx        StatusBadge, Signature, PageHeader, Panel, CategoryLabel
  SubmitModal.jsx   envoi en validation : choisir le validateur, message
  pages/
    Overview.jsx      tableau de bord de l'administration
    Reviews.jsx       « À valider » : envois reçus et envoyés, décider, réassigner
    SeriesAdmin.jsx   liste des séries ; créer un brouillon ; importer (JSON + ZIP)
    SeriesEditor.jsx  une série : onglets Cartes, Fiche, Objectifs, Historique
    GoalsPanel.jsx    l'onglet Objectifs
    Categories.jsx    catégories : créer, proposer, publier
    Users.jsx         comptes : rôle, statut, mot de passe, limite de classeurs
    Audit.jsx         journal, filtrable
```

L'administration **réutilise** les briques du web : `auth.jsx` (session,
`can()`), `components/ui.jsx`, les modèles d'affichage
(`client/src/templates/`). `pages/Login.jsx` est son écran de connexion.

## Routes de l'interface

| Route | Écran | Condition |
|---|---|---|
| `/admin` | `Overview` | `admin.access` |
| `/admin/validations` | `Reviews` | |
| `/admin/series` | `SeriesAdmin` | |
| `/admin/series/:id` | `SeriesEditor` (`?tab=cards\|details\|goals\|history`) | |
| `/admin/categories` | `Categories` | |
| `/admin/comptes` | `Users` | `user.manage` (super administrateur) |
| `/admin/journal` | `Audit` | |

## Les droits, affichés par le serveur

L'interface ne **devine** pas ce que l'utilisateur peut faire sur une
série ou une catégorie : chaque réponse porte un objet `rights`, calculé
par `rightsOn()` (`routes/admin/series.js` et `categories.js`).

| Clé | Vrai quand |
|---|---|
| `edit` | `canEditSeries()` (`workflow.js`) |
| `editPrices` | série publiée : `card.price` ; sinon comme `edit` |
| `submit` | brouillon ou refusée, et l'auteur ou `drafts.editAny` |
| `withdraw` | en validation, et l'auteur de l'envoi ou un super administrateur |
| `publish` | super administrateur, et pas déjà publiée |
| `delete` | publiée : super administrateur ; sinon comme `edit` |

Un bouton absent est un bouton que le serveur refuserait. Le serveur
vérifie de toute façon chaque écriture.

## Parcours type : une série du catalogue

1. **Créer** (`SeriesAdmin`) : un brouillon vide (catégorie, nom officiel,
   numéro, code, langue, date de sortie), ou un **import** JSON avec ses
   visuels en ZIP ou en base64. Le format du JSON est celui du `README.md`
   racine, « Importer une série ».
2. **Compléter** (`SeriesEditor`, onglets Fiche et Cartes) : fiche, booster
   (1 à 50, répétitions comptées ou non), cartes, prix **source** (la
   valeur retenue, +60 %, est calculée).
3. **Envoyer en validation** (`SubmitModal`) : à une personne précise, de
   rang supérieur (`GET /admin/reviews/reviewers`), avec un message. La
   série passe en `pending`.
4. **Décider** (`Reviews`) : le validateur approuve (la série et ses cartes
   sont publiées) ou refuse avec un commentaire (la série passe en
   `rejected` et revient à son auteur). Il peut **réassigner**.
5. **Retoucher une série publiée** : super administrateur seulement. Le
   changement de prix se répercute dans toutes les collections
   (`refreshSeriesCatalog`, `syncItemSnapshots`).

Chaque étape est **signée** (`createdBy`, `updatedBy`, `publishedBy`,
`review.history`) et écrite au journal avec le détail avant → après.

## Objectifs d'une série

Onglet **Objectifs** de `SeriesEditor` (`GoalsPanel.jsx`) : ce que demandent
le set principal, le master set et le master ultra set
([la règle](regles-metier.md#objectifs-dune-série)). Pour chacun :

- **allumé ou non** : une série peut n'en avoir aucun, un seul ou les trois ;
- **quelles cartes** : en intervalles (`1-103, 141`), par raccourci (total
  imprimé, toutes, une rareté) ou carte par carte ; les deux restent d'accord ;
- **quels tirages** : aucun en particulier, certains (Standard et Reverse),
  ou tous ;
- **une note**, que le collectionneur lit sous le nom de l'objectif ;
- **le compte**, à mesure : tant de cartes, tant avec les tirages.

Mêmes droits que la fiche (`rights.edit`) ; journalisé avant → après.
Enregistrer recalcule l'avancement de tous les comptes qui suivent la série.

## Catégories

- Champs : `name` (60), `slug`, `description` (300), `publisher` (60,
  l'éditeur : The Pokémon Company, Konami…), `icon` (un emoji), `color`
  (`#rrggbb`), `order` (0–9999).
- Le super administrateur les crée et les publie ; un contributeur ou un
  administrateur les **propose**, et seul un super administrateur valide.
- Une série ne se range que dans une catégorie **publiée**.

## Comptes et limite de classeurs

`Users.jsx` (super administrateur) :

- créer un compte, changer son rôle, le désactiver (ses sessions sont
  fermées sur-le-champ), lui donner un nouveau mot de passe ;
- **« Classeurs par compte »** (`BinderDefaults`) : la limite par défaut,
  `settings` `comptes.maxBinders` ;
- une limite propre à un compte (`BinderLimit`, `users.maxBinders`, vide =
  le défaut).

Garde-fous du serveur : on ne change pas son propre rôle, on ne se
désactive pas, il reste toujours au moins un super administrateur actif.

## Journal

`Audit.jsx` lit `GET /admin/audit`, filtrable par auteur, action, type,
série, texte et dates. Un contributeur n'y voit que ses propres actions ;
`audit.readAll` (administrateur) voit tout. Les libellés des actions et des
champs sont dans `ACTIONS` et `FIELD_LABELS` (`adminApi.js`) : **une action
ajoutée côté serveur doit y recevoir son libellé**, sinon l'écran montre son
code brut.

## Ajouter une fonction à l'administration

1. La route dans `server/src/routes/admin/<domaine>.js`, protégée par
   `requirePermission(...)` (ou une règle de `workflow.js`), qui appelle
   `audit()` pour chaque écriture.
2. Si une nouvelle permission est nécessaire : l'ajouter **une fois** dans
   `PERMISSIONS` (`auth/roles.js`).
3. L'appel dans `adminApi.js`, le libellé de l'action dans `ACTIONS`.
4. L'écran dans `pages/`, la route dans `AdminApp.jsx`, l'entrée dans
   `AdminLayout.jsx` (conditionnée par `can(...)` si besoin).
5. Un test dans `server/test/api.test.js` (droits accordés **et refusés**).
