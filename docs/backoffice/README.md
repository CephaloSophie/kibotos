# Le back-office de Kibôtos

L'application de l'équipe : préparer le catalogue, régler les comptes, tenir
la boutique, brancher les stores et la publicité. Elle vit dans
`backoffice/`, avec **son serveur, son interface et sa base**, et remplace
l'ancienne administration (`/admin`) depuis la 2.5.0. Son interface et son
menu sont ceux du back-office de Kýdos.

| Vous voulez… | Lisez |
|---|---|
| la lancer, la configurer, la sauvegarder, la mettre en ligne | [exploitation.md](exploitation.md) |
| comprendre qui possède quoi, et comment elle parle à Kibôtos | [architecture.md](architecture.md) |
| savoir ce que fait chaque module, ses routes, ses fichiers | [modules.md](modules.md) |
| connaître les collections et leurs index | [donnees.md](donnees.md) |
| les règles des diamants, classeurs, VIP et scans | [economie.md](economie.md) |
| AdMob, Google Play, App Store | [integrations.md](integrations.md) |
| les droits, les clés, les défenses | [securite.md](securite.md) |
| ajouter un module, un réglage, un écran | [contribuer.md](contribuer.md) |

## En cinq minutes

```sh
npm run backoffice:init      # une fois : la clé partagée et la clé maître, dans les deux .env
npm run backoffice:install   # une fois : dépendances du serveur et de l'interface
npm start                    # Kibôtos (à relancer s'il tournait avant l'init)
BACKOFFICE_ADMIN_PASSWORD='…' npm run backoffice:admin -- --username <identifiant>
npm run backoffice:seed      # facultatif : 3 modèles de classeurs et 4 offres, à l'arrêt
npm run backoffice           # http://127.0.0.1:4050
```

## Le menu

| Rubrique | Pages |
|---|---|
| Accueil | recherche (Ctrl K), favoris, plan du back-office |
| Pilotage | tableau de bord, envoi des réglages |
| Catalogue | séries et cartes, validations, catégories |
| Joueurs | joueurs : classeurs, portefeuille, dons |
| Comptes et récompenses | compte gratuit et VIP, diamants de connexion |
| Boutique | offres et plans, modèles de classeurs |
| Intégrations | publicité AdMob, paiements des stores |
| Administration | équipe, journal |

Chacun ne voit que ce que son rôle lui ouvre ([securite.md](securite.md)).

## Ce qui n'est pas fait

- **Aucun achat en euros ne passe encore** : Play Billing et StoreKit ne
  sont pas dans l'application mobile. Une offre en euros se prépare, elle
  n'est pas montrée aux joueurs.
- **Aucune annonce ne s'affiche** : le SDK AdMob et le recueil du
  consentement restent à écrire dans l'application.
- **Les tests de clés Google et Apple** n'ont jamais été essayés avec un
  vrai compte.
- **Le back-office n'est pas en ligne** ([exploitation.md](exploitation.md)).
