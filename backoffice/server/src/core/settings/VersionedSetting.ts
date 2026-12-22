/** Un réglage et sa version ; version 0 : jamais enregistré, ce sont les valeurs par défaut. */
export interface VersionedSetting<T> {
  readonly value: T;
  readonly version: number;
  readonly updatedAt: Date | null;
  readonly updatedBy: string | null;
}
