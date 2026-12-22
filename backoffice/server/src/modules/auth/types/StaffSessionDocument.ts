import type { Types } from 'mongoose';

/** Seule l'empreinte du jeton est gardée : une fuite de la base n'ouvre aucune session. */
export interface StaffSessionDocument {
  _id: Types.ObjectId;
  tokenHash: string;
  staffId: Types.ObjectId;
  userAgent: string;
  createdAt: Date;
  lastSeenAt: Date;
  expiresAt: Date;
}
