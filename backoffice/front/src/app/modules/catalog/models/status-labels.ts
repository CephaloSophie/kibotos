export const STATUS_LABELS: Record<string, { text: string; tone: string }> = {
  draft: { text: 'Brouillon', tone: 'draft' },
  pending: { text: 'En validation', tone: 'pending' },
  published: { text: 'Publiée', tone: 'success' },
  rejected: { text: 'Refusée', tone: 'danger' },
  approved: { text: 'Validée', tone: 'success' },
  withdrawn: { text: 'Retirée', tone: 'draft' },
};
