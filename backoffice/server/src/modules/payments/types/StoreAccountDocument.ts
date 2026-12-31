import type { StoreEnvironment } from '../enums/StoreEnvironment.js';
import type { StoreProvider } from '../enums/StoreProvider.js';
import type { StoreCheck } from './StoreCheck.js';

export interface StoreAccountDocument {
  _id: StoreProvider;
  enabled: boolean;
  environment: StoreEnvironment;
  /** Nom de paquet Android, ou identifiant de lot (bundle) iOS. */
  appIdentifier: string;
  /** Google : l'adresse du compte de service. Apple : l'identifiant d'émetteur. */
  issuer: string;
  /** Apple seulement : l'identifiant de la clé. */
  keyId: string;
  /** Clé privée chiffrée (SecretVault). Ne quitte jamais le serveur. */
  sealedKey: string | null;
  keyFingerprint: string | null;
  lastCheck: StoreCheck | null;
  version: number;
  updatedAt: Date;
  updatedBy: string;
}
