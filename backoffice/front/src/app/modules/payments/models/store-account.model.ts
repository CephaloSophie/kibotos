import type { StoreEnvironment } from '../enums/store-environment.enum';
import type { StoreProvider } from '../enums/store-provider.enum';

export interface StoreAccount {
  readonly _id: StoreProvider;
  readonly version: number;
  enabled: boolean;
  environment: StoreEnvironment;
  appIdentifier: string;
  issuer: string;
  keyId: string;
  readonly hasKey: boolean;
  readonly keyFingerprint: string | null;
  readonly lastCheck: { readonly ok: boolean; readonly message: string; readonly at: string } | null;
}
