/**
 * Circuit de validation du catalogue.
 *
 *   brouillon ──envoi──▶ en validation ──validée──▶ publiée
 *       ▲                    │
 *       └──── refusée ◀──────┘   (corrigée, elle peut être renvoyée)
 *
 * - On envoie à **une personne précise**, de rôle strictement supérieur
 *   (`canReview`) : c'est elle qui voit l'envoi dans sa file. L'équipe vit
 *   dans le back-office : il donne la fiche du validateur, Kibôtos en
 *   revérifie le rôle.
 * - Personne ne valide son propre envoi.
 * - Un super administrateur peut publier directement, sans validation.
 * - Chaque étape est datée, signée et versée au journal.
 */
export const STATUS_LABELS = {
  draft: 'Brouillon',
  pending: 'En validation',
  published: 'Publiée',
  rejected: 'Refusée',
};
