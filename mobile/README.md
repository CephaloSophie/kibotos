# Kibôtos · mobile

Explorations du design **mobile** de Kibôtos. Rien ici n'est branché à
l'application : ce sont des **maquettes interactives**, pour choisir une
direction avant d'écrire le produit.

## Voir les maquettes

```bash
npm --prefix mobile run designs
```

Puis **http://127.0.0.1:4200/** : la galerie des sept designs, côte à côte,
avec un bouton « même écran partout » pour comparer, par exemple, les sept
classeurs. Chaque design s'ouvre aussi seul, en plein écran.

Le serveur (`serve.mjs`, sans dépendance) ne sert **que** `mobile/designs/` et
`public/images/` — jamais `.env`, les sauvegardes ni le code.

## Les sept designs

| Dossier | Thème | Direction |
|---|---|---|
| `designs/electrique/` | électrique | Haute tension |
| `designs/plante/` | plante | L'herbier |
| `designs/mer/` | eau / mer | Le grand large |
| `designs/sable/` | sable | Les dunes |
| `designs/feu/` | feu | La forge |
| `designs/craft/` | craft | L'atelier papier |
| `designs/arcade/` | arcade | La borne |

Chacun a sa fiche (`designs/<id>/README.md`) : concept, menu, classeur,
filtres, palette avec ses contrastes mesurés, typographie, icônes, mouvement.

## Les règles communes

Elles sont dans **`designs/BRIEF.md`** : mêmes écrans, mêmes adresses
(`#/accueil`, `#/classeur/N`…), même vocabulaire des compteurs que le
prototype, aucun lien externe, aucun emprunt à Pokémon, impeccable de 360 à
430 px de large.

## Vérifier un design

```bash
npm --prefix mobile install             # une fois
npm --prefix mobile run check -- mer     # zéro problème exigé
npm --prefix mobile run planche -- mer   # les dix écrans sur une image
```

Captures dans `mobile/.captures/<id>/` (non suivi par git). Le contrôle est
décrit dans `designs/BRIEF.md`, section 7.

## Données

`designs/_shared/data.js` est un **instantané en lecture seule** de la vraie
collection (série 103), plus quelques séries fictives (`demo: true`) pour
remplir l'étagère. Les maquettes n'écrivent jamais dans la base, et ne contiennent aucun
chiffre en dur : regénérer l'instantané suffit à les mettre à jour.

## Polices

Installées par npm (`mobile/package.json`, licence OFL), puis les fichiers
utiles sont **copiés** dans `designs/<id>/fonts/` : une maquette n'a pas besoin
de `node_modules` pour s'afficher. `npm --prefix mobile install` n'est utile
que pour changer de police.
