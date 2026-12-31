import type { Types } from 'mongoose';
import type { PublicationStatus } from '../enums/PublicationStatus.js';

export interface PublicationDocument {
  _id: Types.ObjectId;
  revision: number;
  hash: string;
  payload: Record<string, unknown>;
  status: PublicationStatus;
  attempts: number;
  lastError: string | null;
  createdBy: string;
  createdAt: Date;
  sentAt: Date | null;
}
