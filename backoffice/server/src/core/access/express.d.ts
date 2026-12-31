import type { Actor } from './Actor.js';

declare global {
  namespace Express {
    interface Request {
      actor?: Actor;
    }
  }
}
