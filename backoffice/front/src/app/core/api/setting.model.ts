/** Un réglage et sa version : le serveur refuse d'écraser une version plus récente. */
export interface Setting<T> {
  readonly value: T;
  readonly version: number;
  readonly updatedAt: string | null;
  readonly updatedBy: string | null;
}
