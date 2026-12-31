import type { StaffDocument } from '../../staff/types/StaffDocument.js';

declare global {
  namespace Express {
    interface Request {
      staff?: StaffDocument;
      sessionHash?: string;
    }
  }
}
