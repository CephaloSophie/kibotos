import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../core/api/api.service';
import type { StoreAccount } from '../models/store-account.model';

@Injectable({ providedIn: 'root' })
export class StoreAccountService {
  private readonly api = inject(ApiService);

  list(): Promise<{ vaultReady: boolean; data: StoreAccount[] }> { return this.api.get('/payments'); }

  save({ _id, version, enabled, environment, appIdentifier, issuer, keyId }: StoreAccount, privateKey: string): Promise<StoreAccount> {
    return this.api.put(`/payments/${_id}`, { version, enabled, environment, appIdentifier, issuer, keyId, ...(privateKey ? { privateKey } : {}) });
  }

  check(account: StoreAccount): Promise<StoreAccount> { return this.api.post(`/payments/${account._id}/check`); }
}
