# Diamants, classeurs, VIP et scans

Tout se règle dans le back-office et prend effet aussitôt. Le jour est le
jour civil de **Paris**, calculé par le serveur seul.

## Diamants

- Gagnés **une fois par jour**, à la première ouverture de Kibôtos (web ou
  mobile), et non à chaque connexion : se déconnecter et revenir en boucle en
  fabriquerait à volonté.
- Un **cycle** de 1 à 31 jours, un montant par jour ; un jour manqué ramène au
  premier. Un multiplicateur (1 à 10) pour les VIP.
- Un cadeau d'inscription (diamants, jours VIP, scans), pour les comptes créés
  ensuite.
- Ils se convertissent en **classeur**, au prix de son modèle, et paient les
  offres en diamants.

## Classeurs

Un compte tient des **emplacements** ; chacun a une **capacité** en cartes, ou
aucune limite.

| D'où ils viennent | Combien | Capacité |
|---|---|---|
| le compte gratuit | « Classeurs à l'inscription » | « Cartes par classeur » |
| le VIP, tant qu'il court | « Classeurs de plus pour les VIP » | sans limite |
| achetés, convertis, offerts | un par achat, gardés pour toujours | celle du modèle, **le jour de l'achat** |

- Une série de 191 cartes, faite une fois, demande un emplacement d'au moins
  191. Faite trois fois, elle en demande trois.
- Rien ne s'affecte à la main : Kibôtos case le plus de classeurs possible.
- **Seule une hausse est refusée.** Limite abaissée ou VIP terminé : ce qui
  existe reste, on ne peut plus en ajouter.
- Une limite posée sur un joueur (sa fiche) remplace celle du compte
  gratuit, sans limite de cartes.
- **Sans réglage publié** : 3 classeurs par compte, comme avant la 2.5.0.

> Le réglage « Classeurs à l'inscription » vaut pour **tous** les comptes
> gratuits, anciens compris, dès l'enregistrement.

## Scans

- Une limite par jour pour les comptes gratuits, une autre pour les VIP, ou
  aucune. Les scans achetés servent une fois la limite atteinte et ne
  périment pas.
- Un scan se compte quand la carte **entre dans le lot** ; une photo
  illisible ne coûte rien.
- **La saisie au clavier reste libre** et ne compte jamais.
- C'est une limite **commerciale**, pas une sécurité : la carte est lue sur
  le téléphone, qui déclare ses scans.

## VIP

Des jours, qui s'ajoutent à ceux qui restent. Ils ouvrent les classeurs et les
scans de plus, le multiplicateur de diamants, les offres réservées, et
l'absence d'annonces.

## Offres et plans

- Une offre contient de 1 à 10 lignes : jours VIP, classeurs d'un modèle,
  scans, diamants. Un **plan** en réunit plusieurs.
- Prix en **diamants** ou en **euros** ; public (tous, gratuits, VIP),
  nombre d'achats par joueur, dates de début et de fin, mise en avant.
- États : brouillon → en vente → en pause → archivée. Seules les offres en
  vente sont publiées.
- Le joueur envoie le prix **qu'il a vu** : s'il a changé entre-temps,
  l'achat est refusé au lieu de coûter plus cher.
- Une offre **en euros** n'est pas montrée tant que l'achat dans
  l'application n'existe pas ([integrations.md](integrations.md)).

## Côté joueur

| Où | Quoi |
|---|---|
| Web | **Boutique** (`/boutique`), par le losange en pied de barre latérale ou la feuille « Plus » |
| Mobile | Réglages → « Diamants et boutique » ; compteur de scans dans le viseur |

| API de Kibôtos (`/api` et `/api/v1`) | Effet |
|---|---|
| `GET /economy` | solde, VIP, classeurs, scans, jour du cycle, boutique |
| `POST /economy/connexion` | reçoit les diamants du jour, une fois |
| `POST /economy/binders` | `{ modelId, opId, price }` : convertit des diamants |
| `POST /economy/purchases` | `{ offerId, opId, price }` : achète une offre |
| `GET, POST /economy/scans` | reste du jour ; déclare un scan `{ scanId }` |
| `GET /economy/operations` | son historique |
