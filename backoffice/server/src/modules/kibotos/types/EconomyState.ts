/** Ce que Kibôtos dit de la publication qu'il a reçue. */
export interface EconomyState {
  readonly revision: number;
  readonly hash: string | null;
  readonly receivedAt: string | null;
  /** Limite de classeurs d'avant le back-office. */
  readonly defaultFreeBinders: number;
}
