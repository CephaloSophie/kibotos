import type { Router } from 'express';

/** Ce qu'un module montre au reste : ses routes, et ce qu'il fait tourner. */
export interface BackofficeModule {
  readonly name: string;
  /** Sous `/api`. */
  readonly path: string;
  readonly router: Router;
  start?(): Promise<void>;
  stop?(): Promise<void>;
}
