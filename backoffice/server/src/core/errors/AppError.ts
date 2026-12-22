import type { ErrorDetail } from './ErrorDetail.js';

/** Erreur voulue : son message est lu tel quel par l'équipe. */
export class AppError extends Error {
  constructor(readonly status: number, message: string, readonly code: string | null = null, readonly details: ErrorDetail[] = []) {
    super(message);
    this.name = 'AppError';
  }
}
