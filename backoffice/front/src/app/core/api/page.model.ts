/** Une page de liste, telle que les deux serveurs la rendent. */
export interface Page<T> {
  readonly data: T[];
  readonly meta: { readonly page: number; readonly limit: number; readonly total: number; readonly pages: number };
}

export const EMPTY_PAGE: Page<never> = { data: [], meta: { page: 1, limit: 25, total: 0, pages: 1 } };
