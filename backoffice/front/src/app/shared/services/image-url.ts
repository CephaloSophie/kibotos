/** Adresse d'un visuel du catalogue, relayé par le back-office. */
export const imageUrl = (path: string | null | undefined): string | null => (path ? `/api/kibotos/${path.replace(/^\/+/, '')}` : null);
