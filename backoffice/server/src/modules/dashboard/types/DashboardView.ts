export interface DashboardView {
  readonly overview: unknown;
  /** `null` : le rôle ne lit pas l'économie. */
  readonly summary: unknown;
  readonly days: unknown[] | null;
}
