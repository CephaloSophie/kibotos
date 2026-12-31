import type { PublicationStatus } from '../enums/PublicationStatus.js';
import type { PublicationDocument } from './PublicationDocument.js';

export interface PublicationView {
  readonly revision: number;
  readonly status: PublicationStatus | null;
  readonly lastError: string | null;
  readonly sentAt: Date | null;
  readonly history: (Omit<PublicationDocument, 'payload' | '_id'> & { _id: string })[];
}
