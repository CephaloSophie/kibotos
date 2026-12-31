/** Une page d'une liste. `capped` : le total réel dépasse ce qu'on accepte de compter. */
export interface Page<T> {
  readonly data: T[];
  readonly meta: { page: number; limit: number; total: number; pages: number; capped: boolean };
}
