import type { PublicationStatus } from '../enums/publication-status.enum';

export interface PublicationLine {
  readonly _id: string;
  readonly revision: number;
  readonly hash: string;
  readonly status: PublicationStatus;
  readonly attempts: number;
  readonly lastError: string | null;
  readonly createdBy: string;
  readonly createdAt: string;
  readonly sentAt: string | null;
}

export interface PublicationView {
  readonly revision: number;
  readonly status: PublicationStatus | null;
  readonly lastError: string | null;
  readonly sentAt: string | null;
  readonly history: PublicationLine[];
}
